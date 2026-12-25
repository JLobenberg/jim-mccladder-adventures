# Test Campaign 4 — A1 checks

Open **Development → Test Campaigns → Test Campaign 4** on this branch.
The local route `?campaign=test4&skiptitle=1` resumes this campaign. For a
fresh run, use New Game and confirm the reset. Test 4 has its own save
(`jim-mccladder.save.v1.test4`) and tab checkpoint (`jim.play.test4.0`).
It never imports a Test 3 save. Tasting Vault Practice remains a Test 3 launch.

The route follows [The Last Round](TEST_CAMPAIGN_3.md). The overlay in
`src/data/test4.js` uses the private room registry built by the shipped
campaign. It keeps the same quests, scenes, combat, doors, inventory and
checkpoint rules. Shared names such as `tc3_bitter_accepted` identify story
state within one run and do not select its storage key.

## Playtest route

1. Start at the pub. Finish the descent, use **M → Save Game**, move,
   and refresh. The current tab should restore the new position. Continue
   from the title should use the durable save.
2. Gather wild hops and spring water in either order. Check the journal
   and backpack. Crafting a foam refill spends one backpack Hops and one
   Water. The two protected recipe entries should stay available.
3. Check the world map before taking the eastern road from the Woods.
   Cross into the Receiving Halls and check again. Expect one Underworks
   marker connected to the Woods. Revisit the Woods and reload. The marker
   should remain, with no interior rooms on the world map.
4. Seat the eastern cask first or pull the Hook first. Once the plate
   latches, check the journal after a reload. It should point to the Wheel
   and mention the Hook only if still needed. Turning both opens the
   original route to the northeast stairs.
5. With the Warden’s Seal, return from Floor III by stairs. On Floor II
   check that both journal and compass point south to the stairs up to
   Floor I. In a second run take the hoist directly. Both routes should lead
   to the pedestal, delivery, brewing, offering and supper.
6. Continue after supper. Check the optional table, leave the Dry Tap,
   reload, then confirm a Test 4 reset in a disposable profile. Compare
   the other campaigns’ save bytes and last-campaign preference.

Run `node --test test/lastRound.test.js test/title.test.js` for route,
save, map, supply and menu regressions. The route tests use simulated enemy
defeats and direct interaction positions. They do not measure combat balance.
