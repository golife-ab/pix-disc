# Local development

This guide explains how to run PixDisc on your own machine, including how to develop against the local [Firebase Emulator Suite](https://firebase.google.com/docs/emulator-suite) so you never touch the live Firebase project.

## Prerequisites

| Tool | Version | Why |
| --- | --- | --- |
| [Node.js](https://nodejs.org) | 22 (same as CI) | Runs Next.js, Vitest and Playwright |
| npm | Bundled with Node.js | Installs dependencies from `package-lock.json` |
| [Java JDK](https://adoptium.net) | 25 or newer | Required by the Cloud Firestore and Realtime Database emulators when using the current Firebase CLI |

Check with `node --version` and `java -version`.

The Firebase CLI does not need to be installed globally. Use `npx firebase-tools` as shown below. You do not need to log in to Firebase and you do not need a Firebase account or service account to develop with the emulators.

## Install

```sh
git clone https://github.com/golife-ab/pix-disc.git
cd pix-disc
npm ci
cp .env.example .env.local
```

`.env.example` contains the public Firebase web configuration (`NEXT_PUBLIC_FIREBASE_*`). These values are public client keys, not secrets.

## Option A: run against the live Firebase project

```sh
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). With the default `.env.local`, profiles, accounts and online rooms use the live PixDisc Firebase project. This is fine for playing, but any data you create is real.

Without any `NEXT_PUBLIC_FIREBASE_*` values the game still runs, but only in a single browser tab (the lobby shows **BARA DENNA FLIK**).

## Option B: run against the Firebase emulators (recommended for development)

### 1. Point the app at the emulators

Add this line to `.env.local`:

```sh
NEXT_PUBLIC_FIREBASE_USE_EMULATORS=1
```

With this flag the app connects Auth, Cloud Firestore and Realtime Database to the emulators on your machine. It also switches to the demo project id `demo-pixdisc-golife`, and demo projects can never reach live Firebase services. The flag is ignored on Vercel Production.

### 2. Start the emulators

In one terminal:

```sh
npx firebase-tools emulators:start --project demo-pixdisc-golife
```

The ports are defined in `firebase.json`:

| Emulator | Address | Used for |
| --- | --- | --- |
| Authentication | `127.0.0.1:9099` | Anonymous sign-in, email/password and Google accounts |
| Cloud Firestore | `127.0.0.1:8080` | Profiles, wallet, shop stock and the bulletin board |
| Realtime Database | `127.0.0.1:9000` | Online rooms, lobby and presence |
| Emulator UI | [http://127.0.0.1:4000](http://127.0.0.1:4000) | Inspect and edit users and data in the browser |

The emulators load the security rules from `firestore.rules` and `database.rules.json`, so rule changes can be tested locally.

Emulator data lives in memory and is cleared when you stop the emulators. To keep it between runs:

```sh
npx firebase-tools emulators:start --project demo-pixdisc-golife --import .firebase/data --export-on-exit .firebase/data
```

### 3. Start the dev server

In a second terminal:

```sh
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Restart `npm run dev` after changing `.env.local`, because Next.js reads env files at startup.

### Server side wallet and shop

The wallet, shop and bulletin API routes (`/api/wallet/*`, `/api/shop/*`, `/api/bulletin`) use Firebase Admin. In emulator mode the server connects to the Auth and Firestore emulators automatically, without `FIREBASE_ADMIN_*` credentials, so buying and settling rounds works locally.

Without emulator mode and without `FIREBASE_ADMIN_*` credentials these routes answer `{ ok: false, error: "admin_unavailable" }` and the game falls back to local stubs.

### Accounts in the emulator

The first visit signs you in anonymously in the Auth emulator. You can link an email and password in the game as usual. Google sign-in opens the emulator's simulated account picker instead of the real Google login. All users are visible in the Emulator UI under Authentication.

## Checks and tests

| Command | What it does |
| --- | --- |
| `npm run typecheck` | Type check with TypeScript |
| `npm test` | Unit tests with Vitest (no Firebase needed) |
| `npm run build` | Production build |
| `npx playwright install chromium` | Download the browser for end-to-end tests (once) |
| `npm run test:e2e` | Playwright end-to-end tests |
| `npm run test:e2e:friends` | Two-browser online room test only |

Playwright builds the app and serves it on [http://127.0.0.1:3456](http://127.0.0.1:3456). The two-browser online room test needs online rooms, so it fails if the lobby shows **BARA DENNA FLIK**. If `.env.local` has `NEXT_PUBLIC_FIREBASE_USE_EMULATORS=1`, that build talks to the emulators, so either keep the emulators running or comment out the flag before running end-to-end tests.

Pull requests must pass the **CI passed** check, which runs typecheck, unit tests and end-to-end tests.

## Troubleshooting

- **Emulators fail with a Java version error.** Install a JDK 25 or newer and make sure `java -version` shows it.
- **Port already in use.** Another process uses 4000, 8080, 9000 or 9099. Stop it or change the ports in `firebase.json` and in `src/cloud/emulators.ts`.
- **The app still uses live Firebase.** Check that `.env.local` contains `NEXT_PUBLIC_FIREBASE_USE_EMULATORS=1` and restart `npm run dev`.
- **Connection errors to `127.0.0.1:8080` or similar.** The emulators are not running. Start them before using online features.
