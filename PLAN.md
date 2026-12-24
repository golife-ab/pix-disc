# PixDisc

Pixeldiscgolf i Game Boy Color-stil. Top-down, egna sprites, inte Nintendo-figurer. Spelet heter **PixDisc**. Valutan heter **Klirr**.

Fas 0–8 finns i spelet i varierande grad. Se [genomgången av roadmap och gränssnitt](docs/plan-audit.md) för kvarvarande arbete. Varje fas ska gå att spela lokalt med `npm run dev` innan nästa fas börjar.

Committa och deploya inte förrän Anton ber om det. Håll appen körbar lokalt hela tiden.

Planen styr vad som byggs. Kommer det planering under tiden skrivs den in här, i den fas den hör hemma, innan den byggs.

## Mål för första spelbara versionen

En gubbe på en pixelyta. Piltangenter går. Space sätter igång ett kast: sikte, hyzer, nosvinkel och en mätare för hårdhet. Allt syns i HUD med svenska genvägar. Klädfärg byts och sparas i Firebase (Firestore) med `localStorage` som offline-cache. Det ska gå att installera som PWA.

## Låsta beslut

- **Next.js** App Router, TypeScript, deployas senare på Vercel Hobby.
- **Phaser 3** ritar spelet, bara i webbläsaren (`ssr: false`). Flykt, scoring och rating är rena TypeScript-moduler som Phaser anropar. De testas med Vitest, utan Phaser.
- **Upplösning:** 512×288 logiska pixlar, heltalsskalad, `image-rendering: pixelated`. Närmaste-granne, ingen blur. Dubbelt mot 256×144 så mer av hålet syns. Världen får vara större än skärmen. Kameran följer spelaren.
- **Stil:** Link's Awakening DX. Begränsad palett, 16×16 tiles, dialogrutor i pixeltypsnitt. Discens höjd är skugga plus sprite som lyfts. Ingen 3D-motor.
- **Kontroller i v1 är tangentbord.** Rimliga och kompletta. Touch kommer inte i fas 0.
- **PWA** från start: manifest, ikoner, service worker, `display: standalone`. Serwist.
- **Konto:** anonym Firebase Auth. Kläder (mössa, hår, tröja, byxor, skor), namn och discval ligger i Firestore `profiles/{uid}`. `localStorage` (`pixdisc.profile`) är bara cache. Dedicated project `pixdisc-golife` — återanvänd inte andra appar.
- **Ekonomi och lager, från fas 4:** Firestore i Firebase Spark. Saldo, väska, discar och butikslager skrivs bara från en Route Handler på servern med Firebase Admin. Klienten får läsa.
- **Närvaro, från fas 6:** Firebase Realtime Database. Positioner skrivs inte till Firestore. Spark klarar ungefär 20 000 Firestore-skrivningar per dag, och gång äter upp det.
- **Kast är deterministiska.** Fast tidssteg, egen heltals-trigonometri. Samma indata ger samma landning. Online-läget skickar kastet, inte positioner längs flykten.
- **Svensk UI.**
- **Inga riktiga pengar.** Ingen Stripe.
- **Banor** är JSON i repot, inte i databasen.

## Kontroller

Gång, när kastläget är av:

- `P` eller tryck på spelarens statistik i lobbyn eller XP-rutan på banan. Visa nuvarande värde och nästa förbättring före köp med poäng. Välj med upp och ner. Enter höjer vald färdighet. Varje nivå ger en poäng. XP och val sparas per profil i webbläsaren.

