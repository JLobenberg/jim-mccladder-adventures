# Test 7 village: environment-first rebuild

Test 7 only. The new **76 × 32 tile village** is 58% larger than its 48 × 32 predecessor, preserving the old crossroads and every scripted landmark at its existing coordinates. Test 6 and other campaigns build their original, independent registry.

## Playable geography
- The Dry Tap's tankard sign, original pub door, office notice, Eastern Lane, washing line, pie stall and Crooked Workshop are still where players and quest markers expect them.
- The main east road leads through a new freight district to the Common Fields. A northern cart lane loops around the carrier's store and a southern garden lane returns to the main road.
- The more distant fields exit is remapped with its return spawn. Existing north/south locks and bridge remain untouched. All current mandatory story flags remain authoritative.
- Carrier's Store and Gardener's Cottage are optional interiors with safe returns and modest collectible finds. Familiar native pixel art, not a new rendering style.

## Environmental clues
- Wagon tracks, stacked casks marked EMPTY, returned parcels, a forwarding address left blank and a crossed-out RETURN TO SENDER hint at the distinction between freight and passengers. Nothing identifies the cult prematurely.
- A small travel case, a place setting with a saucer of stout and a deserted pie stall imply the ordinary people affected by the disruptions without adding speeches.
- The existing pub collection shelf gets actual correspondence including a tiny top-right stamp. Fintan's coat is visible on the Common Fields fence beside the existing nest.
- Inspections are optional and brief HUD captions, without spoken Jim reactions or journal clutter. They do not set story progress flags or consume items. All scripted discovery and dialogue remain unchanged.

## Verification
`node --test test/leanVillage.test.js` covers baseline isolation, exact preservation of quest anchors, map dimensions, actual half-tile navigation and facing/reach logic, portal locks and round-trip arrivals, optional interiors, non-mutating inspection messages, sprite references, and accessibility of the existing nest with its coat. The main integration team is responsible for end-to-end Test 7 campaign verification and browser appearance.
