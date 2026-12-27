// Odds and ends. Jim looks at a thing and has a thought about it. Nothing stops,
// nothing is tracked, and nothing here is ever needed to finish the game.
//   thought: ["first look", "second look", ...]   the last one repeats
//   later:   [{ when, lines }]                    the last match replaces `thought`
//   gift:    { flag, coins }                      once, with the first line
export const lingers = text => Math.min(4600, 1500 + text.length * 48);

export function linesFor(device, story) {
  return [...(device.later ?? [])].reverse().find(l => story.matches(l.when))?.lines ?? device.thought;
}

// `seen` is a plain Map kept for as long as the room is on screen.
export function think(story, target, seen) {
  const { device } = target, lines = linesFor(device, story);
  if (device.gift) {
    const { flag, coins } = device.gift;
    if (!story.get(flag)) {
      story.apply({ [flag]: true, schnitzel_coin: { add: coins } });
      return { text: lines[0], coins };
    }
    const after = lines.slice(1), n = seen.get(target.id) ?? 0;
    seen.set(target.id, n + 1);
    return { text: after[Math.min(n, after.length - 1)], coins: 0 };
  }
  const last = seen.get(target.id), n = last?.lines === lines ? last.n + 1 : 0;
  seen.set(target.id, { lines, n });
  return { text: lines[Math.min(n, lines.length - 1)], coins: 0 };
}
