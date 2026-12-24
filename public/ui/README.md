# PixDisc UI pixels

Crisp FireRed/GBA-adjacent chrome. Integer pixels, no blur.

| File | Use |
| --- | --- |
| window-9slice.png | 16×16, 3 px ink/navy/sky border, cream fill |
| cursor.png | 8×8 rust menu triangle |
| disc-*.png | 8×8 bag chips |

Runtime HUD is drawn with the same palette in `src/game/phaser/pixelUi.ts` (integer `fillRect`).
Regenerate: `node scripts/export-ui-pixels.mjs`

Sculta (https://github.com/wrong-nebula/sculta) is the 3D tool used for the models in `assets/sculta/`. These PNG sheets are 2D HUD chrome exported by `scripts/export-ui-pixels.mjs`, matching `pixelUi.ts`.
