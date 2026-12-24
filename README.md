# PixDisc

**Pixel disc golf in the browser.** PixDisc is a top-down disc golf game in a Game Boy Color inspired style, with its own pixel art, courses and a small in-game economy. The in-game currency is called **Klirr**.

Play it now: **[pix-disc.vercel.app](https://pix-disc.vercel.app)**

PixDisc is built and maintained by [GoLife AB](https://golife.se). The game interface is in Swedish.

## Features

- Practice rounds and full courses with tee shots, approach shots and putts.
- Aim, hyzer angle, nose angle and power, with wind, trees, water and out of bounds.
- Hot-seat play on one device, and online rooms for friends with a four letter room code.
- A lobby plaza, a clubhouse with a bulletin board and leaderboard, and a shop.
- Player profiles with clothes, name and personal bests, saved as a guest or with a Google or email account.
- Installable as a progressive web app.

## Tech stack

| Part | Technology |
| --- | --- |
| Web app | [Next.js](https://nextjs.org) (App Router), React, TypeScript |
| Game engine | [Phaser 3](https://phaser.io), rendered only in the browser |
| Game logic | Plain TypeScript modules for flight, scoring and rating, tested with [Vitest](https://vitest.dev) |
| Backend | [Firebase](https://firebase.google.com) Authentication, Cloud Firestore, Realtime Database and Firebase Admin in Next.js Route Handlers |
| Hosting | [Vercel](https://vercel.com) |
| PWA | [Serwist](https://serwist.pages.dev) |
| End-to-end tests | [Playwright](https://playwright.dev) |

## Run locally

You need Node.js 22 and npm.

```sh
git clone https://github.com/golife-ab/pix-disc.git
cd pix-disc
npm ci
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Develop with the Firebase emulators

To develop without touching the live Firebase project, run the local Firebase emulators:

```sh
# in .env.local
NEXT_PUBLIC_FIREBASE_USE_EMULATORS=1
```

```sh
npx firebase-tools emulators:start --project demo-pixdisc-golife   # terminal 1
npm run dev                                                        # terminal 2
```

The Emulator UI is at [http://127.0.0.1:4000](http://127.0.0.1:4000). See [docs/local-development.md](docs/local-development.md) for prerequisites, ports, server side features and tests.

`.env.example` contains the public Firebase web configuration for the PixDisc project, so online rooms work out of the box. Without Firebase configuration the game still runs locally in a single browser tab. The server side wallet and shop features optionally use `FIREBASE_ADMIN_*` credentials, see the comments in `.env.example`. Without them the game falls back to local stubs.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run typecheck` | Type check with TypeScript |
| `npm test` | Run unit tests with Vitest |
| `npm run test:e2e` | Run Playwright end-to-end tests (run `npx playwright install chromium` first) |

## Project layout

```
src/app        Next.js pages and API routes
src/game       Phaser scenes and the pure TypeScript game simulation
src/cloud      Firebase clients for profiles, rooms and presence
src/server     Server side wallet, shop and bulletin logic
src/content    Courses, shop catalog and game content
assets/sculta  3D model sources used as reference for the pixel art
docs           Design and operations notes (in Swedish), plus the local development guide
PLAN.md        Game design and roadmap (in Swedish)
```

## Contributing

Contributions are welcome. Please open an issue to discuss larger changes before you start. For code changes, fork the repository, create a branch, and open a pull request against `main`. Make sure `npm run typecheck`, `npm test` and `npm run build` pass. Pull requests need a passing **CI passed** check and approval from a maintainer.

Please follow the [GoLife Code of Conduct](https://github.com/golife-ab/.github/blob/main/CODE_OF_CONDUCT.md). To report a security issue, see the [GoLife security policy](https://github.com/golife-ab/.github/blob/main/SECURITY.md).

## License

PixDisc is released under the [MIT License](LICENSE). Copyright (c) 2026 GoLife AB.