- Pilar: gå upp, ner, vänster, höger. Åtta riktningar om två pilar hålls inne. D-pad till vänster på skärmen gör samma sak (håll inne).
- `C` eller knappen KLÄDER: kläder. Upp och ner (eller klick på rad) väljer mössa, hår, tröja, byxor eller skor. Vänster och höger, knapparna `<` `>` eller färgrutorna byter färg. Mössa har också **INGEN** och köpta hattar. Enter eller SPARA sparar. Esc, `C` eller STÄNG stänger och sparar.
- `V` eller knappen VÄSKA: öppnar markören i väskpanelen till höger. Klick på en disc eller `1`–`7` (tre startdiscar och upp till fyra köpta) byter direkt, även under siktet, men inte medan discen är i luften. Enter byter den markerade. Esc eller `V` stänger markören.
- `L` eller knappen LOBBY: tillbaka till lobbyn.
- `K` eller BUTIK i huvudmenyn öppnar butiken. I grupprummet fungerar även butiksdörren. Butiken är stängd under rundan. Kontroller i butiken (gå till hylla, Space titta/köp, Esc/K lämna). Online-rum delar närvaro i butiken.
- `H` eller GÄST, `T` eller TUR, `B`/`O` eller JÄRVA/ÖVNING: samma som knapparna.
- `Esc`: stäng meny, eller avbryt kast. Knappen AVBRYT gör samma sak.
- Space eller knappen KAST / HÅRDHET / LÅS: kastloopen.

Kast, tre steg. Spelaren står still under kastet.

1. **Space** eller knappen HÅRDHET öppnar siktet. HUD visar sikte, hyzer, näsa, höjd och hårdhet. Klick på en rad (vänster/höger halva) justerar den, samma som tangenterna.
2. **Vänster och höger** vrider vinkeln. **Upp** ökar hyzer. **Ner** ökar anhyzer. **W** höjer näsan. **S** sänker näsan. **D** sänker kastbanan och **E** höjer den. Höjden återställs inför varje kast. D-pad och klick på mätaren gör samma sak. Discen på skärmen lutar och lyfts med vinklarna. Mittläget är platt.
3. **Space** startar hårdhetsmätaren. Den åker mellan 0 och 100. **Space** igen låser värdet och kastar. **Esc** före låsning avbryter och återgår till gång.

Mätaren loopar. Den stannar inte själv. För tidigt eller för sent på toppen är en del av kastet.

Hyzer böjer discen åt ena hållet i slutet av flykten. Anhyzer böjer åt det andra och är lösare i början. Näsa upp ger högre, kortare flykt. Näsa ner ger lägre flykt. Platt kast följer siktet, plus discens egna turn och fade.

Positiv hyzer böjer åt vänster om kastriktningen, mot slutet. Negativ hyzer är anhyzer och böjer åt höger, och mer i början. Vänster är moturs från siktet. I sim och på skärmen ökar y nedåt. Negativ turn drar åt höger tidigt. Fade drar åt vänster sent.

## Gång, tur och hål

Spelaren går. Efter ett kast går man fram till discen. Mellan hål går man den stig banan har. Man skickas inte till liggläget eller nästa tee.

Space kastar bara när spelaren står vid läget (minis / markeringen). Vid betyder högst 1,5 meter från den. Efter upphämtning följer discen handen, men läget stannar kvar och visas bara för den spelare som styrs just nu. Står man längre bort är KAST låst. Första kastet på ett hål sker från teen, där spelaren börjar med discen.

Första banan är Järva DiscgolfPark, hål 1–9, i den ordning och form som klubbens bankarta visar. Tee, fairway, korg och gångstig kommer från den kartan och från OpenStreetMap. Banan ritas inte som en påhittad park. Källa anges i spelet. Hål 10–27 är en senare slinga.

Flera spelare kan kasta samtidigt. Kastet är inte låst till den som har turen. Ett kast från någon annan är giltigt. I hot-seat styr man en spelare i taget och kan byta utan att vänta. Online får flera discar vara i luften.

Turordning följer PDGA 802.02 (away). Sim: `turnPlayerId`, `startPlayerThrow` / `recordPlayerThrow` när discen lämnar handen, `resolvePlayerThrow` / `updateLie` när den stannat. Liggläge och tur räknas om först då, inte under flykten.

