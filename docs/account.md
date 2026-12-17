# Så behåller du PixDisc-kontot

Anonym inloggning räcker i **den här** webbläsaren. Ny telefon, ny dator eller rensad cache = ny gäst = kläder och personbästa borta.

## En gång per Google- eller e-postkonto

1. Öppna [pix-disc.vercel.app](https://pix-disc.vercel.app) (eller localhost).
2. I lobbyn: **KONTO** (tangent **A**).
3. **GOOGLE** (G) *eller* **E-POST** (E).
4. Vänta på **SPARAD** / **HÄMTAD**. Statusraden ska inte längre säga GÄST.

Samma Google/e-post på nästa enhet: KONTO → GOOGLE eller E-POST → **HÄMTAD**. Kläder, namn, discval och personbästa slås ihop, de nollställs inte.

## Vad som händer

| Du gör | Auth | Firestore |
| --- | --- | --- |
| Spelar som gäst | anonym `uid` | `profiles/{uid}` |
| Första GOOGLE/E-POST | länkar inloggningen, **samma uid** | samma dokument, nu hållbart |
| Samma inloggning på ny enhet | byter från ny gäst till det sparade uid | hämtar dokumentet, slår ihop med ev. gästkläder |
| Annat Google/e-post | byter uid | slår ihop båda `profiles/{uid}` (nyare kläder, bästa score per bana, namn från dest-kontot om det inte är "Spelare") |

Gäst utan KONTO försvinner när Firebase städar anonyma användare (om det slås på) eller när du byter enhet.

## Inte lösen i chatten

E-postlösen är minst 6 tecken. Google-popup kräver att domänen är tillåten: `localhost`, `pix-disc.vercel.app`. Preview-URL:er på Vercel kan ge `DOMÄN EJ TILLÅTEN` — använd production eller localhost.

CLI: `anton@golife.se`, projekt **pixdisc-golife**. Spark. Ingen extra Auth-leverantör som kostar.
