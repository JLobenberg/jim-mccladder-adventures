// Wave line, boss bar and the "new ability" card for the midgame prototype, and its controls text.
import { WAVES } from "../data/midgame.js";
import { caption } from "../input/controllers.js";

export const SKILL_KEYS = { KeyA: "gust", KeyS: "shield", KeyD: "slam" };
export const SKILL_PAD = { lt: "gust", a: "shield", y: "slam" };

export const skillLabel = (def, device) => device === "pad" ? caption(def.pad) : device === "touch" ? "" : def.key;

export function howTo(cfg, id, device) {
  const def = cfg.abilities[id];
  if (id === "finisher") return def.tip;
  const press = device === "touch" ? `Tap ${def.name}` : `Press ${skillLabel(def, device)}`;
  return `${press}. ${def.tip}`;
}

export function createMidgameHud(stage, cfg) {
  const style = document.createElement("style");
  style.textContent = `
    #mg-top,#mg-card{position:absolute;left:50%;translate:-50% 0;text-align:center;pointer-events:none;color:#fff0c6;font-family:var(--game-font,monospace);text-shadow:1px 1px 0 #1b1020}
    #mg-top{top:2%;font-size:clamp(11px,2.1vw,22px);white-space:nowrap;background:#101810cf;padding:2px 10px;border:1px solid #bf9554}
    #mg-top i{display:block;height:6px;margin:3px 0 1px;background:#3a1510;width:100%;min-width:200px}
    #mg-top i b{display:block;height:100%;background:#e0503a}
    #mg-card{top:17%;width:min(78%,560px);background:#14291fee;border:2px solid #e7be77;padding:8px 14px;font-size:clamp(11px,1.8vw,19px)}
    #mg-card strong{display:block;color:#ffd36a;font-size:1.25em;margin-bottom:3px}
    @media (max-height:520px){#mg-card{top:12%;font-size:12px;width:52%}#mg-top{font-size:11px}}
  `;
  document.head.append(style);
  const top = document.createElement("div"), card = document.createElement("div");
  top.id = "mg-top"; card.id = "mg-card";
  top.hidden = card.hidden = true;
  stage.append(top, card);
  let until = 0, shown = "", learned = null;
  return {
    wave(ev, tick) {
      learned = null;
      card.innerHTML = "";
      const title = document.createElement("strong");
      title.textContent = `Wave ${ev.n}/${ev.total} · ${ev.name}`;
      card.append(title, ev.hint);
      until = tick + 240;
    },
    unlock(id) { learned = id; },
    update(snap, hidden, device) {
      const m = snap.midgame;
      top.hidden = hidden || !m || m.phase === "won";
      // A newly earned ability stays up for the whole breather.
      if (learned && m.phase === "break") {
        const def = cfg.abilities[learned], key = learned + device;
        if (card.dataset.key !== key) {
          card.dataset.key = key;
          card.innerHTML = "";
          const title = document.createElement("strong");
          title.textContent = `New · ${def.who}: ${def.name}`;
          card.append(title, howTo(cfg, learned, device));
        }
        card.hidden = hidden;
      } else { card.dataset.key = ""; card.hidden = hidden || snap.tick >= until; }
      if (top.hidden) return;
      const boss = m.marks.find(e => e.boss);
      const text = m.phase === "break" ? `Next: ${WAVES[m.wave - 1].name}` : boss ? "The Head Brewer" : `Wave ${m.wave}/${m.total} · ${WAVES[m.wave - 1].name} · ${m.marks.length} left`;
      const key = text + (boss ? Math.ceil(boss.hp) : "");
      if (key === shown) return;
      shown = key;
      top.textContent = text;
      if (boss) {
        const bar = document.createElement("i"), fill = document.createElement("b");
        fill.style.width = `${100 * boss.hp / boss.maxHp}%`;
        bar.append(fill); top.append(bar);
      }
    }
  };
}

export const midgameSummary = (ticks, hp, maxHp, retries) => [
  "The Head Brewer is down. All six waves beaten.",
  `Fighting time: ${Math.floor(ticks / 3600)}:${String(Math.floor(ticks / 60) % 60).padStart(2, "0")}`,
  `Hearts left: ${Math.max(0, hp)} of ${maxHp}    Waves retried: ${retries}`,
  "Nothing here is saved. Restart the trial from the pause menu."
];
