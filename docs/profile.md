# Profil, kläder och vänrum

Kläder (mössa, hår, tröja, byxor, skor), namn och senast valda disc ligger i **Firebase**, inte bara i webbläsaren. Vänrum använder samma inloggning.

## Var

| Lager | Plats | Roll |
| --- | --- | --- |
| Databas | Firestore `profiles/{uid}` i projektet **pixdisc-golife** | Källa till sanning för kläder |
| Rum | Realtime Database `pixdisc/rooms/{kod}` | Vänner-bara lobby |
| Auth | Firebase Auth, **anonym** | `uid` är dokument-id och sits-id |
| Cache | `localStorage` nyckel `pixdisc.profile` | Startar spelet offline, fylls i från Firestore |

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
  updatedAt: string // ISO-8601
}
```

Regler: bara ägaren får läsa och skriva sitt dokument. Ingen delete. Prototype-regler — granska innan spelet delas brett.

Rum: fyrbokstavskod (utan I och O), `visibility: "friends"`. Värden skapar `pixdisc/rooms/{kod}`. En gäst skriver bara sin egen sits. Ingen öppen matchning.

## Synk

1. Spelet läser cachen och ritar gubben direkt.
2. Anonym inloggning om `NEXT_PUBLIC_FIREBASE_*` är satt (apiKey, authDomain, projectId, appId).
3. Firestore-dokumentet jämförs med cachen via `updatedAt`. Nyare vinner. Finns bara cache skrivs den upp. Finns bara moln fylls cachen.
4. Sparning från kläder (`Enter` / Esc) eller discval skriver cache **och** Firestore. Utan nät ligger cachen kvar; nästa lyckade synk pushar.
5. Lobby hydrerar samma uid innan SKAPA RUM / GÅ MED. Utan env: `LOKALT RUM` i fliken.

Env:

```
NEXT_PUBLIC_FIREBASE_API_KEY
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
NEXT_PUBLIC_FIREBASE_PROJECT_ID
NEXT_PUBLIC_FIREBASE_APP_ID
NEXT_PUBLIC_FIREBASE_DATABASE_URL=https://pixdisc-golife-default-rtdb.firebaseio.com
```

CLI: `npx firebase-tools@latest login` som **anton@golife.se**, sedan `npx firebase-tools@latest use pixdisc-golife`.
Deploy: `npx firebase-tools@latest deploy --only firestore,database --project pixdisc-golife`.
