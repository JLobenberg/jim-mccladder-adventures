# Lost Roads staging checkpoint

[Silent 16-second render](Lost-Roads-Gate-Review.mp4) from 15a8f92 uses staged positions. A narrow dark margin appears during the pullback.

Planned only — keep normal gameplay and weapon controls south of the gate while increasingly large waves arrive. At low health for either Jim or Melvin, prevent lethal damage and lock control exactly as Farty arrives and the camera pulls out. Use a local injury meter for Melvin if needed. Avoid timer or first-hit triggers. The current prototype trigger is provisional.

## Gate standard
Jeremy approved this 24-enemy render’s Lost Roads gate as the future standard. Keep the front-facing ancient masonry from John’s Tragedy, a readable opening, physical closure and a visible magical ward. This direction does not change existing game gates.

## Density comparison only

[48-enemy pass](Lost-Roads-48.mp4) keeps the original framing, shield, gate geometry, timing and ward. The doors themselves must be heavy stone slabs, including in future versions. The approved 24-enemy video above remains untouched.

This offline comparison stages eight staggered ranks. The crowd compresses into six lanes on the far bridge. Fallen sprites scale down by up to 22% in the distance for readability. The render does not measure live combat performance.

To reproduce with Chromium and Playwright, serve this branch on localhost port 50639, create review/frames48 and run `node review/render48.cjs`. Encode its numbered PNG frames at 30 fps.

## Bridge surge comparison

[Converging winds](Lost-Roads-Converging-Winds.mp4) uses 78 staged attackers. Thirteen staggered ranks flow along the bridge, then spread out across the Valley. The frontal gust clears the center. Paired curling gusts sweep in from the sides to drive the remaining wings through the stone gateway. Prone sprites compress by up to 31% at the far end. The distant ranks partially overlap at this density.

Render only. Use the same server as above, create review/framesGust, run node review/renderSurge.cjs and encode those frames at 30 fps. No changes to the playable encounter.

## Lightning pressure comparison

[Lightning cascade](Lost-Roads-Lightning-Cascade.mp4) retains the 78 attackers, stone slabs, wind choreography and outcome. The front ranks fire first. Each volley lights the files toward the rear, with late ranks joining as the camera reveals the bridge. The heroes retreat and recoil before Farty arrives. The shield catches the remaining attacks, then Farty leans into the cast. Added 1.2 seconds before intervention and 0.6 seconds for anticipation. The blast and gate sequence retain full speed.

This silent offline staging uses the same local server. Create review/framesBolt, run node review/renderStorm.cjs and encode 547 frames at 30 fps. No gameplay, damage or save logic is involved.
