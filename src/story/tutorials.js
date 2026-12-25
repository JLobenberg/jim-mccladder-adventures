import { isAwakening } from "../data/world/awakening.js";
import { adventureHints } from "../data/adventureHints.js";
import { smashLessons } from "../data/smashLessons.js";
import { capacity } from "../sim/loadout.js";
import { ATTACKS } from "../sim/attacks.js";
import { tutorials, textFor, categories, drills } from "../data/tutorials.js";
import { addItem, countOf } from "../sim/inventory.js";

// The slot's ordinary story flags survive travel, reloads and legacy saves.
// Positive numbers are the discovery order. Negative values are final.
const key = (id) => "lesson_" + id;
export function createTutorials(story, definitions = tutorials) {
  const status = (t) => story.get(key(t.id));
  let active = null, brief = null;
  const pending = () => definitions.filter((t) => status(t) > 0).sort((a, b) => status(a) - status(b));
  function discover(context, briefOnly = false) {
    for (const t of definitions) {
      if ((briefOnly && !t.seconds) || (brief && t.seconds) || status(t) || !t.trigger(context)) continue;
      if (t.seconds) brief = { lesson:t, remaining:t.seconds };
      const order = Number(story.get("lesson_order")) + 1;
      story.apply({ lesson_order: order, [key(t.id)]: t.reference ? -1 : order });
    }
  }
  return {
    discover,
    update(c) {
      active = null;
      if (c.cancelBrief) brief = null;
      if (c.blocked) return null;
      // Timed field references can teach a live target without pausing combat.
      // Discovery is persisted on display, so reloads never replay the card.
      discover(c, !c.safe);
      if (brief && !c.pack) {
        const {lesson} = brief;
        const step = lesson.summary || lesson.steps[0];
        brief.remaining -= c.elapsed ?? 0;
        if (brief.remaining > 0 && !step.done(c)) {
          active = lesson;
          return {id:lesson.id, field:true, brief:true, title:lesson.title, position:1, total:1, text:textFor(step,c.device)};
        }
        brief = null;
      }
      if (!c.safe) return null;
      for (const t of pending()) {
        if (t.available && !t.available(c)) continue;
        // Passing an optional exercise without doing the move leaves a
        // reviewable skipped page, never a false success or another prompt.
        const index = t.steps.findIndex((s) => !s.done(c));
        if (index < 0 || t.retire?.(c)) {
          story.apply({ [key(t.id)]: index < 0 ? -1 : -2 });
          continue;
        }
        active = t;
        const step = t.steps[index];
        return {
          id: t.id,
          field: t.field,
          title: step.title || t.title,
          item: step.partner && c.picked === step.item ? step.partner : step.item || t.item,
          combining: !!step.partner && [step.item, step.partner].includes(c.picked),
          move: step.move,
          position: index + 1,
          total: t.steps.length,
          target: step.target,
          text: textFor(step, c.device)
        };
      }
      return null;
    },
    // An instantaneous action can remove the item before the next render.
    // Evaluate its completion against the confirmed action at the time of use.
    action(context) {
      for (const t of pending()) {
        if (!t.steps.every((step) => step.done(context))) continue;
        story.apply({ [key(t.id)]: -1 });
        if (active === t) active = null;
        return;
      }
    },
    skip() {
      if (!active) return false;
      story.apply({ [key(active.id)]: -2 });
      if (brief?.lesson === active) brief = null;
      active = null;
      return true;
    },
    pages(device, filter) {
      const order = Object.keys(categories);
      return definitions
        .filter((t) => status(t) && (!filter || filter.includes(t.category)))
        .sort((a, b) => order.indexOf(a.category) - order.indexOf(b.category))
        .map((t) => ({
          id: t.id,
          title: t.title,
          category: t.category,
          item: t.item,
          status: status(t) === -2 ? "Skipped" : status(t) === -1 ? "Completed" : "In progress",
          lines: t.steps.map((s) => (s.title && t.steps.length > 1 ? s.title + " · " : "") + textFor(s, device))
        }));
    }
  };
}

