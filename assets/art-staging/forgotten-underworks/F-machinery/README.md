# Forgotten Underworks — F / Modular freight machinery
38 native PNGs; includes short loops for waterwheel, steam, single gear wheel and exposed interlocking gears. This is original pixel art at 16px base grid. No third-party art. Reference: JLobenberg/jack-mcdurgan-adventures 34a843f06ae25a39af826c49e7b2be0cb4ec4b5b. Reuse actual brewery-lever, wheel, crank, bolt and their released states, existing trap rails/pressure plates and torches; this pack avoids replacing those controls, adds large freight equipment and visual states. Contact sheet includes labeled loop strips.
## Placement
Chain straight pieces repeat every 16px; corners match cardinal orientation. Wall/overhead chain and pipe segments are decorative, with no automatic blocker. Counterweight channel is a fixed track; move suspended-counterweight at its stable bottom-center anchor on the channel and only set solid collision if gameplay requires. Gearbox housing has inactive/active/damaged/obstructed state art sharing footprint. Gauge needle mechanically readable independent of color; pressure outlet closed/released. Steam is separate hard-alpha VFX; do not use smoke as physical geometry. Gear/gearbox animations are optional independent visuals; gear spin does not control collision or progression.
A rail tile is 16×16; repeat along path or author parallel runs. Cart 48×32, stable foot anchor/short solid footprint. Loaded/empty silhouettes distinct, no automatic movable-object behavior. Service bridge 64×32 same top-left anchor; extended shows traverse deck, retracted is only 16px of visible deck; author actual walkability and access trigger separately. Existing gate/puzzle mechanics should remain authoritative.
Animation playback rows, left-right:
- gear-wheel-loop: 4 × 32×32, 120 ms/frame, pivot anchor per frame (16,16).
- interlocking-gears-loop: 4 × 64×48, 130 ms/frame, anchor (32,24).
- waterwheel-loop: 4 × 64×64, 140 ms/frame, foot anchor (32,64).
- steam-fx: 4 × 24×32, 110 ms/frame, anchor (12,32).
All loop; freeze on source idle state when not operating; animation frames are individual game-pixel clusters with binary alpha.
Preview: counterweight puzzle hall 640×400 overview with Jim and enemies plus a native 384×216 crop and 2× nearest version. Illustrative only, no actual puzzle solution or room placement coded.
