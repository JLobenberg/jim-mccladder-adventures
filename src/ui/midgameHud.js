// Wave line, boss bar and the "new ability" card for the midgame prototype, and its controls text.
import { WAVES } from "../data/midgame.js";
import { caption } from "../input/controllers.js";

export const SKILL_KEYS = { KeyA: "gust", KeyS: "shield", KeyD: "slam" };
export const SKILL_PAD = { lt: "gust", a: "shield", y: "slam" };

export const skillLabel = (def, device) => device === "pad" ? caption(def.pad) : device === "touch" ? "" : def.key;

export function howTo(cfg, id, device, perks) {
  if (id.startsWith("perk:")) return perks[id.slice(5)].tip;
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
    #mg-top em{display:block;font-style:normal;color:#8fffd4;font-size:.8em}
    #mg-top em b{display:inline-block;width:90px;height:6px;margin:0 6px;background:#203a30;vertical-align:middle}
    #mg-top em b s{display:block;height:100%;background:#8fffd4}
    #mg-card{top:17%;width:min(78%,560px);background:#14291fee;border:2px solid #e7be77;padding:8px 14px;font-size:clamp(11px,1.8vw,19px)}
    #mg-card strong{display:block;color:#ffd36a;font-size:1.25em;margin-bottom:3px}
    @media (max-height:520px){#mg-card{top:12%;font-size:12px;width:52%}#mg-top{font-size:11px}}
  `;
  document.head.append(style);
  const top = document.createElement("div"), card = document.createElement("div");
  top.id = "mg-top"; card.id = "mg-card";
  top.hidden = card.hidden = true;
  stage.append(top, card);
  let until = 0, shown = "", learned = null, note = "", noteUntil = 0;
  const waves = cfg.waves ?? WAVES;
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
    earned({ xp, promotion }, tick) {
      note = `+${xp} XP${promotion ? " · " + promotion.toUpperCase() : ""}`;
      noteUntil = tick + 180;
    },
    update(snap, hidden, device) {
      const m = snap.midgame;
      top.hidden = hidden || !m || m.phase === "won";
      // A newly earned ability stays up for the whole breather.
      if (learned && m.phase === "break") {
        const def = learned.startsWith("perk:") ? m.rank.perks[learned.slice(5)] : cfg.abilities[learned], key = learned + device;
        if (card.dataset.key !== key) {
          card.dataset.key = key;
          card.innerHTML = "";
          const title = document.createElement("strong");
          title.textContent = `${m.rank ? `Level ${m.rank.level} · ` : ""}New · ${def.who}: ${def.name}`;
          card.append(title, howTo(cfg, learned, device, m.rank?.perks));
        }
        card.hidden = hidden;
      } else { card.dataset.key = ""; card.hidden = hidden || snap.tick >= until; }
      if (top.hidden) return;
      const boss = m.marks.find(e => e.boss);
      const text = m.phase === "break" ? `Next: ${waves[m.wave - 1].name}` : boss ? "The Head Brewer" : `Wave ${m.wave}/${m.total} · ${waves[m.wave - 1].name} · ${m.marks.length} left`;
      const r = m.rank;
      const level = !r ? "" : snap.tick < noteUntil ? note : `Lv ${r.level} · ${r.next ? `${r.xp}/${r.next} XP` : `${r.xp} XP MAX`}${r.attack ? ` · +${r.attack} ATK` : ""}`;
      const key = text + (boss ? Math.ceil(boss.hp) : "") + level;
      if (key === shown) return;
      shown = key;
      top.textContent = text;
      if (boss) {
        const bar = document.createElement("i"), fill = document.createElement("b");
        fill.style.width = `${100 * boss.hp / boss.maxHp}%`;
        bar.append(fill); top.append(bar);
      }
      if (r) {
        const row = document.createElement("em"), bar = document.createElement("b"), fill = document.createElement("s");
        const floor = cfg.levelFloors?.[r.level - 1] ?? 0;
        fill.style.width = `${r.next ? 100 * (r.xp - floor) / (r.next - floor) : 100}%`;
        bar.append(fill); row.append(level, bar); top.append(row);
      }
    }
  };
}

export const midgameSummary = (ticks, hp, maxHp, retries, rank) => [
  "The Head Brewer is down. All six waves beaten.",
  ...(rank ? [`Level ${rank.level} · ${rank.xp} XP`] : []),
  `Fighting time: ${Math.floor(ticks / 3600)}:${String(Math.floor(ticks / 60) % 60).padStart(2, "0")}`,
  `Hearts left: ${Math.max(0, hp)} of ${maxHp}    Waves retried: ${retries}`,
  "Nothing here is saved. Restart the trial from the pause menu."
];
