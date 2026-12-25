// Test 4 only. The original verdict, payment and quest flags remain shared.
import { tastingChoices, tastingVerdict } from "./bitterRivals.js";
import { freightAccess } from "./lastRound.js";

const mike = text => ({speaker:"Mike McGurk", text});
const mark = text => ({speaker:"Mark McFlurp", text});
const jack = text => ({speaker:"Jim", text});

const waiting = [
  mike("If that brew of yours takes you into the Underworks, look for the Survey Office."),
  mark("Our master’s locker is through its south wall. No hurry."),
  mike("There is, actually. He’s peeling another one.")
];
const directions = [
  mike("Take the eastern freight road in the Rotten Woods. Survey’s northeast of the Receiving Halls entrance."),
  mark("Follow the tasting sign along its south wall. Mind the steward.")
];
const callbacks = [
  [mike("Four ingredients. Just as nature intended."), mark("Five if you count the garnish."), jack("That’s a whole bloody potato.")],
  [mark("Mike’s agreed to another experimental batch!"), mike("I agreed to supervise it."), mark("He’s brought his own potato.")],
  [mike("We’ve settled on half a potato."), jack("What happens to the other half?"), mark("We have lunch together.")]
];

export function talkPrompt(npc, story) {
  if (npc.dialogue === "tc3_bitter_table" && !story.get("tc3_bitter_paid") &&
      (!story.get("tc3_bitter_accepted") || story.get("tc3_bitter_book"))) return "Settle a brewing dispute";
}

// Match the actual road at conversation time, including repeat visits after
// an early acceptance. The menu sits on the last line of each invitation.
function offers(when, lines) {
  const menu = {choices:tastingChoices(lines)};
  return [
    {when:{...when, tc3_bitter_accepted:true}, lines},
    {when:{...when, tc3_bitter_met:true}, lines:[mike("Have you reconsidered?"), mark("The potato has."), menu]},
    {when, lines:[
      mike("Water, malt, hops and yeast. Four ingredients. Four."),
      mark("You’re forgetting the potato."),
      mike("I’m making every conceivable effort to forget the potato."),
      jack("Right. A pint of each. I’ll conduct an investigation."),
      mike("Our late master wrote every recipe in his tasting notebook. He’ll settle this."),
      mark("It’s in his old locker in the Underworks. Fancy fetching it?"), menu
    ], set:{tc3_bitter_met:true}}
  ];
}

export function brewerTable() {
  return {variants:[
    ...callbacks.map((lines,i) => ({when:{tc3_bitter_verdict:i+1}, lines})),
    tastingVerdict(),
    ...offers(freightAccess, directions),
    ...offers({}, waiting)
  ]};
}

export function tasteLead(story, roomId) {
  if (!story.get("tc3_bitter_accepted") || story.get("tc3_bitter_book") || story.get("tc3_bitter_paid")) return;
  if (!story.matches(freightAccess))
    return "Mike and Mark’s tasting notebook is beyond the Survey Office in the Underworks. Look for it when the freight road opens.";
  // Keep the local puzzle, duel and locker hints once Jim reaches the annex.
  if (roomId === "uw_1" && (story.get("tc3_bitter_seen_gauge") || story.get("tc3_bitter_calibrated") || story.get("tc3_bitter_fight"))) return;
  return "Underworks, Floor I. Head northeast from the Receiving Halls entrance to the Survey Office. Check its south wall.";
}
