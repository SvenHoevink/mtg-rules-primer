# MTG Rules Primer

An illustrated, interactive study page for the rules of Magic: The Gathering, covering:

1. Parts of a card
2. Card types: permanents
3. Card types: instants, sorceries, kindred, tokens and emblems
4. Zones
5. Game concepts and state-based actions
6. Timing and priority
7. Steps and phases
8. Combat
9. Casting a spell
10. Triggered abilities
11. Resolving spells and abilities
12. One-shot and continuous effects
13. Layers
14. Replacement and prevention effects
15. State-based actions
16. Keyword actions
17. Keyword abilities
18. Commander

Every chapter has a picture-based multiple-choice quiz, a quick yes-or-no quiz and a set of exam traps.

Study tools at the top of the page:

- **Progress**: quiz scores per chapter, shown in the chapter picker.
- **Continue reading**: the app reopens exactly where you left off, down to the line you were reading; chapter quizzes remember the question you were on and your answers.
- **Review mistakes**: every question you got wrong, in one deck; a question leaves once you answer it right.
- **Practice exam**: 20, 40 or 60 random questions from all chapters, optionally timed, answers shown at the end.
- **Search**: rules text, keywords, card names and rule numbers (press `/` on a keyboard).
- **Save for offline**: stores every card image so the installed app works without a connection.
- **Sync**: keeps quiz progress (best scores, mistakes, where you are in each quiz, last exam score) the same on all your devices, under a private sync code. Reading position syncs too (switch it off per device in the Sync screen).

## Where it lives

The app is served by Vercel at https://mtg-rules-primer.vercel.app. The old GitHub Pages address hands you over: it syncs your progress, then forwards you to the new address with your sync code and reading position in the link, so nothing is left behind. GitHub Pages can be switched off once every device has moved.

Deploy with `vercel deploy --prod`, or connect the repository to Vercel's GitHub app so every push to `main` deploys.

## Sync server

Sync runs on a small Vercel function, `api/sync.js`, which stores progress in Upstash Redis.

1. Import this repository in Vercel (framework: Other, no build command).
2. In the project's Storage tab, add an Upstash Redis database from the Marketplace and connect it to the project. This sets the `KV_REST_API_URL` and `KV_REST_API_TOKEN` variables the function reads (`UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` work too). Redeploy after connecting it.
3. When the page is served from Vercel, it finds the function at `/api/sync` by itself. For a copy served elsewhere (such as GitHub Pages), put the function's full address in `<meta name="sync-api" content="…">` at the top of `index.html`.

Progress is stored under a hash of the sync code, so the database never holds the code itself; entries expire after a year without use.

On phones the primer shows one chapter at a time, and quiz questions can be swiped.

The content is based on the JudgeCast *L1 Essentials* study guides (episodes 1–18). Card text and official rulings were checked against Scryfall, and rule numbers against the official Comprehensive Rules (effective 19 June 2026). Tournament shortcuts come from the official Magic Tournament Rules.

**Live site:** https://svenhoevink.github.io/mtg-rules-primer/

The whole site is one self-contained `index.html` file with no build step.

Unofficial fan study material. Magic: The Gathering is a trademark of Wizards of the Coast.
