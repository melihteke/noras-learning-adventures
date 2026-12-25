# Nora's Learning Adventures

Audio-first Dutch vocabulary, letters and early-maths games for a groep 1 (NT2) child who can't read yet.
Themes follow the Dutch school year: School & Beroepen, Spot aan (Kinderboekenweek), Herfst, Sinterklaas, Winter, plus Gevoelens (feelings).

## Worlds and games

| World | Game | What the child does |
| --- | --- | --- |
| Woorden (picture cards) | Luister en kies | Hears "Waar is de egel?" and taps the right picture |
| | Memory | Turns over cards (each one says its word) and finds pairs; grid 2×4, 3×4, 4×4, 3×8 or 4×8 |
| Letters (ABC blocks) | Het ABC | Taps a letter, hears "k van kat", explores 2–9 example words per letter |
| | Beginklank | "Welk plaatje begint met de k?": picks the picture with that first sound |
| | Letters zoeken | "Waar is de letter k?": taps the right letter |
| Tellen (abacus) | Tel mee | Taps objects to count out loud, then picks the number (1–5, up to 10; optional 11–20) |
| | Honderdveld | 1–100 chart: tap to hear a number, or count along in 1s, 5s or 10s |
| | Getallen bouwen | Hears 11–99 ("zeventien"; elf and twaalf explained separately) and picks it; learns …tien → 1, …twintig → 2 (units are spoken first) |
| | Wat komt erna? | `10, 20, 30, ?`: next number up to 10 / 20 / 100, in 5s, in 10s |
| Rekenen (+ − =) | Plussommen | Two groups of pictures, `2 + 3 = ?` (up to 5 / 10 / optional 20); view: pictures + numbers, pictures only or numbers only |
| | Minsommen | Pictures float away, `5 − 2 = ?` (up to 5 / 10 / optional 20) |
| | Vergelijken | Biggest/smallest, most/fewest, first/last in the row |
| Tijd (calendar) | De week | 7 colour-coded day cards (ma–zo): 5 school days 🎒 + weekend 🏠; sing-along |
| | School of thuis? | Hears a day, taps 🏫 school or 🏠 home |
| | Welke dag komt erna? | "Welke dag komt na dinsdag?" |
| | De seizoenen | Four season trees; tap to see what belongs to each season |
| | Welk seizoen? | "Bij welk seizoen hoort de sneeuwpop?": links a picture to its season |
| | Het jaar | 12 months coloured by season, one fact each (listening only, no quiz) |
| Puzzelen (puzzle) | Patronen | Continues patterns (AB, AAB/ABB, AABB/ABBA, ABC, pictures) or fills a gap in the middle |
| | Zoek hetzelfde | Finds the identical row among 4–12 look-alikes |
| | Puzzelstukje | Picks the missing piece of a picture (2×2 / 3×3) |
| | Wat is weg? | Remembers 3–5 pictures, then finds the one that disappeared |
| | Welke schaduw? | Matches pictures and silhouettes |
| | Draaien | What a picture looks like turned upside down / a quarter turn |
| | Wat hoort bij elkaar? | "Wat hoort bij de regen?": picks the matching picture (Thuis, Beroepen, Herfst, Sinterklaas) |
| | Wat komt eerst? | Puts 3 pictures in order (egg → chick → chicken), then hears the "eerst… dan… en dan…" story |
| Coderen (arrows) | Volg de pijlen | Reads a row of arrows (a program) and predicts which treat in the bottom row the animal reaches; 3×3 with 3–4 arrows up to 7×7 with 12–15 ([programs.ts](src/content/programs.ts)) |

World and game tiles use flat SVG icons ([src/icons.ts](src/icons.ts)) with a Dutch caption and a small English caption.
Letter games are grouped as k g t (practised in class first), a b d e, f h j l, m n o p, r s v w and c i u z.
Easily confused sounds (c/k/s, f/v, s/z) and look-alike letters (b/d/p, n/u, m/w) never appear together.

## Progress and rewards