- Första hålets tee: gruppens ordning (scorekort / hot-seat). Online-rum blandar `teeOrder` i lobbyn (`shuffleTeeOrder`), inte i Firebase-lagret.
- Nästa håls tee: lägst antal slag på förra hålet kastar först. Lika slag behåller förra hålets tee-ordning (802.02.B).
- Tills alla har ett vilande läge efter utkast: tee-ordning, inte away. Ett dåligt utkast ger inte extra kast före de andra.
- När alla har lämnat teen: längst från korgen bland dem som inte är klara (away). Lika avstånd: den vars läge etablerades först (discen stannade först).
- Omkast från samma läge (vatten, 802.02.D): samma spelare behåller turen.
- Turmarkeringen tvingar inte vem som får kasta (802.02.E). Den visar bara turen.

Ett nytt hål kan inte påbörjas förrän alla är klara med det pågående. Klar betyder att discen ligger i korgen. Efter hålet visas resultat, XP och vägen till nästa tee. Man får gå dit direkt. Inom 1,5 m från tee öppnas nästa hål automatiskt när alla är klara. Space börjar då sikta. Nästa hål skapas med `startNextHole` (samma id, ny tee-ordning).

## Kastmodell

Ren funktion, ingen Phaser.

Indata:

- position `x`, `y`
- siktvinkel i grader
- hyzer −1…1 (negativt är anhyzer)
- nosvinkel −1…1 (positivt är näsa upp, negativt är näsa ner; saknas räknas som 0)
- hårdhet 0…100
- disc: speed, glide, turn, fade
- vind: `x`, `y` (banvind på varje hål; HUD och karta visar riktning och styrka)

Simulering i fast steg, 60 steg per sekund, max några sekunder flygtid. Position, höjd och hastighet i heltal med fast skala så att webbläsare inte glider isär.

Höjd börjar över noll, faller mot slutet. Skuggan ligger på marken. Spriten ritas ovanför skuggan i proportion till höjden. Vid första markkontakten kan en snabb, flack disc studsa vidare på gräset. Branta kast tappar mer fart. Puttar och vattenlandningar studsar inte. Träd har en smal stam, en bredare krona och en avsmalnande topp. Discen kan flyga under grenarna eller över toppen. Samma flykt gäller mot trädet: stabilitet (turn och fade) och vinkel (hyzer, anhyzer, platt) avgör linjen. Vatten och OB kommer i fas 2 som straff på banan. På övningsytan i fas 0 finns redan ett träd och en OB-linje, så stopp, markering och hämtning går att prova.

Första discarna, flykttal i samma anda som riktiga discar men förenklade:

| Disc | Roll | Speed | Glide | Turn | Fade |
| --- | --- | --- | --- | --- | --- |
| Putter | start | 2 | 3 | 0 | 1 |
| Mid | start | 5 | 4 | −1 | 1 |
| Fairway | start | 7 | 5 | −1 | 2 |

Distance drivers och fler formar finns bara i butiken senare. Startväskan har de tre ovan.

## Kläder

Åtta färger vardera för mössa, hår, tröja, byxor och skor, ur en låst palett. Mössa har nio grundval samt köpta hattar. Grundvalen är åtta färger plus **INGEN** (mösspixelna tar hårfärgen). Byt färg genom palettbyte på spriten, inte genom nya bilder per färg. Palettnycklar: `h` mössa, `a` hår, `t` tröja, `n` byxor, `b` skor. Spara i Firestore `profiles/{uid}` och cacha i `localStorage` under nyckeln `pixdisc.profile`. Se `docs/profile.md`.

Klädmenyn har både knappar på skärmen och tangentbindningar. Samma handlingar: öppna, välja rad, byta färg, spara, stänga.

```ts
type Profile = {
  profileId: string
  name: string
  shirt: number
  hat: number
  hair: number
  pants: number
  shoes: number
  updatedAt: string
}
```

Saknas profil vid start: skapa ett id, namn "Spelare", tröja 0, mössa 1, hår 0, byxor 0, skor 0. Gamla profiler utan hår/byxor/skor får 0.

## PWA

