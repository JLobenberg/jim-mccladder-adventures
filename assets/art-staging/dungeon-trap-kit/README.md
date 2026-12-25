# Dungeon trap starter art

Original hand-drawn placeholder pixel art for Jim McCladder. Native 1×, straight RGBA, binary alpha, no baked cast shadows and no external art. The enlarged preview uses the game's existing damp flagstone for context only. Art only: no runtime registration, collision, puzzle logic, or rooms.

| Family / filenames | Native size | Anchor and use |
| --- | --- | --- |
| `trap-rail.png` | 32 × 16 | One 2-tile-wide ground decal; place at its tile-cell top-left. End-to-end modules align and the underlay does not collide. |
| `trap-carriage-{idle,armed-a,armed-b,reset}.png` | 24 × 24 each | Bottom-center (12, 24); keep that point fixed when swapping frames; move the actor separately on the rail. Parked is retracted, armed alternates A/B, reset is partially retracted. |
| `trap-shutoff-{on,off}.png` | 24 × 24 each | Bottom-center (12, 24); angled lever means hazard powered, lowered lever means hazard off. Sprite angle and indicator differ. |
| `barred-gate-{closed,open}.png` | 32 × 32 each | Bottom-center (16, 32); same stone frame, vertical bars lifted to the lintel when open. Keep collision explicitly tied to gate state. |
| `pressure-plate-{raised,pressed}.png` | 16 × 16 each | One tile; bottom-center (8, 16) when positioned as a decal with the engine's standard anchor. Walkable either way. Height and rune contrast differ. |

Import with nearest-neighbor filtering. Do not stretch the individual 1× files. Preview is not a runtime asset. Suggested first use: one room introduces a single harmless-to-observe cycle; then a switch stops the cart, and a separate plate opens the barred route. Color is a secondary cue, not a requirement for distinguishing states.