- 💖 hearts for correct answers, ⭐ a star only for a game finished without any wrong answer (one mistake = no star for that set, so random tapping doesn't earn stars). Stars unlock 32 original illustrated stickers (unicorns, ice princesses, castle…): one per star for the first 10, then one every 2 stars.
- A rainbow progress bar with a unicorn shows how far a game has got.
- **▶️ Continue** on the home screen resumes the last game and level.
- **🌈 Progress page** (for parents, in English): suggested next game, per game/level times finished,
  first-try accuracy and last played, letter mastery grid and the sticker book.
- Progress is stored in `localStorage` on the device (key `nora.progress.v1`).

Every screen has a 🔊 button that repeats the instruction and a small **?** button with English help for parents.

## Development

```powershell
npm install
npm run dev      # http://localhost:5173
npm run build
```

## Audio (Azure Neural TTS)

All spoken lines are built in [src/content/lines.ts](src/content/lines.ts) from
[themes.ts](src/content/themes.ts) and [alphabet.ts](src/content/alphabet.ts), plus every addition and
subtraction sum up to 10, all numbers 0–100, association pairs ([pairs.ts](src/content/pairs.ts)) and colours/shapes ([shapes.ts](src/content/shapes.ts)). MP3s are generated once and committed to `public/audio/`, so the live site needs no API key.
In a line, `{k}` is spoken as a letter name (SSML `say-as characters`).

1. Create `.env` (gitignored):
   ```
   AZURE_SPEECH_KEY=...
   AZURE_SPEECH_REGION=swedencentral
   ```
2. `npm run audio` generates only new or changed lines (`-- --force` regenerates everything) and removes unused files.

Voice: `nl-NL-FennaNeural` at -10% speed (override with `AZURE_SPEECH_VOICE`). Speech resource: `nora-speech-tts`
(F0 free tier, 500K characters/month) in resource group `rg-nora-learning`.
If an MP3 is missing, the app falls back to the browser's Dutch voice.

## Illustrations

Pictures for pairs, sequences and stickers were generated as sprite sheets (kept locally in `art/sheets/`, not in git)
and cut into transparent WebPs in `public/img/{pics,seq,stickers}/` with `python art/slice.py`. Theme words that have
a matching `pics/<id>.webp` use it automatically (see [pics.ts](src/content/pics.ts)).

## iPad / iPhone audio

iOS only plays audio started by a tap. The app uses one shared `<audio>` element that is unlocked on the first tap
([audio.ts](src/audio.ts)); a line blocked by iOS is replayed on the next tap. The service worker
([sw.js](public/sw.js)) does not touch `.mp3` requests, because Safari loads media with Range requests that break when
served from a service worker cache.

## Adding words, letters or themes

Edit [themes.ts](src/content/themes.ts) (`plural` makes a word usable in Tel mee) or
[alphabet.ts](src/content/alphabet.ts), run `npm run audio`, then commit and push. GitHub Actions deploys to GitHub Pages.

## Roadmap

- Klanken plakken (t-a-k → tak, auditory synthesis) with real phoneme audio
- Winter, Kerst, Lente, Pasen, Koningsdag, Zomer themes; sentence building and story order

## Revision History

| Version | Date | Author | Changes |
| --- | --- | --- | --- |
| 0.8.0 | 2026-12-25 | Melih Teke | Coderen (coding) world with Volg de pijlen: follow an arrow program on a 3×3 to 7×7 board and find the treat |
| 0.7.0 | 2026-11-30 | Melih Teke | Stars (and stickers) only for a set finished without mistakes; grey star + replay hint otherwise; progress page shows finishes with mistakes |
| 0.6.0 | 2026-11-30 | Melih Teke | Getallen bouwen includes 11 and 12; optional counting 11–20 and sums up to 20 (not suggested by default); maze removed |
| 0.5.0 | 2026-11-30 | Melih Teke | Fix iPad audio (shared unlocked audio element, service worker no longer caches MP3s); illustrated pairs, sequences and 32 stickers; Getallen bouwen; Zoek hetzelfde, Puzzelstukje, Wat is weg?, Schaduw, Draaien, Doolhof (removed in 0.6); more pattern levels; memory grid sizes; math view option; more rounds per game |
| 0.4.0 | 2026-11-25 | Melih Teke | Tijd world (week, school or home, next day, seasons, which season, months); Wat komt eerst? sequencing; Vergelijken (big/small, more/fewer, first/last); Winter and Gevoelens themes |
| 0.3.0 | 2026-11-25 | Melih Teke | Tellen world (hundred chart, counting in 1s/5s/10s to 100, next number); Puzzelen world (patterns, what goes together); SVG icons with captions instead of emoji |
| 0.2.0 | 2026-11-25 | Melih Teke | Home illustration (Nora + unicorn); Letters world (ABC, Beginklank, Letters zoeken); Plus/Min sums up to 10; progress page, continue button, hearts, stickers; unicorn/rainbow design |
| 0.1.0 | 2026-11-25 | Melih Teke | Initial MVP: Luister & Kies, Memory, Tel mee; 5 themes; Azure TTS audio; parent help |