- Namn: PixDisc. Kort namn: PixDisc.
- `display: standalone`, porträtt inte tvingat. Spelet är landskap.
- Ikoner 192 och 512, enkel pixel-disc på mörkgrön botten `#0f380f`.
- Service worker via Serwist så den går att installera på skrivbordet.
- Offline behöver inte köra hela spelet i fas 0. Manifest plus worker räcker för installation. Cacha skalet när det är enkelt.

## Arkitektur

```
src/app                sidor och layout
src/game/sim           flykt, kollision, scoring, rating
src/game/phaser        scener, kamera, input, sprites
src/content/courses    hål och tilemaps
src/profile            localStorage-cache för kläder
src/cloud              Firebase Auth + Firestore-profil (RTDB-regler redo för lobby)
public                 ikoner, tiles, manifest
```

Phaser-instansen skapas i `useEffect` och förstörs vid unmount. Den läggs inte i React-state.

Firestore används inte som positionsström. Realtidsdatabasen används inte som plånbok.

## Ekonomi (fas 4 och framåt)

Start: **60 Klirr**, tygpåse med **5 platser**, putter, mid och fairway.

| Sak | Plats eller roll | Pris |
| --- | --- | --- |
| Tygpåse | 5 | start |
| Rundväska | 10 | 180 Klirr |
| Tourväska | 16 | 420 Klirr |
| Discar | sidogrades, inte rena upgrades | 35–100 Klirr |

Väskan ger bara fler platser. Den syns på gubben.

En klarad runda som servern räknat om från kastloggen:

- par ger 25 Klirr
- varje slag under par ger +10, tak 80
- sämre än par ger ändå 15 om rundan gås klart
- ess ger +20 extra

Övning offline ger inget. Klienten skickar inte "jag sköt −8".

Butiken är ett rum med **hyllor**. Varje form ligger i fyra färger, tre exemplar per färg. Gå fram till hyllan och tryck Space för att läsa: namn, flykttal, färg, pris, antal kvar. Space igen köper om väskan har plats och Klirr räcker. Köpet tar bort exemplaret för alla. Full väska: titta går, köp går inte.

Påfyllning: varje morgon 06:00 Europe/Stockholm sätts lagret till max, via en Vercel Cron som anropar en admin-route. En klarad runda lägger också tillbaka en disc på en slumpad tom plats, tak maxlagret.

Köp sker i en transaktion: autentiserad användare, pris från katalogen, lager minst 1, saldo minst pris, väskan inte full. Annars händer ingenting.

## Rating

- Bana 1 har bas 900. Par på den banan är rating 900.
- `rundrating = clamp(bas + (par − slag) × 16, 600, 1100)`
- Under 3 rundor: Orankad.
- Annars snittet av de senaste 8 rundratingarna, avrundat.

## Lobby och andra spelare (fas 6–7)

- Min spelare (P) finns i huvudmenyn, grupplistan, grupprummet och på banan. Markera lediga poäng. När panelen är öppen ska inga knapptryck gå vidare till rummet.
- En enda knapp för rumskod öppnar samma typ av textdialog som för namn. Enter skickar och Esc avbryter. Öppna grupper går fortfarande att välja direkt.
- Visa nästa handling en gång. Prioritera redo, kast och vägen till nästa tee framför återkommande statusrader.

Huvudmenyn har solospel, skapa öppen grupp, lobby och butik. Lobbyn visar väntande spelare och öppna grupper med lediga platser via RTDB `pixdisc/lobby/{uid}`. Välj en grupp direkt eller öppna ANGE RUMSKOD med Enter och skriv eller klistra in fyra bokstäver. Backspace tar bort en bokstav. Äldre rum visas inte i listan. Nätet är Firebase Auth (anonym) + Realtime Database på Spark i **pixdisc-golife** (`anton@golife.se`). Utan `NEXT_PUBLIC_FIREBASE_*` körs rummen lokalt i fliken. Kläder ligger i Firestore `profiles/{uid}`; rum i RTDB `pixdisc/rooms/{kod}`. Samma Auth-uid.

