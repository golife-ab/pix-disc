# Profil, kläder, konto och vänrum

Kläder (mössa, hår, tröja, byxor, skor), namn, senast valda disc och personbästa ligger i **Firebase**, inte bara i webbläsaren. Vänrum använder samma inloggning.

Gäst (anonym Auth) räcker på **en** enhet. För att behålla datan: **KONTO** i lobbyn (A) → Google eller e-post. Se [account.md](account.md).

## Var

| Lager | Plats | Roll |
| --- | --- | --- |
| Databas | Firestore `profiles/{uid}` i projektet **pixdisc-golife** | Kläder / namn / bests (klient). Klirr / owned / bagSlots (Admin only, Fas 4) |
| Rum | Realtime Database `pixdisc/rooms/{kod}` | Vänner-bara lobby + butik (`shopPresence/{uid}`) + klubbhus (`clubPresence/{uid}`) |
| Anslag | Firestore `bulletinBoard/{uid}` | Öppen topplista (Admin-publish via `/api/bulletin`; klient får läsa) |
| Auth | Firebase Auth: **anonym** + **Google** + **e-post/lösen** | `uid` är dokument-id och sits-id. Länka gäst → Google/e-post så uid består. |
| Cache | `localStorage` `pixdisc.profile` och `pixdisc.best.{bana}` | Startar spelet offline, fylls i från Firestore |

Projektet är Spark (gratis) och dedikerat till PixDisc. Återanvänd inte capfor, staff, LokkedIn eller zendy.

CLI: inloggad som **anton@golife.se**, `firebase use pixdisc-golife`.

## Dokument

```ts
type Profile = {
  profileId: string // måste vara Auth uid
  name: string      // 1–24 tecken
  hat: number       // 0–8 (8 = INGEN mössa)
  hair: number      // 0–7
  shirt: number     // 0–7
  pants: number     // 0–7
  shoes: number     // 0–7
  discSlot: number  // 0 putter, 1 mid, 2 fairway
  klirr: number     // saldo; saknas → 60
  owned: string[]   // köpta butiks-id (approach, driver, …)
  bagSlots: number  // 5 / 10 / 16
  updatedAt: string // ISO-8601
  bests?: {         // personbästa; saknas på gamla dokument
    practice?: { total: number; toPar: number; finishedAt: string }
    "jarva-front9"?: { total: number; toPar: number; finishedAt: string }
  }
}
```

Regler (Fas 4): ägaren får läsa. Klienten får skapa/uppdatera **kläder, namn, discSlot, bests** — inte ändra `klirr` / `owned` / `bagSlots` (måste vara oförändrade vid update; create får sätta startpaketet 60/[]/5 eller utelämna dem). `walletLedger/{uid}/rounds/{roundId}` är stängd för klienten (Admin only). Deploy: `npx firebase-tools@latest deploy --only firestore:rules --project pixdisc-golife`.

Klubbhus (Fas 6): scen `"clubhouse"`, öppnas med **K** / KLUBB från lobby. Golv med anslagstavla (Space → topplista via `/api/bulletin`, lokal fallback), butiksdörr och redo-yta (toggle ready i `clubPresence`, host STARTA → `buildReadyGroup`). Launch: `clubhouseLaunch = { roomCode, returnTo, courseId, host, seatUids }`. Butik: scen `"shop"`, dörr från klubbhuset (`returnTo: "clubhouse"`) eller **K** från övning. Launch: `shopLaunch = { roomCode, returnTo }`. Öppning **sover** anroparen (inte `scene.start`) så rum-watch och hål/scorecard överlever; lämna väcker anroparen. Online-rum delar `shopPresence` / `clubPresence` (onDisconnect + leave clear). Klirr (Fas 4): klienten skriver clothes-only (`merge: true`); plånbok via Admin:

