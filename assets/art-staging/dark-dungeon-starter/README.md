# The Underkeep: dark dungeon starter

Original placeholder pixel art for Jim McCladder. Cold charcoal-slate stone, sparse teal moisture, bronze fixtures, warm flames. These files are staged art, not registered runtime assets. No new map, mechanics, or lighting pass is included.

| Files | Native size and fit |
| --- | --- |
| `underkeep-floor-{a,b,c}.png` | 16 × 16 terrain tiles; mix the three variants without scaling or padding. |
| `underkeep-wall-{repeat,left-end,right-end}.png` | 16 × 32 stone props; bottom-center (8,32), one-tile footprint, decorative ends for openings or runs. |
| `underkeep-arch.png` | 32 × 32, bottom-center (16,32). Draw as a doorway overlay, with side geometry as collision only. |
| `underkeep-torch-loop.png` | 96 × 24 horizontal strip, six 16 × 24 frames; bottom-center (8,24), y-sorted wall fixture, 10 fps loop. |
| `underkeep-torch-{lit,unlit}.png` | 16 × 24 hard-alpha stills with identical fixture anchors and fixture base. Lit still equals animated frame zero. |
| `underkeep-light-mask.png` | Optional **soft alpha**, neutral white 96 × 80 wash with asymmetric spill; place its (48,24) pixel at the flame core and tint warm amber. Not a terrain or sprite input. |
| `underkeep-preview.png` | 4× scene mockup with existing Jim sprite for scale and separate layered light. Not an in-engine capture. |

All structural and fixture sprites use the engine's native pixel scale and binary alpha. Keep nearest-neighbor filtering. Wall and floor retain their contrast without light. To make walls and halls actually react to the fixtures, apply the optional mask with a separate clipped material or composited lighting layer. The existing unlit floor/prop materials do not react to a Three.js point light automatically. Restrict the wash to nearby visible wall faces and walkable floor, keep adjacent passage walls occluding the wash, and leave enough ambient fill for paths and enemy warnings. Omit wash when the fixture is unlit. No third-party artwork.
