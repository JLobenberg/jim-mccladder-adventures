import { setPortrait } from "./portraits.js";

// Hearts (health) and the "defeated" message. Pure DOM, redraws only when something changes.
// Placeholder look: the art side can replace the heart with real art later.

const HEART = `<svg viewBox="0 0 7 6" shape-rendering="crispEdges" aria-hidden="true"><path fill="HEARTCOLOR" d="M1 0h2v1h1V0h2v1h1v2H6v1H5v1H4v1H3V5H2V4H1V3H0V1h1z"/></svg>`;

// Build the cards once. Recruitment, travel and restored saves all use the
// same live follower list, so nearby story actors never appear prematurely.
export function createPartyHud(stage, cast, portraits, openParty, leader="Jim") {
  const doc = stage.ownerDocument;
  const panel = doc.createElement("ul");
  panel.id = "party";
  panel.setAttribute("aria-label", "Party");
  panel.hidden = true;
  const cards = [{ id: "jack", name: leader }, ...cast].map(({ id, name }) => {
    const card = doc.createElement("li");
    const button = doc.createElement("button");
    button.type = "button";
    button.onclick = openParty;
    // Switching from keyboard focus to mouse hover must leave just one name open.
    button.onpointerenter = () => {
      if (doc.activeElement?.closest("#party")) doc.activeElement.blur();
    };
    button.setAttribute("aria-label", name + " · View party");
    card.append(button);
    const portrait = portraits.get(name);
    if (portrait) {
      const image = doc.createElement("img");
      image.alt = "";
      setPortrait(image, portrait);
      button.append(image);
    }
    const label = doc.createElement("span");
    label.textContent = name;
    button.append(label);
    panel.append(card);
    return { id, card, button };
  });
  stage.append(panel);
  let lastHp, lastMax;
  return (party = [], visible, player) => {
    const hidden = !visible;
    if (panel.hidden !== hidden) panel.hidden = hidden;
    if (!visible) return;
    // Only Jim has a health pool. Companions cannot take damage.
    if (player && (player.hp !== lastHp || player.maxHp !== lastMax)) {
      lastMax = player.maxHp;
      lastHp = player.hp;
      const jack = cards[0].button;
      jack.setAttribute("aria-label", `${leader} · ${player.hp} of ${player.maxHp} hearts · View party`);
    }
    for (const { id, card } of cards) {
      const absent = id !== "jack" && !party.some(member => member.id === id);
      if (card.hidden !== absent) card.hidden = absent;
    }
  };
}

export function createHud(stage) {
  const hearts = document.createElement("div");
  hearts.id = "hearts";
  const banner = document.createElement("div");
  banner.id = "defeat";
  banner.textContent = "Defeated... get back up!";
  const mug = document.createElement("div");
  mug.id = "mug";
  const blast = document.createElement("label");
  blast.className = "blast";
  const meter = document.createElement("progress");
  meter.value = 1;
  blast.append(meter, "Blast");
  const supplies = document.createElement("div");
  mug.append(blast, supplies);
  const abilities = document.createElement("div");
  abilities.id = "abilities";
  const say = document.createElement("div"); // big centred message (waves, cues, "Dungeon Cleared")
  say.id = "say";
  const journalNotice = document.createElement("div");
  journalNotice.id = "journal-notice";
  journalNotice.setAttribute("role", "status");
  journalNotice.hidden = true;
  stage.append(hearts, mug, abilities, say, journalNotice, banner);
  let passiveRemark = false;
  let last = "", lastMug = "", lastAb = "", sayTimer = null, noticeTimer = null;
  return {
    // loadout: { name, drink, fill, capacity }; res: { hops, water }; drinks: [{ key, name, unlocked, selected }]
    renderLoadout(loadout, res, drinks) {
      const key = JSON.stringify([loadout, res, drinks]);
      if (key === lastMug) return;
      lastMug = key;
      blast.style.display=loadout.showBlast===false?"none":"";
      const pips = Array.from({ length: loadout.capacity }, (_, i) => `<i class="${i < loadout.fill ? "on" : ""}"></i>`).join("");
      const list = drinks.filter((d) => d.unlocked).map((d) => `<span class="${d.selected ? "sel" : ""}">${d.key} ${d.name}</span>`).join(" ");
      supplies.innerHTML = `<div class="pips">${pips}</div><div class="line">${loadout.name}${loadout.fill === 0 ? " (dry!)" : ""}</div>`
        + `<div class="line">${list}</div><div class="line" ${loadout.showPack===false?"hidden":""}>${res.supplyLabel ? res.supplyLabel + " · " : ""}Hops ${res.hops} \u00b7 Water ${res.water}</div>`;
    },
    // [{ key, name, frac (0 = ready .. 1 = just used), note? }] - a tiny cooldown readout for the dodge and the area attack.
    renderAbilities(list) {
      const key = JSON.stringify(list.map((a) => [a.key, a.name, Math.ceil(a.frac * 40), a.note || ""]));
      if (key === lastAb) return;
      lastAb = key;
      abilities.innerHTML = list.map((a) => `<span class="${a.frac > 0 ? "cool" : "ready"}"><b>${a.key}</b> ${a.name}<i style="width:${Math.round((1 - a.frac) * 100)}%"></i>${a.note ? ` <em>${a.note}</em>` : ""}</span>`).join("");
    },
    // A message in the middle of the picture for a moment.
    get speaking() { return say.classList.contains("show"); },
    dismissRemark(force = false) {
      if (passiveRemark || force) {
        clearTimeout(sayTimer);
        say.classList.remove("show");
        passiveRemark = false;
      }
    },
    say(text, ms = 2600, passive = false) {
      passiveRemark = passive;
      say.textContent = text; say.classList.add("show");
      clearTimeout(sayTimer);
      sayTimer = setTimeout(() => say.classList.remove("show"), ms);
    },
    get showingNotice() { return journalNotice.classList.contains("show"); },
    journalNotice(text, ms) {
      journalNotice.textContent = text;
      journalNotice.classList.add("show");
      clearTimeout(noticeTimer);
      noticeTimer = setTimeout(() => journalNotice.classList.remove("show"), ms);
    },
    showJournalNotice(visible) {
      if (journalNotice.hidden !== !visible) journalNotice.hidden = !visible;
    },
    render(player, showBanner = true) {
      // Cooldowns change independently of the cached heart display.
      const ready = 1 - player.cooldowns.spill;
      if (meter.value !== ready) {
        meter.value = ready;
        blast.classList.toggle("cooling", ready < 1);
      }
      const key = `${player.hp}/${player.maxHp}/${player.defeated}/${showBanner}`;
      if (key === last) return;
      last = key;
      hearts.innerHTML = Array.from({ length: player.maxHp }, (_, i) =>
        `<span class="heart">${HEART.replace("HEARTCOLOR", i < player.hp ? "#e0304a" : "#3a2a2e")}</span>`).join("");
      banner.classList.toggle("show", !!player.defeated && showBanner);
    }
  };
}
