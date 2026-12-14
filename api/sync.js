// Sync endpoint for quiz progress, run as a Vercel function.
// POST a body of {code, data}; the stored progress for that code is merged with
// the data sent, saved, and the merged result is sent back.
// Storage is Upstash Redis over its REST API (added from the Vercel Marketplace,
// which sets the KV_REST_API_* or UPSTASH_REDIS_REST_* variables).
const crypto = require('crypto');

const DB_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const DB_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

const CODE = /^[A-Z2-9]{24}$/;
const KEY = /^(mtgq-best-\d+|mtgyn-best-\d+|mtg-qz-[qy]\d+|mtg-exam-last|mtg-pos)$/;
const QID = /^[qy]\d+-\d+$/;
const MAX_BODY = 256 * 1024;
const YEAR = 365 * 24 * 3600;

async function redis(cmd) {
  const r = await fetch(DB_URL, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + DB_TOKEN },
    body: JSON.stringify(cmd),
  });
  const j = await r.json();
  if (!r.ok || j.error) throw new Error(j.error || 'storage error ' + r.status);
  return j.result;
}

// A quiz state at question 1 with no answers, not marked as a restart, carries no progress:
// an earlier version of the page stored these for quizzes never opened. They must never win a merge.
function blankQuiz(key, v) {
  if (!key.startsWith('mtg-qz-')) return false;
  try { const x = JSON.parse(v); return !x.r && !+x.i && !(x.ans || []).some(a => a != null); } catch (e) { return false; }
}

// Keep only well-formed entries.
function clean(d) {
  const out = { k: {}, m: {} };
  if (!d || typeof d !== 'object') return out;
  for (const [key, e] of Object.entries(d.k || {})) {
    if (KEY.test(key) && Array.isArray(e) && typeof e[0] === 'string' && e[0].length <= 8192 && Number.isFinite(e[1]) && !blankQuiz(key, e[0]))
      out.k[key] = [e[0], e[1]];
  }
  for (const [id, e] of Object.entries(d.m || {})) {
    if (QID.test(id) && Array.isArray(e) && (e[0] === 0 || e[0] === 1) && Number.isFinite(e[1]))
      out.m[id] = [e[0], e[1]];
  }
  return out;
}

// Same rules as the page: best scores keep the higher score, everything else
// keeps the most recent change; mistakes go by the latest answer to each question.
function merge(a, b) {
  const out = { k: {}, m: {} };
  for (const src of [a, b]) {
    for (const [key, [v, t]] of Object.entries(src.k)) {
      const cur = out.k[key];
      if (/-best-/.test(key)) {
        if (!cur || +v > +cur[0] || (+v === +cur[0] && t > cur[1])) out.k[key] = [v, t];
      } else if (!cur || t > cur[1]) out.k[key] = [v, t];
    }
    for (const [id, [ok, t]] of Object.entries(src.m)) {
      const cur = out.m[id];
      if (!cur || t > cur[1]) out.m[id] = [ok, t];
    }
  }
  return out;
}

module.exports = async (req, res) => {
  // The sync code is the secret, so any origin may call this (the page can live on GitHub Pages or here).
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'content-type');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!DB_URL || !DB_TOKEN) return res.status(503).json({ error: 'No database connected to this project' });

  let body = req.body;
  try {
    if (typeof body !== 'string') body = body == null ? '' : Buffer.isBuffer(body) ? body.toString() : JSON.stringify(body);
    if (body.length > MAX_BODY) return res.status(413).json({ error: 'Too large' });
    body = JSON.parse(body);
  } catch (e) {
    return res.status(400).json({ error: 'Bad JSON' });
  }
  const code = String(body.code || '');
  if (!CODE.test(code)) return res.status(400).json({ error: 'Bad sync code' });

  // Store under a hash of the code, so the database never holds the code itself.
  const key = 'mtgsync:' + crypto.createHash('sha256').update(code).digest('hex');
  try {
    const stored = await redis(['GET', key]);
    const merged = merge(clean(stored ? JSON.parse(stored) : null), clean(body.data));
    await redis(['SET', key, JSON.stringify(merged), 'EX', YEAR]);
    return res.status(200).json({ data: merged });
  } catch (e) {
    return res.status(502).json({ error: 'Storage unavailable' });
  }
};