Klubbhuset är ett golv att gå på.

- Dörr in till butiken.
- I vänrum väntar spelarna i klubbhuset. Tavlan öppnar banmenyn med Space, klick eller B. Värden väljer bana för alla. Endast medspelare har små namn över figurerna.
- Öppna topplistan med T, knappen TOPPLISTA eller ett klick på pokalerna i grupprummet. Den visar topplistan: namn, rating, bästa runda per bana. Ingen separat sida som ersätter tavlan. En ruta i spelet räcker.
- Markera eller ångra redo med R, knappen REDO eller Space på redo-ytan. Banbyte återställer alla och ett butiksbesök återställer den spelaren. När alla är redo startar rundan automatiskt.

Alla i huset syns, med namn, tröja och väska. Närvaro skrivs till Realtime Database och tas bort när fliken stängs.

På banan, i en grupp, syns de andra vid sitt liggläge. Deras disc simuleras lokalt från kastet de skickat.

Rum: kort kod, värden väljer bana, turordning slumpas, kast är append-only.

Lobby (fas 6–7): samma Firebase-projekt `pixdisc-golife`. Anonym Auth + Firestore-profil är redan inkopplad. Redo-ytan ger `{ playerIds, names, firstTeeOrder, courseId }`. `createGroup(names, tee, basket, par, { playerIds, teeOrder: firstTeeOrder })`. Klienten skickar kastet (sikt, hyzer, nosvinkel, höjd, hårdhet, disc), inte positioner längs flykten och inte tur-id. Alla replayar flykten, anropar `resolvePlayerThrow` när discen stannat, och läser `turnPlayerId` / `canStartNextHole` ur samma state. Realtime Database för rum, närvaro och append-only kastlogg (`database.rules.json` är deployad). Firestore för profil och senare ekonomi. Återanvänd `NEXT_PUBLIC_FIREBASE_*` och `src/cloud/config.ts`.

Hot-seat, samma tangentbord, två namn, inget nät: fas 3.

## Scoring på banan

- Slag räknas per kast.
- Vid landning i vatten räknas kastet och en plikt. Välj vattenkanten där discen senast lämnade land (1) eller kasta om från förra läget (2). Nästa kast räknas som vanligt.
- OB: slag + 1. Nästa kast sker där discen gick ut, inte från liggläget i OB och inte från förra kastet. En markering visar den platsen. Discen ligger kvar där den landade. Spelaren måste gå dit och hämta den innan det går att kasta. Sedan kastas det från markeringen.
- Korg när discen överlappar korgen och höjden är låg. Då tar flykten slut. Discen fastnar i korgen och ritas där. Den flyger inte igenom och lägger sig inte på marken bredvid.
- Max per hål: par + 4.
- Ess: hål i ett kast.

## Faserna

Varje fas slutar med att `npm run dev` och `npm test` går, och att det som listas går att göra i webbläsaren.

### Fas 0 — Gubbe, kläder, kastkänsla

- Förbättra spelarmodellen, visa ryggväskan och ställ ned den vid kast och när väskan öppnas. Nollställ hyzer och anhyzer inför varje nytt kast. Ge puttar i cirklarna en låg, kort bana och låt höjd och träff i kedjorna avgöra korgträffen.

Ursprunglig avgränsning för den första spelbara versionen följer nedan.

