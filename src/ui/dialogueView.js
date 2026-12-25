import { setPortrait } from "./portraits.js";

// DOM for the dialogue box and the "E: talk" prompt. Lives inside #stage so it sits on
// the 16:9 picture and scales with it (sizes are multiples of --s, see index.html).
// Only touches the DOM when something actually changed.

export function createDialogueView(stage, { onAdvance, onMove, portraitFor, hero, measureName, skin, hideNarrator = false } = {}) {
  const box = document.createElement("div");
  box.id = "dialogue";
  box.innerHTML = '<div class="portrait" aria-hidden="true"><img alt=""></div><div class="name"><span></span></div><div class="text"></div><div class="more"></div><div class="choices"></div>';
  const prompt = document.createElement("div");
  prompt.id = "prompt";
  stage.append(box, prompt);
  box.addEventListener("click", event => {
    const arrow = event.target.closest("[data-move]");
    if (arrow) return onMove?.(Number(arrow.dataset.move));
    const option = event.target.closest(".opt");
    onAdvance?.(option ? Number(option.dataset.index) : undefined);
  });

  const nameEl = box.querySelector(".name");
  const nameText = nameEl.querySelector("span");
  const textEl = box.querySelector(".text");
  const moreEl = box.querySelector(".more");
  const choicesEl = box.querySelector(".choices");
  const image = box.querySelector(".portrait img");
  let currentPortrait;
  let last = "";

  // Measure the actual wrapped rows. Keep whole labels on screen, including
  // the selected one, and leave the original option indices intact.
  function fitChoices() {
    if (!measureName || !choicesEl.classList.contains("show") || !box.offsetWidth) return;
    const rows = [...choicesEl.querySelectorAll(".opt")];
    choicesEl.querySelectorAll("button").forEach(el => el.remove());
    choicesEl.classList.remove("paged");
    rows.forEach(row => row.hidden = false);
    // Glyph ink can extend a pixel beyond the final line box.
    const needed = rows.reduce((height, row) => height + row.getBoundingClientRect().height, 0);
    if (needed <= choicesEl.clientHeight + 0.5) return;
    choicesEl.classList.add("paged");
    for (const delta of [-1, 1]) {
      const arrow = document.createElement("button");
      arrow.type = "button";
      arrow.dataset.move = delta;
      arrow.textContent = delta < 0 ? "▲" : "▼";
      arrow.setAttribute("aria-label", delta < 0 ? "Previous option" : "Next option");
      choicesEl.append(arrow);
    }
    const heights = rows.map(row => row.getBoundingClientRect().height);
    const selected = rows.findIndex(row => row.classList.contains("sel"));
    let start = selected, end = selected;
    let room = choicesEl.clientHeight - heights[selected];
    while (start > 0 && heights[start - 1] <= room) room -= heights[--start];
    while (end + 1 < rows.length && heights[end + 1] <= room) room -= heights[++end];
    rows.forEach((row, i) => row.hidden = i < start || i > end);
  }
  if (measureName) new ResizeObserver(fitChoices).observe(stage);

  return {
    // view: dialogue.view(); promptText: string or null (shown only while no dialogue is open)
    render(view, promptText) {
      const key = JSON.stringify([view, promptText]);
      if (key === last) return;
      last = key;
      box.style.display = view.open ? "block" : "none";
      const portrait = view.open ? portraitFor?.(view.speaker) : undefined;
      if (portrait !== currentPortrait) {
        currentPortrait = portrait;
        box.classList.toggle("illustrated", !!portrait);
        if (portrait) setPortrait(image, portrait);
        else image.removeAttribute("src");
      }
      if (view.open) {
        box.dataset.voice = (hero ? view.speaker === hero : view.speaker === "Jim" || view.speaker === "Jim McCladder") ? "jack" : "other";
        nameText.textContent = view.speaker || "";
        if (measureName && view.speaker && skin["--np-w"]) {
          // Widen the plate first. Only unusually long names need smaller type.
          const w = Math.ceil(measureName(view.speaker)) + 2;
          const pad = skin["--np-w"] - skin["--np-tw"];
          const max = (skin["--frame-w"] - 2 * skin["--np-x"]) / skin["--np-scale"];
          const width = Math.min(max, Math.max(skin["--np-w"], w + pad));
          nameEl.style.setProperty("--np-w", width);
          nameText.style.fontSize = `${Math.min(1, (width - pad) / w)}em`;
        }
        nameEl.style.display = (hideNarrator ? view.speaker?.trim() : view.speaker) ? "block" : "none";
        // Timed flashback captions bypass the paginator. Let both sentences flow.
        textEl.textContent = view.index === "memory" ? view.text.replaceAll("\n", " ") : view.text;
        moreEl.style.visibility = view.complete && !view.choices ? "visible" : "hidden";
        moreEl.className = "more " + (view.hasMore ? "arrow" : "end");
        moreEl.textContent = view.hasMore ? "\u25bc" : "\u25a0"; // glyph fallback; a skin hides it and draws the icon
        const ch = view.choices;
        choicesEl.classList.toggle("show", !!ch);
        choicesEl.replaceChildren();
        if (ch) {
          ch.options.forEach((text, i) => {
            const row = document.createElement("div");
            row.dataset.index = i;
            row.className = "opt" + (i === ch.selected ? " sel" : "");
            if (ch.read?.[i]) row.className += " read";
            const icon = document.createElement("i");
            const label = document.createElement("span");
            label.textContent = text;
            row.append(icon, label);
            choicesEl.append(row);
          });
          fitChoices();
        }
      }
      prompt.classList.toggle("show", !view.open && !!promptText);
      prompt.textContent = promptText || "";
    }
  };
}
