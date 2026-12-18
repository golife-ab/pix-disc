# PixDisc – kontroll mot PLAN.md

## Läget efter PR #67 och lokal genomgång av lobbyn

Faserna 0–8 har spelbar kod. Markeringarna i [planen](../PLAN.md) behöver läsas tillsammans med följande avvikelser. Den äldre granskningen längre ned beskriver ett tidigare kodläge.

### Viktigast inför nästa steg

**Bilresan är fortfarande en [idé](../ideas/inbox.md).** När alla är redo går [grupprummet](../src/game/phaser/ClubhouseScene.ts) via [lobbyn](../src/game/phaser/LobbyScene.ts) direkt till banan. Det finns ingen spelbar lastning, fordonsstyrning eller väg. Gruppen har högst fyra platser.

Föreslagen första spelbara resa med två klienter

1. Alla markerar sig redo. Samma grupp, bana och rund-id följer med till bilen.
2. Varje spelare lastar sin väska och kliver in. Alla ser vem som saknas. Föraren kan köra först när alla är med.
3. En förare styr. Passagerarna ser samma väg och bil. Slumpa vägen en gång per resa och dela värdet som skapar den mellan klienterna.
4. Vid ankomst ser alla samma första tee och turordning. Testa också att en förare som tappar anslutningen inte låser resten av gruppen.

### Avvikelser från planen

| Del | Vad som finns och vad som återstår |
| --- | --- |
| 0–3, kast och hål | Val vid vatten, en plikt, höjd, studs och trädträffar finns. [Front9](../src/content/courses/jarva-front9.ts) har egen pixelgeometri. [10–27](../src/content/courses/jarva-back18.ts) har provisorisk geometri. |
| 4, Klirr | [Klienten](../src/cloud/wallet-api.ts) skickar slag per hål. Servern använder banans par. Avräkning från enskilda kast återstår. |
| 5, butik | [Lagret](../src/content/shop-stock.ts) räknar per artikel. Separata färgantal och påfyllning efter rundan återstår. [Köp](../src/server/shop/buy-service.ts) skriver plånbok och lager i två steg. Ett avbrott kan ge olika saldo och lager. |
| 6, topplista | [Klubbhuset](../src/game/phaser/ClubhouseScene.ts) skickar tom ratinghistorik. [Topplistan](../src/game/sim/leaderboard.ts) väljer ett personbästa per spelare. Planen kräver historik och bästa per bana. |
| 7, flerspelarläge | Gemensam [resultattavla](../src/game/phaser/resultsHud.ts) efter rundan med resultat per hål och placeringspriser finns. Topplistan i väntrummet är separat. |
| 8, utveckling och vind | [XP och färdigheter](../src/game/sim/skills.ts) sparas per profil i webbläsaren. Inloggning ger ingen synk mellan enheter. Vind finns på Skog och 10–27. Vind på Front9 samt disc som träffar spelare och ger plikt återstår. |

### Skärm för skärm

| Vy | Ändrat lokalt | Nästa förenkling att prova |
| --- | --- | --- |
| Huvudmeny | Visar nätvarning vid behov. Min spelare får egen vy. | Samla namn och konto i spelarvyn. Behåll butik direkt i huvudmenyn. |
| Grupplista | Öppna grupper går att välja direkt. En knapp öppnar kodfält med vanlig textredigering. P öppnar Min spelare utanför dialogen. | Lyft öppna grupper först. Visa kodinmatning som alternativ. |
| Grupprum | Den inaktiva GÅ-knappen ersätts av Min spelare. Lediga poäng markeras. | Visa vald bana, antal redo och vem som saknas. Visa bara en uppmaning vid redo-ytan. |
| Banan | Klirr tas bort ur slagpanelen. KAST och HÄMTA markeras när de är tillgängliga. Dubbla instruktioner vid läget försvinner. | Samla kläder och lokala banbyten i en meny. Behåll karta, väska, pliktval och vägen till nästa tee direkt åtkomliga. |
| Butik | Saldo och väskplatser syns där de behövs. | Slå ihop Lämna och Tillbaka på butiksgolvet. Behåll Stäng hylla när en vara är vald. |
| Rundslut | Den gemensamma tavlan från PR #67 behålls. | Lyft nästa mål tills tavlan öppnats. Visa placering och totalslag först på tavlan. |

## Historisk granskning

Granskning av lokalt utgångsläge `e109373` med grafikpasset nedan. Alla nio faser har körbar kod. Flera avprickade krav saknar däremot en fungerande kedja från spelarens handling till sparat resultat.

## Uppföljning i samma PR

- Slagtak, gäst sist och fjärrspelare sist går nu genom gemensam kontroll för rundslut. XP ges en gång per registrerat eget hål.
- Alla fyra butiksdiscar kan väljas, kastas och spelas om. KURVA provades från köp till omspelning i en lokal webbläsare. Nya discplatser och köpta hattar kräver uppdaterade Firestore-regler för molnsparning.
- Ett tidigare träd stoppar nu kastet före korgen. Puttar inom 20 meter med speed högst tre får en egen bana och en rekommenderad kraft.
- Rumsändringar bevarar nu närvaro, andras platser och pågående kast. Värden nollställer kast och hål vid ny start. Spelordningen publiceras tillsammans med rundans id. Två klienter provades på Front9 och i två hela övningsmatcher.
- Serveravräkning och övriga avvikelser i tabellen kvarstår om inget annat anges.

## Ursprungliga fynd före uppföljningen

