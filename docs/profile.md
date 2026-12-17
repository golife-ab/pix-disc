# Profil och kläder

Kläder (mössa, hår, tröja, byxor, skor), namn och senast valda disc ligger i **Firebase**, inte bara i webbläsaren.

## Var

| Lager | Plats | Roll |
| --- | --- | --- |
| Databas | Firestore `profiles/{uid}` i projektet **pixdisc-golife** | Källa till sanning |
| Auth | Firebase Auth, **anonym** | `uid` är dokument-id. Samma gäst på samma enhet tills IndexedDB rensas |
| Cache | `localStorage` nyckel `pixdisc.profile` | Startar spelet offline, fylls i från Firestore |

Projektet är Spark (gratis) och dedikerat till PixDisc. Återanvänd inte capfor, staff, LokkedIn eller zendy.

Realtime Database i samma projekt är för vänrum (lobby-WIP), inte för kläder.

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

## Synk

1. Spelet läser cachen och ritar gubben direkt.
2. Anonym inloggning om `NEXT_PUBLIC_FIREBASE_*` är satt (apiKey, authDomain, projectId, appId).
3. Firestore-dokumentet jämförs med cachen via `updatedAt`. Nyare vinner. Finns bara cache skrivs den upp. Finns bara moln fylls cachen.
4. Sparning från kläder (`Enter` / Esc) eller discval skriver cache **och** Firestore. Utan nät ligger cachen kvar; nästa lyckade synk pushar.

Lobby ska använda samma `uid` i rummens `seats`. Env:

```
NEXT_PUBLIC_FIREBASE_API_KEY
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
NEXT_PUBLIC_FIREBASE_PROJECT_ID
NEXT_PUBLIC_FIREBASE_APP_ID
NEXT_PUBLIC_FIREBASE_DATABASE_URL=https://pixdisc-golife-default-rtdb.firebaseio.com
```

CLI: `npx firebase-tools@latest login` som **anton@golife.se**, sedan `npx firebase-tools@latest use pixdisc-golife`.