- Next.js, TypeScript, Phaser, Vitest, Serwist, PWA-manifest och ikoner.
- En gräsyta, pixelgubbe, skugga. Ytan har en tee, en korg, minst ett träd och en OB-linje.
- Pilar går.
- Lobbyn ska invänta sparad inloggning och visa aktuell kontostatus efter inloggning och återbesök.
- Namn-, e-post- och lösenordsfält ska få alla tangenttryck medan dialogen är öppen. Spelets kortkommandon ska fungera igen direkt efteråt.
- `C` eller knappen C KLÄDER byter mössa, hår, tröja, byxor och skor. Färgen finns kvar efter omladdning.
- Kastloopen: Space, vinkel, hyzer och anhyzer, nosvinkel, hårdhetsmätare, kast. HUD visar mätare och svenska genvägar. Discen flyger och landar. Skuggan stannar på marken.
- Space kastar bara när spelaren står vid discen, högst 1,5 meter ifrån. Efter landning går man hela vägen dit. Man skickas inte. Står man längre bort händer inget.
- Träff i korgen, med låg höjd, stoppar flykten. Discen fastnar i korgen och blir kvar där. Den flyger inte igenom.
- Träd stoppar discen i plan. Samma kastmodell avgör om den träffar: turn, fade och vinkel. Efter träffen ligger discen vid trädet, och nästa Space kräver att man gått dit.
- OB: en markering visar var discen gick ut. Det är där nästa kast ska ske. Discen ligger kvar i OB. Spelaren måste gå och hämta den först. Först därefter går det att kasta, från markeringen. Straffslaget räknas inte i den här fasen.
- Inget scorekort än.
- Sim-tester: platt kast landar längs siktet, hyzer och anhyzer böjer åt varsitt håll, näsa upp toppar högre och landar kortare än näsa ner, hårdhet 100 går längre än hårdhet 20, samma indata ger samma landning två gånger. Korgträff med låg höjd avslutar flykten i korgen. Träff i träd stoppar discen. OB ger kastpunkt där discen gick ut, och kastet är stängt tills discen är hämtad.

### Fas 1 — Hålet tar slut

Gång till discen, kast bara därifrån och korgträff är redan fas 0.

- [x] Hålet är klart när discen ligger i korgen.
- [x] Slagräknare på skärmen.
- [x] Gå till anslagstavlan vid sista korgen efter rundan och öppna resultatet med Space. Därifrån går det att starta en ny runda.

### Fas 2 — Hinder

Träd, OB-markering och hämtning är redan fas 0, på övningsytan.

- [x] Vatten på övningsytan ger en plikt och val mellan vattenkant och omkast.
- [x] OB-kastet ger slag + 1. Tester på straff och max-slag (par + 4).
- Samma regler på riktiga hål (kommer med fas 3).

### Fas 3 — Nio hål

- [x] Järva Front9 data: hål 1–9, par, längd (UDisc short), provisorisk geometri + källa. OSM-ritning kommer.
- [x] Scorekort-modul: slag, mot par, personbästa i `localStorage`.
- [x] Spela Front9 i Phaser (`B`): efter korg går man till nästa tee (skickas inte). `O` tillbaka till övning.
- [x] Scorekort-HUD under rundan + personbästa vid rundslut.
- [x] Hot-seat. Turmarkering enligt regeln längst från korgen. Kast är inte låsta. Man kan byta spelare och kasta utan att vänta.
- [x] Nästa hål öppnar inte förrän alla är klara med hålet.
- [x] Korta chiptune-signaler via Web Audio för kast, korg och birdie.

### Fas 4 — Klirr

- [x] Anonym Firebase-inloggning, sparad lokalt av SDK:t.
- [x] Startpaket på servern (`POST /api/wallet/ensure` + Admin; mjuk 200 `admin_unavailable` utan secrets).
- [x] Route Handler räknar om slagloggen mot banans par och betalar Klirr (`POST /api/wallet/settle`, ledger per `roundId`).
- [x] Praxis utan nät ger noll (övning / `practice` avvisas; klientstubben betalar 0).
- [x] Klient får inte längre skriva `klirr`/`owned`/`bagSlots` (Firestore-regler + clothes-only merge). Deploy `firestore.rules` required for prod.
- [x] Butiksköp via Admin (Fas 5) — `POST /api/shop/buy`; lokal stub när Admin saknas.
- [x] Butikslager via Admin (Fas 5) — `shopStock/global` + morgoncron.

### Fas 5 — Butik

- Sälj hattar som går att bära och drivers med olika flygegenskaper som kan väljas ur väskan efter köp.

