# Keg Lobber art handoff

Use a warm dark outline (#170E15, #30201C, #483029), plum cap and sleeves (#332031, #49263E, #623653, #80516D, #A46C88), deep teal apron (#13272D, #203B43, #2D5458, #447076, #66908C), ruddy skin (#744333, #A36448, #D28C62, #E9AE7D, #F5D1A3), copper-red beard (#58200F, #833015, #AD3E19, #D95726, #E87E46), warm oak (#54321B, #754722, #95612E, #B17A40, #CE9958, #E2B778), cool iron hoops (#35383B, #53595D, #7E8585, #A5ABAA, #D6D8CE), and amber beer/cream foam (#9E5A16, #CE871B, #E6AA30, #FFD45A, #FFE899, #FFF5D6). Highlights face upward; all opaque pixels are solid and backgrounds are transparent.

## Sheet layout

- `keg-lobber.png`: 5×4, 24×32 cells, south/north/west/east. Column 0 idle; 1–4 subtle stationary sway.
- `keg-lobber-throw.png`: 6×4, 24×32 cells, same directions. 0–1 windup, 2–3 release, 4–5 recovery. Frame 2 shows airborne keg; frame 3 has no keg. Timing is assigned by game code (24/2/100 ticks respectively).
- `keg-projectile.png`: 4×1, 16×16, quarter-turns clockwise.
- `keg-landing.png`: 5×1, 32×32, burst with ground baseline at y=26; no warning ring.
- `keg-lobber-hurt.png`: 4×1, 24×32, south/north/west/east.
- `keg-lobber-defeated.png`: single 24×32 pose, separate so hurt strip remains 96×32.
- `previews/`: 8× nearest-neighbour versions for review (not runtime sprites).

No existing assets or game logic changed.
