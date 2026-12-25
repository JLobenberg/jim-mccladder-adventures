import { tuneSmashAttack } from "./smashCombat.js";
import { meleeFacingHint } from "./tankardSteering.js";
import { cardinal, octant } from "./movement.js";
import { ATTACKS, DODGE, tryStartAttack } from "./attacks.js";
import { swingMods, mugDef, blastTuning } from "./loadout.js";

// One follow-up, valid for the next 100 ms of simulation time. A newer press
// replaces it. This never shortens an attack, cooldown, dodge or stagger.
export const BUFFER_TICKS = 6;
const buttons = ["dodge", "attack", "ranged", "splash"];
const kinds = { attack: "tankard", ranged: "spill", splash: "splash", dodge: "dodge" };

function readPress(p, intent) {
  // Browser input supplies physical edges. Direct simulation callers can supply held buttons.
  if (intent.press !== undefined) return intent.press;
  const action = buttons.find(key => intent[key] && !p[key + "Held"]);
  for (const key of buttons) p[key + "Held"] = !!intent[key];
  return action ? { action, moveX: intent.moveX, moveY: intent.moveY } : null;
}

export function stepActions(state, intent) {
  const p = state.player;
  const press = readPress(p, intent);
  if (press) {
    const aimed = press.moveX || press.moveY ? press : intent;
    const x = Math.sign(aimed.moveX || 0), y = Math.sign(aimed.moveY || 0);
    const len = Math.hypot(x, y);
    const shot = press.action === "ranged" && press.shotDirection;
    const aimedDecanter = shot && state.room.decanterAim &&
      p.loadout.mug === "hopglass_decanter";
    const hint = press.action === "attack" && state.room.eightWayTankard
      ? meleeFacingHint(p,{x,y},state.tick) : null;
    p.queuedAction = {
      kind: kinds[press.action], expires: state.tick + BUFFER_TICKS,
      immediate: !!aimedDecanter,
      facing: shot ? shot :
        press.action === "dodge" && len ? { x: x / len, y: y / len } :
        press.action === "attack" && state.room.eightWayTankard ? octant(hint?.x ?? (len ? x : p.facing.x),hint?.y ?? (len ? y : p.facing.y)) :
        cardinal(len ? x : p.facing.x, len ? y : p.facing.y, p.aim || p.facing)
    };
  }
  const next = p.queuedAction;
  if (!next) return;
  const { kind, facing } = next;
  if (state.tick > next.expires || (intent.block && kind !== "dodge")) {
    p.queuedAction = null;
    return;
  }
  if (p.attack || p.dodge || p.knockTicks > 0 || p.cooldowns[kind] > 0) return;
  p.queuedAction = null;
  if (kind === "dodge") {
    p.facing = facing;
    p.dodge = { t: 0, dx: facing.x, dy: facing.y };
    p.blocking = false;
    p.guardT = 0;
    if (state.lessonTarget) p.dodgeOrigin={x:p.x,y:p.y,tick:state.tick};
    p.dodgeI = DODGE.iframes;
    p.cooldowns.dodge = DODGE.cooldown;
    state.events.push({ type: "dodge" });
    return;
  }
  // Charge practice foam on contact only. A miss or a dry save can't strand Jim.
  const practicing = kind === "splash" && (state.practiceFoam || state.enemies.some(e => e.drill && e.hp > 0));
  if (!practicing && kind === "splash" && p.loadout.fill < ATTACKS.splash.cost) {
    state.events.push({ type: "dry", what: "splash" });
    return;
  }
  // Resolve the direction before latching the attack. No movement during windup.
  p.aim = { ...facing };
  p.facing = next.immediate ? {...facing} : facing;
  const vessel = mugDef(p.loadout.mug);
  const power = kind === "spill" ? vessel.blastPower ?? vessel.damage : vessel.damage;
  const mods = kind === "tankard" ? swingMods(p.loadout) :
    { damage: power * (state.room.damageScale?.[kind] ?? ATTACKS[kind].damageMul) };
  if (state.progression && kind==="tankard") mods.damage+=state.progression.current.attack;
  if (!tryStartAttack(p, kind, mods)) return;
  if (kind === "spill") {
    Object.assign(p.attack,blastTuning(state.room,vessel));
    if (next.immediate) {
      p.attack.t = ATTACKS.spill.windup;
      p.attack.freeAfterRelease = true;
    }
  }
  if (kind === "splash") {
    p.attack.radius *= state.room.foamSplashRadiusScale ?? 1;
    if (!practicing) p.loadout.fill -= ATTACKS.splash.cost;
  }
  if(p.fighter)tuneSmashAttack(p,state.tick);
  const details = kind === "tankard" ? { drink: p.attack.drink } :
    kind === "spill" ? { ranged: true } : { splash: true };
  state.events.push({ type: "swing", ...details });
}
