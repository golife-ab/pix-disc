# Sculta-källor för PixDisc

3D-modeller i [Sculta-Pipe](https://github.com/wrong-nebula/sculta). Modellerna är byggda med native `sculta` 0.4.7, inte Aseprite och inte Blender.

Studio-PNG är referens (SSAO, vy-etikett). In-game HUD är `paintPixelPanel` / `pixelUi` — krispa pixlar, FireRed-pergament (cream fill, ink/navy/sky-ram), ingen uppskalad 3D-render.

## Verktyg

```
sculta
sculta-mcp
```

Installera `sculta` enligt instruktionerna i [Sculta-repot](https://github.com/wrong-nebula/sculta). Om binären hamnar i `~/.local/bin`, lägg den katalogen i `PATH`.

## Bygg om renders

```sh
sculta eval --strict --unit mm --out disc.glb --render disc-top.png --view top --size 64 disc.sculta
sculta eval --strict --scene --unit mm --out ui-panel.glb --render ui-panel-front.png --view front --size 320 ui-panel.sculta
sculta eval --strict --unit mm --out ui-button.glb --render ui-button-front.png --view front --size 128 ui-button.sculta
sculta eval --strict --scene --unit mm --out tree.glb --render tree-front.png --view front --size 256 tree.sculta
sculta eval --strict --scene --unit mm --out basket.glb --render basket-front.png --view front --size 256 basket.sculta
sculta eval --strict --scene --unit mm --out pond.glb --render pond-top.png --view top --size 256 pond.sculta
sculta eval --strict --unit mm --out tuft.glb --render tuft-front.png --view front --size 128 tuft.sculta
```

## Filer

| Fil | Användning |
| --- | --- |
| `disc.sculta` | Fairway ~21 cm. Toppvy till `paintDisc`. |
| `ui-panel.sculta` | Dialogplatta. Silhuett till `paintPixelPanel`. |
| `ui-button.sculta` | Knappplatta. Silhuett till `paintPixelButton`. |
| `tree.sculta` | Fairwayträd. Front/iso-studie till `paintTree` (16×24, två varianter). |
| `basket.sculta` | Kedjekorg. Front/iso-studie till `paintBasket`. |
| `pond.sculta` | Vatten + sandbank. Toppvy till `paintWaterPond`. |
| `tuft.sculta` | Tre grässtrån. Studie till sparse GBA-tufts. |

In-game bana är `worldArt.ts` — krispa pixlar, mint-gräs, 1 px kanter. Inte uppskalad Sculta-PNG.

## Spelgrafik från modellerna

De sju studierna ovan ligger kvar som referens. Spelet använder 23 nya Sculta-scener med 36 projektioner. Varje modell har redigerbar källa och en GLB i den här katalogen. [Byggskriptet](../../scripts/bake-models.mjs) anger storlek, kameravinkel och kontur per projektion.

| Plats | Sculta-källor |
| --- | --- |
| Torg och bana | clubhouse, cabin, shed, pennant, oak, birch, spruce, reeds, target |
| Torg, konto, kläder och väska | player, flyer, satchel, bag, tour-bag |
| Klubbhus, butik och resultat | bulletin, shop-door, plant, trophy, counter, crate, disc-rack, gold-hat |

Kör från projektroten med Sculta 0.4.7 i PATH.

```sh
npm run models:bake
npm run typecheck
npm test
```

För att enbart baka om befintliga GLB-filer räcker `npm run models:bake -- --glb-only`. Vanliga byggen läser den incheckningsbara [spritefilen](../../src/game/phaser/modelSprites.json) direkt. Sculta behövs bara när modellkällorna ändras.

- Arbeta i millimeter med Z uppåt och framsidan mot −Y. Använd separata namngivna material för alla delar som byter färg. Profilen styr till exempel `hat`, `hair`, `shirt`, `pants` och `shoes`.
- Skriptet kör strikt scene-export, projicerar trianglar ortografiskt, djupsorterar per pixel och använder fyra ljusnivåer. En pixel reserveras runt silhuetten. GLB-läsaren är avsedd för Scultas flata scener med enhetliga material.
- [Ritaren](../../src/game/phaser/models.ts) använder heltalskoordinater. Punkt betyder transparent och A är kontur. [Rumsbakgrunderna](../../src/game/phaser/interiorArt.ts) bakas en gång per spelinstans. Gånganimation och flygande disc behåller sina handritade småbildsrutor.
