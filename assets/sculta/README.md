# Sculta-källor för PixDisc

3D-modeller i [Sculta-Pipe](https://github.com/wrong-nebula/sculta). Primärt verktyg på mini är native `sculta` 0.4.7, inte Aseprite och inte Blender.

Studio-PNG är referens (SSAO, vy-etikett). In-game HUD är `paintPixelPanel` / `pixelUi` — krispa pixlar, FireRed-pergament (cream fill, ink/navy/sky-ram), ingen uppskalad 3D-render.

## Verktyg

```
/Users/anton/.local/bin/sculta
/Users/anton/.local/bin/sculta-mcp
```

Källklon: `/Users/anton/Git/sculta`. Sätt `PATH` med `~/.local/bin` om `sculta` saknas i skalet.

## Bygg om renders

```sh
sculta eval --strict --unit mm --out disc.glb --render disc-top.png --view top --size 64 disc.sculta
sculta eval --strict --scene --unit mm --out ui-panel.glb --render ui-panel-front.png --view front --size 320 ui-panel.sculta
sculta eval --strict --unit mm --out ui-button.glb --render ui-button-front.png --view front --size 128 ui-button.sculta
```

## Filer

| Fil | Användning |
| --- | --- |
| `disc.sculta` | Fairway ~21 cm. Toppvy till `paintDisc`. |
| `ui-panel.sculta` | Dialogplatta. Silhuett till `paintPixelPanel`. |
| `ui-button.sculta` | Knappplatta. Silhuett till `paintPixelButton`. |

Nästa: korg (`pipe` + kedjor), low-poly spelare som top-down sprite-studie. Inte HUD-chrome via sculta-PNG.