- [x] Hyllrum, titta, köp (klient + Admin-buy).
- [x] Full väska blockerar disc-köp (starter 3 + ägda discar vs `bagSlots`).
- [x] Lager minskar för alla (`shopStock/global`, max 12 disc / 3 övrigt).
- [x] Väskor via Admin (ingår i buy).
- [x] Morgonpåfyllning (`GET/POST /api/shop/refill`, Vercel Cron 04:00+05:00 UTC → 06:00 Europe/Stockholm, idempotent per datum).

### Fas 6 — Klubbhus

- [x] Gå omkring (klubbhusgolv och interaktionsytor i en grupp).
- [x] Se andra (`clubPresence/{uid}` — namn, tröja, väska, redo).
- [x] Anslagstavla med topplista (`GET/POST /api/bulletin` + lokal fallback).
- [x] Dörr in till butiken (hotspot → ShopScene, returnerar till klubbhuset).
- [x] Redo-yta för gruppen (automatisk start när alla är redo).

### Fas 7 — Online-runda

- Testa en gemensam runda med två separata klienter. Visa andra spelares väskor på ryggen, öppna på marken vid discval och stängda på marken vid kast. Håll namn, discar och kast synkade även vid hålbyte och återbesök i rummet.
- Visa samtliga korgar med hålnummer i banvärlden och på kartan (Q eller KARTA) och markera aktuell korg. Bara aktuell korg räknas vid kast.


- [x] Rum med kod. Gruppen syns på hålet. Samma flykt hos alla.
- [x] Samma turmarkering och hålspärr som på plats (`turnPlayerId`, `canStartNextHole`, `startNextHole`). Flera kast kan vara i luften.

### Fas 8 — Mer bana

- Ge XP för avslutade hål och låt spelaren fördela färdighetspoäng mellan distans, precision och vinkelkontroll. Börja med lägre kraft och mindre kontroll.

- Stoppa spelaren vid hus, trädstammar, häckar, staket och butiksinredning, håll kastlägen nåbara och låt spelare simma långsammare i dammar. Behåll vattenplikt för discen.

- Grafikpass för hela spelet. Bygg originalmodeller i Sculta för torg, banor, utrustning, butik, klubbhus och resultat. Baka till palettbegränsade 2D-sprites i förväg. Behåll 512×288, kollisionsytor, läsbar HUD och befintliga kontroller. Kontrollera flödet från lobbyn och tillbaka.
- [x] Vind i kastsimuleringen på varje hål (övning, Front9, skog och 10–27). HUD och karta (Q / KARTA) visar riktning och styrka.
- [x] Skogsbana (9 hål, täta träd, vind). Banorna kläs med fler träd och tydligare fairway så de känns som skogsbanor.
- [x] Achievements (ess, birdie, klarad bana, trädstopp, vindkast).
- [x] Omkast med plikt. R eller OMKAST +1 och sedan bekräftelse. Första kastet står kvar, plikten ger ett slag och nästa kast från det förra läget räknas normalt.
- [x] Järva hål 10–27 som egen slinga, samma gång och samma turregler.

### Nästa steg att planera — bilresan

Prioriterad idé från [idélistan](ideas/inbox.md). När gruppen är redo lastar spelarna väskorna i bagaget och kliver in. En spelare kör till banan på en ny väg varje gång. Börja med den befintliga gruppstorleken på högst fyra. Beslut kvar om förarval, frånkoppling och hur övning och solo ska fungera.

## Antaganden

- Gemensam butik för alla spelare, inte ett lager per grupp.
- Öppen topplista med visningsnamnet och öppna grupper i lobbyn. Äldre rum kräver kod.
- Fem platser i startpåsen, så två discar får köpas innan en större väska behövs.
- 60 Klirr från start, nog till en billig disc, inte till en väska.
- Första banan är Järvas hål 1–9, efter klubbens karta och OpenStreetMap, inte en egen park.
- Tur visas. Den tvingar inte vem som får kasta.
- Skärmen är 512×288. Banan är större, och kameran följer den som går.