1. **Rundslut kan utebli.** Vid par + 4 sätter gruppen spelaren som klar, men `advanceFlight` anropar `finishActivePlayerHole` bara för korg. När en fjärrspelare avslutar sist går `advanceRemoteFlights` aldrig vidare till resultattavlan. Om en lokal gäst avslutar sist styr gästens `trackScore` även huvudspelarens belöning. Se [PracticeScene](../src/game/phaser/PracticeScene.ts) och [gruppens hålstatus](../src/game/sim/group.ts).
2. **Köpta discar går inte att spela med.** I lokal butik minskade saldot från 60 till 25 Klirr vid köp av Approach. Väskan visade fortfarande bara Putter, Mid och Fairway. Både [väskans urval](../src/game/sim/bag.ts) och [kast i rum](../src/cloud/room-throw.ts) utgår från startdiscarna.
3. **Servern får hålsummor.** [Klienten](../src/cloud/wallet-api.ts) skickar slag per hål. [Servern](../src/server/wallet/score-log.ts) kontrollerar hål och använder banans par. Enskilda kast simuleras aldrig om. Lokal förskottsbetalning ligger kvar om serveravräkningen misslyckas. [Plånbok och kvitto](../src/server/wallet/settle-service.ts) respektive [plånbok och butikslager](../src/server/shop/buy-service.ts) skrivs separat. Avbrott kan ge olika tillstånd.
4. **Rumsuppdatering kan skriva över data.** [Lobbyadaptern](../src/cloud/lobby-rtdb.ts) ersätter hela rumsnoden med [metadata och platser](../src/cloud/room-record.ts). Där finns också närvaro och kastlogg. Behåll dessa grenar vid ändringar. Kontrollera med två klienter och emulator innan skarp drift.

## Fas för fas vid första granskningen

| Fas | Finns i koden | Återstår efter grafikpasset |
| --- | --- | --- |
| 0 | Next, Phaser, svensk HUD, PWA-manifest, ikoner, worker, kläder, deterministisk flykt och hämtning | [Korg testas före träd](../src/game/sim/flight.ts). Ett tidigare träd kan förlora mot en senare korgträff. [Discbyte](../src/game/sim/bag.ts) sätter `holding` även om den kastade discen inte har hämtats. Då döljs markdiscen. |
| 1 | Slagräknare, vanlig korgträff, resultat och ny övningsrunda med Space | Ingen ytterligare avvikelse i det normala soloflödet. |
| 2 | Vatten, OB, hämtning, straff och slagtak i simuleringen | Se rundslut ovan. [Turavstånd vid OB](../src/game/sim/flight-resolve.ts) räknas från landningen i stället för korsningen. Vatten använder alltid förra läget. Stöd för dropzone saknas även där hålbeskrivningen nämner en. |
| 3 | Front9, scorekort, lokalt personbästa, gång till nästa tee, hot-seat och ljud | [Järva](../src/content/courses/jarva-front9.ts) har provisorisk geometri. Klubbens karta och OSM återstår enligt planen. Banorna ligger i TypeScript, inte JSON. Lokalt spelarbyte kräver gångläge. Gäst sist påverkar belöningen. |
| 4 | Anonym inloggning, serverstartpaket, Klirr-formel, kvitto per runda, övning utan betalning | Se serveravräkning ovan. Verifiera även aktuell driftsättning av Firestore-reglerna. |
| 5 | Butik, hyllor, priser, kapacitet, gemensamt lagersaldo och morgonjobb | [Lager](../src/content/shop-stock.ts) räknar 12 per form utan färgval eller separata antal för fyra färger. Ingen påfyllning av en tom plats efter runda. Se köp och spelbara discar ovan. |
| 6 | Klubbhus, närvaro, tavla, butiksdörr, redo-yta och synlig väskstorlek | [Ratingformeln](../src/game/sim/rating.ts) finns men rundor fyller inte historiken. [Klubbhuset](../src/game/phaser/ClubhouseScene.ts) skickar en tom lista och [tavlan](../src/game/sim/leaderboard.ts) väljer ett enda bästaresultat. |
| 7 | Privata koder, gemensamma kast, parallella flykter, turmarkering och hålspärr | [Vanliga rum](../src/game/sim/lobby.ts) börjar med värden. Klubbhusets lottade ordning sparas inte gemensamt för anslutande spelare. Se rumsuppdatering och fjärrspelare sist ovan. |
| 8 | Vind, skogsbana, prestationer, omspelning och hela slingan 10–27 | [Slingan](../src/content/courses/jarva-back18.ts) har provisorisk geometri. Resultattavlan visar nu båda niorna. |

## Kontroller och avgränsning vid första granskningen

- Simulering på övningsteen med Fairway, sikte 21°, hyzer +0,3, näsa 0 och hårdhet 90 gav korg vid steg 156 trots trädkontakt vid steg 96 på samma bana utan korg.
- Scenmetoderna kördes med simulerade beroenden på sista hålet i Front9 efter åtta par. Eget ess gav nio hål och 65 Klirr. Miss vid slagtaket gav åtta hål utan resultattavla. Fjärrspelare sist gav nio hål utan tavla. Gäst sist gav nio hål och noll Klirr.
- Lokalt webbläsarpass utan Firebase omfattade lobby, konto och kodinmatning, fyra banstarter, kläder, väska, klubbhus, tavla, redo, butik, kast och återgång. Resultattavlan för 18 hål provades med syntetiska hålsiffror.
- Grafikpasset tillför [Sculta-modeller](../assets/sculta/README.md), banöversikter, källtext, väskor på spelaren och klädprovning. Det rättar dold nätstatus och hjälprad, försvunna spelarsprites vid återbesök, kvarhängande omspelning och spelarlista mellan rundor samt avklippt resultattavla.
- Testerna fastställer inte skarp Firebase-synk, verkliga köp, drift av cron, installation på enhet eller geografisk noggrannhet. Inga ändringar i spelregler för poäng, ekonomi eller nätprotokoll ingår.
