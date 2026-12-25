// Protect only the transition from reading to making a decision or interacting
// with the world. Linear dialogue never waits on a clock. Each ignored tap
// extends the burst so mashing cannot eventually accept the first option.
const BURST_MS = 200;
export function createDialogueInput(now = () => performance.now()) {
  let choiceVisible = false, navigated = false, lastConfirm = -Infinity;
  let closedAt = -Infinity, closedWithSpace = false;
  return {
    rendered(choices) {
      choiceVisible = !!choices;
      if (!choiceVisible) navigated = false;
    },
    move() {
      if (choiceVisible) navigated = true;
    },
    confirm(choosing, explicit) {
      const time = now();
      const rapid = time - lastConfirm < BURST_MS;
      lastConfirm = time;
      if (choosing && (!choiceVisible || (!explicit && !navigated && rapid))) return false;
      // Another menu, including an instant repeat, must be drawn first.
      choiceVisible = navigated = false;
      return true;
    },
    closed(space = false) {
      closedWithSpace = space;
      closedAt = now();
      choiceVisible = navigated = false;
    },
    allowWorldPress(space = false) {
      if (space && !closedWithSpace) return true;
      const time = now();
      if (time - closedAt >= BURST_MS) return true;
      closedAt = time;
      return false;
    }
  };
}