| Route | Roll |
| --- | --- |
| `POST /api/wallet/ensure` | Startpaket 60 Klirr / 5 platser (Bearer ID-token) |
| `POST /api/wallet/settle` | Räknar om slagloggen mot banans par i repot, betalar en gång per `roundId` |
| `POST /api/shop/buy` | Butiksköp (Fas 5): katalogpris, lager ≥ 1, debit `klirr` / `owned` / `bagSlots` |
| `GET /api/shop/stock` | Delat butikslager (`shopStock/global`); stub = fullt lager utan Admin |
| `GET|POST /api/shop/refill` | Morgonpåfyllning (Vercel Cron + `CRON_SECRET`); `?force=1` manuellt |
| `GET /api/bulletin` | Öppen anslagstavla (Fas 6); stub = tom lista utan Admin |
| `POST /api/bulletin` | Publicera egen rad (Bearer); soft-fail `admin_unavailable` |

Övning / `practice` ger 0. Utan `FIREBASE_ADMIN_*` svarar wallet/buy **200** `{ ok: false, error: "admin_unavailable" }` (inte 503 — undviker browser-konsolfel) och lokal stub behålls. Butiksköp: `ShopScene` anropar Admin-buy först; vid `admin_unavailable` / saknad token faller den tillbaka till lokal `buyShopItem` (minskar lokal stock-cache). Lager: disc-max 12 (4×3), övrigt 3. Cron: `vercel.json` kör `/api/shop/refill` 04:00 och 05:00 UTC; handlern fyller bara under Stockholm-timme 06 och högst en gång per Stockholm-datum.

Rum: fyrbokstavskod (utan I och O), `visibility: "friends"`. Värden skapar `pixdisc/rooms/{kod}`. En gäst skriver bara sin egen sits. Ingen öppen matchning.

## Synk

1. Spelet läser cachen och ritar gubben direkt.
2. Anonym inloggning om `NEXT_PUBLIC_FIREBASE_*` är satt (apiKey, authDomain, projectId, appId).
3. Firestore-dokumentet jämförs med cachen via `updatedAt` för kläder. Personbästa slås ihop (lägre total vinner per bana) så inget score tappas.
4. Sparning från kläder (`Enter` / Esc), discval eller avslutad runda skriver cache **och** Firestore.
5. **KONTO**: länk om Google/e-post är ledigt (samma uid). Finns kontot redan: byt uid, slå ihop båda profilerna, skriv till det varaktiga uid. Default-kläder skriver inte över en custom look.
6. Lobby hydrerar samma uid innan SKAPA RUM / GÅ MED. Utan env lokalt: `BARA DENNA FLIK` i fliken (tab-Map). På Vercel Production utan nycklar: `ONLINE SAKNAS` + create/join vägrar — aldrig `BARA DENNA FLIK`.
7. Prod (Vercel `pix-disc`) måste alltid visa **ONLINE RUM** (delat online-rum) — samma `NEXT_PUBLIC_FIREBASE_*` som i `.env.example`, satta för Production + Preview + Development. `next.config.ts` failar production-build om nycklarna saknas. Utan nycklar lokalt: **BARA DENNA FLIK**; prod-misconfig: **ONLINE SAKNAS**.

Env (kopiera till lokal fil):

```bash
cp .env.example .env.local
```

```
NEXT_PUBLIC_FIREBASE_API_KEY
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
NEXT_PUBLIC_FIREBASE_PROJECT_ID
NEXT_PUBLIC_FIREBASE_APP_ID
NEXT_PUBLIC_FIREBASE_DATABASE_URL=https://pixdisc-golife-default-rtdb.firebaseio.com
```

Vercel: `vercel env ls` på `go-life-ab/pix-disc` ska lista alla fem nycklar. Playwright `e2e/friends-firebase-smoke.spec.ts` är merge-gate: två webbläsare mot riktig RTDB (via `.env.local` / `.env.example` / CI). Visar lobby **BARA DENNA FLIK** → **fail** med tydligt fel (inte tyst skip). Lokalt utan nycklar: skip + copy-hint; i CI: hard-fail. Kör ensamt: `npm run test:e2e:friends`. Avslutad runda öppnar **resultattavla** (`ResultsScene`) med TILL RUM / LÄMNA (eller NY RUNDA solo).

CLI: `npx firebase-tools@latest login` som **anton@golife.se**, sedan `npx firebase-tools@latest use pixdisc-golife`.
Deploy: `npx firebase-tools@latest deploy --only firestore,database,auth --project pixdisc-golife`.
