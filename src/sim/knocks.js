// Knocking. In Claude's Rewritten Campaign every cask answers a knock:
//   ring    empty. It rings, and it rolls.
//   tied    empty, but lashed down until zone.freed is set.
//   dull    full. A thud, and it stays put.
//   hare    full, with something loose in it. A second knock opens it.
//   cough   somebody's in there. Once zone.freed is set it's just an empty.
// A zone lists one tone per barrel in `tones`. `hear` names a story flag to set
// when each is first knocked, `prizes` a flag for each hare cask.
import { addFx } from "./fx.js";

const LEARNT = 2; // how often a plain ring or thud gets a caption before the sound is enough

export function toneOf(story, c) {
  const tone = c.zone.tones?.[c.i];
  return (tone === "cough" || tone === "tied") && story.get(c.zone.freed) ? "ring" : tone;
}
export const prizeTaken = (story, c) => {
  const flag = c.zone.prizes?.[c.i];
  return !!flag && !!story.get(flag);
};

const captions = {
  ring: "CLANG. Empty.",
  tied: "CLANG. Empty. It’s lashed down.",
  dull: "Thud. That one’s full.",
  hare: "Thud. …Something’s loose in there. Knock again.",
  cough: "…Ahem."
};

export function knockCask(state, story, c) {
  const tone = toneOf(story, c), heard = c.zone.hear?.[c.i], prize = c.zone.prizes?.[c.i];
  const say = message => state.events.push({ type: "mechanism", message, quiet: true });
  state.events.push({ type: "knock", tone, x: c.x, y: c.y });
  addFx(state, "impact", c.x, c.y);
  if (tone === "hare" && c.knocked) {
    story.apply({ [prize]: true, rw_hares: { add: 1 }, schnitzel_coin: { add: 5 } });
    const n = Number(story.get("rw_hares"));
    say("One of Granny’s, with 5 coins under the lid. Lead hares " + n + "/5.");
    return { open: true };
  }
  c.knocked = true;
  if (heard && !story.get(heard)) story.apply({ [heard]: true });
  const count = "rw_heard_" + tone, n = Number(story.get(count)) || 0;
  if (tone === "hare" || tone === "cough" || n < LEARNT) say(captions[tone]);
  if (n < LEARNT) story.apply({ [count]: n + 1 });
  return { rolls: tone === "ring" };
}
