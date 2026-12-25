import { questWaypoint } from "../story/questWaypoint.js";
import { createAdventureRoute } from "../story/adventureCompass.js";
import { objectiveCue } from "../story/ledgerCompass.js";

const expandedMs = 4000;
const preference = "jim.compass.enabled";
const directions = ["east", "southeast", "south", "southwest", "west", "northwest", "north", "northeast"];

export function createObjectiveCompass(stage, rooms, room, story, objective, state, route = null, { adventure = false, campaign = adventure, guidanceOverride = null } = {}) {
  const persistent = campaign && !route;
  const guidance = route || guidanceOverride || (adventure ? createAdventureRoute(rooms, state, story, objective) : null);
  const doc = stage.ownerDocument;
  const root = doc.createElement("div");
  root.id = "ledger-compass";
  root.hidden = true;
  if (route) root.classList.toggle("smash-route",true);
  if (persistent) root.classList.toggle("slide-to-wallet", true);
  root.setAttribute("role", "img");
  const needle = doc.createElement("i");
  const label = doc.createElement("span");
  root.append(needle, label);
  stage.append(root);

  let enabled = true, version = -1, cue = null, waypoint, storage;
  let updateKey = null, remaining = expandedMs, lastVisible = null, compact = false;
  try {
    storage = doc.defaultView?.localStorage;
    enabled = storage?.getItem(preference) !== "off";
  } catch { /* optional */ }
  const win = doc.defaultView;
  const reduced = (route || persistent) && win?.matchMedia?.("(prefers-reduced-motion: reduce)");
  // Only current Adventure and Test 5 supply an override. Keep the visual
  // needle independent of route selection and use the existing frame clock.
  let aim, shown, sampledAt, painted;
  const turn = delta => Math.atan2(Math.sin(delta), Math.cos(delta));
  function heading(angle, now) {
    if (!guidanceOverride) return angle;
    if (aim === undefined) shown = aim = angle;
    else {
      // Ignore sub-degree drift relative to the last accepted bearing.
      if (Math.abs(turn(angle - aim)) >= Math.PI / 180) aim = angle;
      const delta = turn(aim - shown);
      if (reduced?.matches || Math.abs(delta) < .003) shown = aim;
      else shown += delta * (1 - Math.exp(-Math.max(0, now - sampledAt) / 40));
    }
    sampledAt = now;
    return shown;
  }
  let slide;
  function settle() {
    if (!slide) return;
    slide.cancel();
    slide = null;
    win.removeEventListener("resize", settle);
    reduced.removeEventListener("change", settle);
  }
  function setCompact(value) {
    settle();
    compact = value;
    const wallet = compact && stage.querySelector(".wallet");
    // Measure the needle, not the label. Move only the outer icon so steering
    // continues independently while it slides into the wallet row.
    const from = wallet && reduced && !reduced.matches && root.animate && needle.getBoundingClientRect();
    root.classList.toggle("compact", compact);
    if (wallet) wallet.before(root);
    else stage.append(root);
    if (!from) return;
    const to = needle.getBoundingClientRect();
    const dx = from.left - to.left + (from.width - to.width) / 2;
    const dy = from.top - to.top + (from.height - to.height) / 2;
    slide = root.animate([
      { transform: `translate(${dx}px, ${dy}px)` },
      { transform: "none" }
    ], { duration: 250, easing: "ease-out" });
    win.addEventListener("resize", settle);
    reduced.addEventListener("change", settle);
    slide.onfinish = settle;
  }
  let journalPending = false, questLabel = "", idleLabel = "", previewing = false;
  return {
    journalClosed() {
      journalPending = true;
      lastVisible = null;
    },
    get enabled() { return enabled; },
    toggle() {
      enabled = !enabled;
      remaining = expandedMs;
      lastVisible = null;
      try { storage?.setItem(preference, enabled ? "on" : "off"); } catch { /* optional */ }
    },
    draw(player, obscured, now = performance.now(), journalOpen = false, updating = false) {
      const preview = persistent && journalOpen;
      const target = guidance?.(player);
      if (version !== story.version || (guidance && target !== cue)) {
        version = story.version;
        const goal = guidance ? null : objective(false);
        cue = guidance ? target : objectiveCue(rooms, room, story, goal);
        // Adventure retains the cue key as its stage even when the route
        // becomes a local search. A mere lead or a completed pin has no side key.
        if (persistent) {
          const side = (cue?.stage ?? cue?.key ?? "").startsWith("side:");
          root.classList.toggle("side-quest", side);
          questLabel = side ? "Side quest · " : "Main quest · ";
        }
        waypoint = goal?.questPicker && !room.plan?.wild && cue && !cue.search && state?.gates.length
          ? questWaypoint(state, cue) : null;
        // An objective may advance without changing rooms.
        // Ignore incidental story writes and the needle turning as Jim walks.
        const picker = goal?.questPicker;
        const active = picker?.active && picker.choices.find(q => q.trackingId === picker.active);
        // A new bend in a corridor should rotate the needle without reopening the label.
        const next = guidance && cue ? cue.stage : picker && cue ? JSON.stringify([cue.key, cue.label, cue.room, cue.x, cue.y,
          active ? active.text : goal.text, active ? active.stage : goal.local]) : null;
        if (next !== updateKey) {
          aim = undefined;
          updateKey = next;
          remaining = expandedMs;
          lastVisible = null;
          root.classList.toggle("collapsible", !!next);
        }
        if (!cue) {
          root.removeAttribute("aria-label");
          if (persistent) {
            const picker = (goal ?? objective(false))?.questPicker;
            const pinned = picker?.choices.some(q => q.trackingId === picker.active);
            idleLabel = pinned ? "No bearing available" : "No quest tracked";
          }
        }
      }
      // Only a covered HUD hides the campaign compass. A missing route or
      // disabled field guidance leaves a quiet ring in the wallet row.
      const neutral = persistent && (!cue || (!preview && !enabled));
      const text = neutral ? (!cue ? idleLabel : "Guidance off") : cue?.label || "";
      if (label.textContent !== text) label.textContent = text;
      if (persistent) {
        root.classList.toggle("journal-preview", preview);
        root.classList.toggle("neutral", neutral);
      }
      const hidden = !!player.defeated || (!preview && (!!obscured || (!persistent && (!enabled || !cue))));
      if (root.hidden !== hidden) root.hidden = hidden;
      if (root.hidden) {
        aim = undefined;
        settle();
        lastVisible = null;
        return;
      }
      if (preview) {
        previewing = true;
        lastVisible = null;
        if (compact) setCompact(false);
      } else {
        // Reading the journal already showed the expanded objective. Return
        // directly to the coins. Smash keeps its own post-journal timer.
        if (previewing || journalPending) {
          remaining = previewing ? 0 : 5000;
          previewing = journalPending = false;
          lastVisible = null;
        }
        if (updateKey || persistent) {
          if (lastVisible !== null) remaining -= now - lastVisible;
          lastVisible = now;
          if (updating) remaining = 0;
          const park = neutral || remaining <= 0;
          if (compact !== park) setCompact(park);
        }
      }
      if (neutral) {
        aim = undefined;
        if (root.getAttribute("aria-label") !== text) root.setAttribute("aria-label", text);
        needle.classList.toggle("local", true);
        painted = undefined;
        needle.style.transform = "";
        return;
      }
      const point = waypoint ? waypoint(player) : cue;
      const local = !point || cue.search || (player.x === point.x && player.y === point.y);
      needle.classList.toggle("local", local);
      let description = route ? "No bearing" : "Search this area";
      if (!local) {
        const angle = Math.atan2(point.y - player.y, point.x - player.x);
        const bearing = heading(angle, now);
        if (bearing !== painted) {
          needle.style.transform = "rotate(" + bearing + "rad)";
          painted = bearing;
        }
        description = "Head " + directions[(Math.round(angle * 4 / Math.PI) + 8) % 8];
      } else {
        aim = undefined;
        painted = undefined;
        needle.style.transform = "";
      }
      const name = questLabel + cue.label + " · " + description;
      if (root.getAttribute("aria-label") !== name) root.setAttribute("aria-label", name);
    }
  };
}
