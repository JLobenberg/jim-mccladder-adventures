// The seventh cart: a pony who does the town's night round with nobody driving.
// Jim follows her. Too close and she stops to look at him; too far and she's gone,
// and comes round again. Nothing here can hurt anybody.
export const ROUTE = [[56, 73], [56, 55.2], [37.5, 55.2], [37.5, 42.6], [34.2, 42.6], [34.2, 33], [34.2, 30.5], [48.5, 30.5], [48.5, 7]];
export const CART = { speed: 3.1, near: 2.6, far: 13, start: 9, patience: 180, stop: 210, stare: 300 };
// Where an arm comes out of a door. `at` is the waypoint she waits on.
const STOPS = {
  3: "A door opens a crack. An arm puts five wicks on the cart, pats the pony, and goes back in.",
  5: "The mill hatch lifts. A sack of oats comes out, on its own, as if the building did it."
};
const say = (state, message, extra) => state.events.push({ type: "mechanism", message, ms: 4400, ...extra });

export function installNightCart(state) {
  if (!state.room.nightCart) return;
  const [x, y] = ROUTE[0];
  state.nightCart = { x, y, dir: "north", flip: false, moving: false, at: 0, wait: 0, lost: 0, gone: false, away: false };
}

export function tickNightCart(state) {
  const c = state.nightCart;
  if (!c || c.gone) return;
  const gap = Math.hypot(state.player.x - c.x, state.player.y - c.y);
  c.moving = false;
  if (!c.away) {
    if (gap > CART.start) return;
    c.away = true;
    say(state, "Two bells. A cart moves off, very quietly. There’s nobody on it.", { sound: "bell" });
    c.wait = 70;
  }
  c.lost = gap > CART.far ? c.lost + 1 : 0;
  if (c.lost > CART.patience) {
    say(state, "Lost her. She’ll be round again: the quay, two bells, always.");
    installNightCart(state);
    return;
  }
  if (gap < CART.near) {
    if (!c.shy) say(state, "The pony stops and looks at Jim until he pretends to be a wall.");
    c.shy = (c.shy || 0) + 1;
  } else if (gap > CART.near + .8) c.shy = 0;
  if (c.shy && c.shy < CART.stare) { c.shy += 1; return; } // then she decides he is one
  if (c.wait > 0) { c.wait -= 1; return; }
  const next = ROUTE[c.at + 1];
  if (!next) {
    c.gone = true;
    say(state, "At the end of the lane the gate that was never a gate swings open for her.");
    c.leave = state.room.nightCart.to;
    return;
  }
  const dx = next[0] - c.x, dy = next[1] - c.y, d = Math.hypot(dx, dy), step = CART.speed / 60;
  c.moving = true;
  c.dir = Math.abs(dx) > Math.abs(dy) * .8 ? "west" : "north";
  c.flip = dx > 0;
  if (d > step) { c.x += dx / d * step; c.y += dy / d * step; return; }
  [c.x, c.y] = next;
  c.at += 1;
  if (STOPS[c.at]) { c.wait = CART.stop; say(state, STOPS[c.at]); }
}
