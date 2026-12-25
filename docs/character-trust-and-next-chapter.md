# Test 6: character trust and the next lost-road chapter

**Status:** writing and quest-design draft, not implemented. Continue from the active Test 6 Standing Order finale, not the separate Roads Remember pilot. No Charlie manuscript material. Preserve the existing voices, story clues, quests and scenes; keep the current John’s Tragedy standalone prototype. The later guild name is provisionally **Guild of the Soaring Winds**. See [John’s Tragedy](johns-tragedy.md) for the saved confession and guild restoration arc.

## Why the friendship needs grounding

Jim wants to go home, Melvin wants to be useful and remembered, and Farty seems to be a jovial brewer who quietly keeps other people going. Show those things through shared work and small practical acts, not an exposition or another long cutscene. We want the three to choose each other even when it costs them something.

### Existing chapter hooks and optional future additions

These are candidate lines/actions, not a rewrite. Do not change current dialogue until the separate introduction pilots are reviewed.

1. **Farty's cottage — `src/data/test5/lines.js`, pies/friends.** Existing: Farty feeds his guests and allows Jim to work with his family's recipe despite the financial strain. Jim sees the postponed roof repairs. Add a small reciprocal gesture, optional after the brew proposal:
   - Jim: “I'll help ye get the roof sorted, too, if we can.”
   - Farty: “Oh, splendid. You can start by not standing under it.”
2. **Rotten Woods — `src/data/goneToIreland/lines.js`, trudi.** Existing: a trapped woman and the shoebox of evidence establish the human cost of this freight. Farty braces the cask or helps Trudi out first; Jim puts his questions aside until she's safe. “Hold the shoes, my boy. I've got her.” Melvin: “A most impractical form of transport, madam.” Preserve the escort and investigation.
3. **Melvin's oak — `src/data/goneToIreland/scenes.js`, gi_oak / gi_minute / gi_wait / gi_letter.** Existing: Jim can offer space while the others wait. Farty quietly passes him a cloth to wrap the letters. Melvin: “Thank you. They're rather old. I should know.” Respect the existing choices and his privacy.
4. **Blackmalt's offer — `src/data/test5/lines.js`, offer.** Existing: Jim refuses a tempting chance at his pub rather than betray the group, and Farty supports the trio. Preserve it. Optional one brief apology after the choice: “I nearly took his offer. Sorry, lads.” Farty: “You didn't, my boy.”
5. **Supper — `src/data/test5/lines.js`, supper.** Existing: they set a place for Melvin, although he cannot eat. Jim's brew fails. The moment could close with Jim: “I'll find me way home yet. Till then, there's plenty to do here.” Melvin: “I've left your place set.” Do not reduce Jim's desire to get home.
6. **Trade Town finale — `src/data/world/npcNetwork/talk.js` or `npcNetwork/talk.js`, nn_so_done / nn_epilogue.** Existing: Standing Order choice (stop orders, send aid, follow cart) and sealed goods arch / three faint knocks. Farty offers to bring provisions for the next trip, Melvin wants names and records, Jim insists they pursue the source. Preserve the player's choice; the arch cannot simply open without earned evidence.

## Next playable chapter: the levy road (working concept)

The next day a carter reports an unusual additional freight levy beyond the north road. Whichever Standing Order branch the player chose, a clue about the detained carter and freight labels points toward the same next location. A small commercial hamlet is being squeezed dry: merchants cannot replace food supplies, unapproved wagons are held, shops have empty shelves. This is a local consequence of the broader lost-road conspiracy; the next dispatch supplies a concrete connection to Jim's investigation without establishing that every passage goes to Ireland.

- Follow a real physical delivery docket and assess the hamlet, speak to two relevant residents, find the detained trader.
- A collector station has a wind barricade and one or two approachable encounters. Free the carter, remove the obstruction, secure the levy record rather than destroy it, recover and return detained goods.
- The area visibly changes: removed barricade, stocks restored, commerce resumes, residents thank the group through a few short lines, optional return route remains open.
- Farty recognizes the attackers' gestures and equipment: “Aye… now they show themselves.” Jim: “Know him, do ye?” Farty: “I know the sort.” No explicit former affiliation, grandmaster title or real name yet.
- The merchant ledger has an extortion payment already made and a **scheduled return collection**. This demonstrates why the local victory won't last. If a second town fits the pacing later, its docket matches the collection date or authorization; otherwise a single strong town can demonstrate the systemic problem.
- The corrupt wind guild is an instrument of the cult until liberated, not just a random enemy faction. The cult's agenda and the relationship to the hooded stranger remain unconfirmed to the player.

## Confession and shared decision

Preferred: after the party liberates one or two towns, though timing remains open. John fears he is no longer strong enough and would settle for freeing the towns. In the eventual integrated script (not the current voiced demo), he does not volunteer to retake the guild before Jim and Melvin persuade him.

- Jim: “What happens when the next collectors come, John? We cleared the road, not the men sending them.”
- Melvin: “I could find us somebody inside. One who still remembers what the place was for.”
- John: “Then… we take the guild back. Not for the title. For the people.”

Their next quest is reclamation, purification of corruption and restoring its sacred duty to defend the valley, not revenge. The earned illustrated confession can bracket these lines and retain the closing comic release.

## Continuity gates before implementation

- Current first introduction has early names (“John McGuffin”, “John McBanjaxed”), and NPC cast data includes trade name and guild details, Róisín tie, “one McGuffin” recipe, and trade arrival guild business. Flag for a later focused continuity pass, not silent edits today. One discreet woman-recognition name hint shortly before confession is a possible exception, undecided.
- Current John’s Tragedy live and revised script differ. Use the saved future draft when story is locked; avoid re-recording until exact dialogue and lore are approved. No reuse of illustrations across narrative scenes.
- Design one hamlet first, verify travel and state persistence, then consider a second. Avoid new maps or long exposition for their own sake. Keep Test 5, Test 6 saves, and prior chapters intact.