// Only gameplay processes combat events or supplies the first snack.
// The journal only calls pages(), even during an unfinished lesson.
const trainingRooms = {
  dry_arrival: { start:"co_chicken", end:"co_first", enemy:"poultry", bypass:"wild_crossed" }
};
export function createFieldGuide(state, story, { quietAdventure = false } = {}) {
  const training = state.room.training ?? trainingRooms[state.room.id];
  const job = state.room.plan?.job;
  const definitions = quietAdventure ? adventureHints(tutorials, id => story.get(key(id)), state.room.test5, state.room.plan?.prison) : tutorials;
  if (state.room.plan?.wicks) {
    const map=definitions.find(t=>t.id==="wl_map");
    if(map?.summary)map.summary={...map.summary,
      keys:"Tab opens the journal. Use ← and → to find Floor map. Gold marks your position.",
      pad:"Press View, then use the D-pad to find Floor map. Gold marks your position."};
  }
  const lessons = createTutorials(story, job ? [] : definitions);
  let quietSeconds = 0, cooldown = 0;
  if (job) {
    // Every topic is reviewable, even when the entire introduction was skipped.
    lessons.pages = (device, filter) => smashLessons(state.player.fighter,job,device)
      .filter(page => !filter || filter.includes(page.category));
  }
  const p = state.player;
  const ongoing = () => !story.get("lesson_heal") || story.get("lesson_heal") > 0;
  const drill = () => Number(story.get("lesson_round"));
  const partner = () => training && !(training.bypass && story.get(training.bypass)) && story.get(training.start) &&
    !story.get(training.end) && story.get("lesson_sparring") >= 0 &&
    state.enemies.find(e => e.id === training.enemy && e.hp > 0);
  // Retire unfinished air swings from older saves without replaying them.
  for (const name of ["smack", "blast", "foam"]) {
    if (story.get(key(name)) > 0) story.apply({ [key(name)]: -2 });
  }
  function train() {
    const bird = partner();
    if (bird) bird.drill = drills[drill()]?.move;
    return bird;
  }
  train();
  return {
    ...lessons,
    skip() {
      const bird = partner();
      if (!lessons.skip()) return false;
      if (bird && story.get("lesson_sparring") === -2) {
        delete bird.drill;
        bird.hitPlayer = false;
        bird.mode = "idle";
        bird.t = 0;
      }
      return true;
    },
    event(ev) {
      if (ev.type === "swing") lessons.discover({ fought: true });
      if ((state.room.id==="wild_fork" || isAwakening(state.room.id))) {
        if (state.room.test5 && ev.type==="spill") story.apply({t5_fired:true});
        if (ev.type === "dodge") story.apply({wild_dodged:true});
        if (ev.type === "splash") story.apply({wild_splash:true});
      }
      const move = ev.type === "hit" && ev.id === training?.enemy
        ? ev.splash ? "splash" : ev.ranged ? "ranged" : "attack"
        : ev.type === "block" ? "block" : ev.type === "evadePeck" ? "dodge" : null;
      // The final hit can remove the bird before the frame's events are drained.
      if (move && training && story.get("lesson_sparring") > 0 && drills[drill()]?.move === move) {
        const next = drill() + 1;
        story.apply({ lesson_round: next });
        lessons.action({ drill: next });
        train();
      }
      if (!ongoing()) return;
      if (ev.type === "hurt") {
        story.apply({ lesson_wound: !p.defeated, lesson_victory: false });
      }
      if (ev.type === "hit" && ev.kill && !ev.dummy && story.get("lesson_wound")) story.apply({ lesson_victory: true });
    },
    tick(ui) {
      const injured = p.hp > 0 && p.hp < p.maxHp;
      const safe =
        state.waves.next >= state.waves.list.length &&
        !p.defeated &&
        !p.knockTicks &&
        !p.attack &&
        !p.dodge &&
        !state.hazards.some(h=>!state.room.plan?.wild || Math.hypot(h.x-p.x,h.y-p.y)<8) &&
        !state.enemies.some((e) => e.hp > 0 && (e.mode !== "idle" || Math.hypot(e.x - p.x, e.y - p.y) < 8));
      const meadow = state.room.id === "dry_arrival";
      const has = (id) => countOf(p.inventory, id) > 0;
      const available = (id) => has(id) || state.pickups.some((k) => k.kind === id);
      const bird = train();
      if ((state.room.id==="wild_grove" || isAwakening(state.room.id)) && (p.vx || p.vy) && !story.get("wild_moved")) story.apply({wild_moved:true});
      if ((state.room.id==="wild_fork" || isAwakening(state.room.id)) && p.blocking && !story.get("wild_raised")) story.apply({wild_raised:true});
      const context = {
        room: isAwakening(state.room.id) ? "wild_halls" : state.room.id,
        // All equipped vessels allow Beer Blast, including an empty mug.
        blastReady: !p.defeated && !p.blocking && !p.attack && !p.knockTicks && !p.dodge && !(p.cooldowns.spill > 0),
        fired: p.cooldowns.spill > 0,
        defeated: p.defeated,
        flags: state.room.plan?.wild || state.room.dungeon?.style === "wild" ? story.snapshot() : null,
        meadow,
        mechanisms: state.room.id === "dry_root",
        readPlan: story.get("root_plan") || story.get("root_air"),
        training: !!bird,
        drill: drill(),
        brewLesson: meadow && story.get("co_affliction") &&
          (story.get("lesson_sparring") === -1 || story.get("lesson_foam") === -1 || p.loadout.fill < ATTACKS.splash.cost),
        needsDrink: p.loadout.fill < capacity(p.loadout),
        baking: has("yeast_clump") && has("water"),
        materials: has("hops") && has("water"),
        hasRefill: has("fresh_foam_refill"),
        supplies: meadow && !ui.pack && available("hops") && available("water"),
        ...ui,
        safe: safe || !!bird,
        injured,
        wounded: story.get("lesson_wound"),
        victory: story.get("lesson_victory"),
        moved: Math.hypot(p.vx, p.vy) > 0,
        fought: story.get("co_chicken")
      };
      if (story.get("t5_lessons")) { context.wounded=false; context.needsDrink=false; }
      if (!ui.blocked && safe && injured && context.wounded && context.victory && !story.get("lesson_heal")) {
        if (!countOf(p.inventory, "pub_pretzel") && (state.room.plan?.wild || state.room.dungeon?.style === "wild" || !addItem(p.inventory, "pub_pretzel").ok)) context.victory = false;
      }
      context.hasFood = countOf(p.inventory, "pub_pretzel") > 0;
      if (quietAdventure) {
        // Live hints never claim a combat input. Recheck the actual situation
        // after a fight or menu instead of queuing messages that may go stale.
        const danger = !safe || p.blocking || ui.aiming || state.projectiles.length > 0;
        const quiet = !danger && !bird && !ui.blocked && !ui.busy && !ui.pack;
        const dt = ui.elapsed ?? 0;
        quietSeconds = quiet ? quietSeconds + dt : 0;
        if (quiet) cooldown = Math.max(0, cooldown - dt);
        if(state.room.test5 && isAwakening(state.room.id)){
          context.firstThreat=!ui.deferThreat && !story.get("wl_seen_hub") && !story.get("wild_crossed") &&
            !story.get("t5_c01_first_resolved") && state.enemies.some(e=>e.id==="wl_first"&&e.hp>0&&Math.hypot(e.x-p.x,e.y-p.y)<13);
          if(context.firstThreat&&!story.get("lesson_t5_threat")){
            cooldown=0;
            // Use the safe first frame after Jim's speech. Walking
            // straight on reaches the combat radius before the usual delay.
            if(quiet && ui.afterTankard)quietSeconds=Math.max(quietSeconds,0.5);
          }
        }
        context.cancelBrief = !quiet;
        context.canEquip = p.loadout.ownedWeapons.length > 1;
        context.hintsReady = quietSeconds >= 0.5 && !cooldown &&
          !definitions.some(t => story.get(key(t.id)) > 0 && (!t.available || t.available(context)));
        if (danger && !bird) context.blocked = true;
      }
      const lesson = lessons.update(context);
      if (quietAdventure && lesson?.brief) cooldown = lesson.id === "wl_arrival" || lesson.id==="t5_inspect" ? 1 : 6;
      // A hit registers before the swing ends. Show the next input only once it can fire.
      if (lesson?.move === "ranged" && (p.attack || p.cooldowns.spill > 0)) {
        lesson.text = p.cooldowns.spill > 0 ? "Wait for the Blast bar to refill." : "Good hit! Let Jim finish his swing.";
      }
      if (lesson?.move === "splash" && (p.dodge || p.cooldowns.splash > 0)) {
        lesson.text = p.dodge ? "Nice dodge! Let the bird come close again." : "Wait for Foam Splash to recharge.";
      }
      return lesson;
    }
  };
}
