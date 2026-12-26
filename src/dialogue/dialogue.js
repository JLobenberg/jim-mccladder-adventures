// Dialogue state machine: which conversation is open, which line, how much text has
// been revealed. Pure (no DOM, no timers): the game loop calls update(dt), key presses
// call advance(). The text box is drawn elsewhere from view().
//
// Conversation format (assets/dialogue/dialogue.json):
//   { "lines": [ "plain text", { "speaker": "Someone Else", "text": "..." }, ... ] }
// Plain strings are spoken by the NPC the player is talking to.
//
// A conversation can instead have `variants` (first one whose `when` holds is played; see
// story/story.js), each with `lines` or a rotating `cycle` of line groups, and an optional
// `set` of story effects applied when the conversation is finished:
//   { "variants": [ { "when": { "met_melvin": false }, "lines": [...], "set": { "met_melvin": true } },
//                   { "cycle": [ ["first visit line"], ["second visit line"] ] } ] }
// The last variant should have no `when`, so something always plays.
//
// Choices: a line can be a menu the player picks from once the text has typed out:
//   { "text": "Want the job?", "choices": [
//       { "text": "Sure.",  "set": { "took_job": true } },                  // continues below
//       { "text": "Why?",   "lines": ["Because."], "again": true },         // answers, asks again
//       { "text": "No.",    "lines": ["Fine."], "end": true, "when": {...} } // answers, ends talk
//   ] }
// Without its own `text` a `choices` node hangs the menu on the line before it. An option's
// `set` applies at once; `when` hides an option; `again` and `end` can't be combined.

export function normalizeLines(conversation, defaultSpeaker = "") {
  if (!conversation || !Array.isArray(conversation.lines) || conversation.lines.length === 0) {
    throw new Error("conversation needs a non-empty lines[] array");
  }
  return conversation.lines.map((l, i) => {
    if (typeof l === "string") return { speaker: defaultSpeaker, text: l };
    if (l && typeof l.text === "string") return { speaker: l.speaker || defaultSpeaker, text: l.text };
    throw new Error(`line ${i} must be a string or { text, speaker? }`);
  });
}

// Splits every line into pages with an injected `paginate(text, speaker) -> string[]` (the text box
// knows how wide it is; the dialogue logic does not). Each page then behaves like its own line.
export function expandPages(lines, paginate) {
  if (!paginate) return lines;
  return lines.flatMap((l) => paginate(l.text, l.speaker).map((text) => ({ speaker: l.speaker, text })));
}

// Picks what to play for a conversation: { lines (raw), set } or null if no variant applies.
// `story` is optional; without it only plain `lines` conversations (or an unconditional variant) work.
export function resolveConversation(conv, story, visitCount = 0) {
  if (!conv.variants) return { lines: conv.lines, set: conv.set || null };
  const v = conv.variants.find((x) => !x.when || (story && story.matches(x.when)));
  if (!v) return null;
  const lines = v.cycle ? v.cycle[visitCount % v.cycle.length] : v.lines;
  return { lines, set: v.set || null };
}

// Raw lines -> nodes { speaker, text, options? }. A `choices` entry with its own text is a
// line carrying a menu; one without text hangs the menu on the previous node.
export function normalizeNodes(rawLines, defaultSpeaker = "") {
  if (!Array.isArray(rawLines) || rawLines.length === 0) throw new Error("conversation needs a non-empty lines[] array");
  const out = [];
  rawLines.forEach((l, i) => {
    if (typeof l === "string") out.push({ speaker: defaultSpeaker, text: l });
    else if (l && Array.isArray(l.choices)) {
      if (typeof l.text === "string") out.push({ speaker: l.speaker || defaultSpeaker, text: l.text, options: l.choices, ...(l.narrative?{narrative:l.narrative}:{}) });
      else if (out.length && !out[out.length - 1].options) out[out.length - 1].options = l.choices;
      else throw new Error(`line ${i}: a choices node needs text or a line before it`);
    } else if (l && typeof l.text === "string") out.push({ speaker: l.speaker || defaultSpeaker, text: l.text, ...(l.narrative?{narrative:l.narrative}:{}) });
    else throw new Error(`line ${i} must be a string or { text, speaker? }`);
  });
  return out;
}

// Like expandPages, for nodes: only the last page of a paged prompt carries the menu.
export function expandNodes(nodes, paginate) {
  if (!paginate) return nodes;
  return nodes.flatMap((n) => {
    const pages = paginate(n.text, n.speaker).map((text) => ({ speaker: n.speaker, text, ...(n.narrative?{narrative:n.narrative}:{}) }));
    if (n.options) pages[pages.length - 1].options = n.options;
    return pages;
  });
}

export function createDialogue({ conversations = {}, charsPerSecond = 45, paginate = null, story = null, onNarrative = null } = {}) {
  let onFinish = null;  // story effects to apply when this conversation is completed
  let lines = null;     // nodes of the open conversation
  let index = 0;
  let elapsed = 0;      // seconds since the current line started
  let menu = null;      // { options: [raw option...], selected } for the current node, or null
  let speakerName = "";
  let narrative = null;
  function selectNarrative(cue) {
    cue = cue??null;
    if(narrative===cue)return;
    narrative=cue;
    onNarrative?.(cue);
  }

  // A checkpoint in a single authored beat must survive a different line
  // width (or missing portrait). Ignore spaces and inserted line breaks.
  const lengthOf = page => page.text.replace(/\s/g, "").length;
  const chars = () => [...lines[index].text]; // spread: counts characters, not UTF-16 units
  const revealed = () => (lines ? Math.min(chars().length, Math.floor(elapsed * charsPerSecond)) : 0);
  const complete = () => lines !== null && revealed() >= chars().length;

  // Build IDs before pagination and visibility filtering. Repeat menus reuse
  // these options, even when another choice has disappeared since the last visit.
  const read = new Set();
  function pages(raw, scope, dynamic = false) {
    const nodes = normalizeNodes(raw, speakerName);
    nodes.forEach((node, i) => {
      if (!node.options) return;
      node.options = node.options.map((opt, j) => {
        const identity = JSON.stringify(dynamic
          ? [scope, opt.text] // authored scene ID survives a changed prompt or omitted topic
          : [scope, i, node.speaker, node.text, j, opt.text]);
        let hash = 2166136261;
        for (let n = 0; n < identity.length; n++)
          hash = Math.imul(hash ^ identity.charCodeAt(n), 16777619);
        return { ...opt, readKey: "choice_read_" + (hash >>> 0).toString(36) };
      });
    });
    return expandNodes(nodes, paginate);
  }

  // Entering a node: work out which options are visible right now (their `when` is read here).
  const enter = (i, instant = false) => {
    index = i;
    selectNarrative(lines[i].narrative);
    elapsed = instant ? lines[i].text.length / charsPerSecond + 1 : 0;
    const opts = (lines[i].options || []).filter((o) => !o.when || (story && story.matches(o.when)));
    menu = opts.length ? { options: opts, selected: 0 } : null;
  };
  const finish = () => {
    const effects = onFinish;
    api.close();
    if (effects && story) story.apply(effects); // only a conversation heard to the end counts
    return "closed";
  };
  const choose = (i) => {
    const opt = menu.options[i];
    const node = lines[index];
    if (story) story.apply({ [opt.readKey]: true });
    else read.add(opt.readKey);
    // Deduction rewards wait for the last reply. Closing early discards them.
    if (opt.onFinish) onFinish = {...onFinish, ...opt.onFinish};
    if (opt.set && story) story.apply(opt.set);
    let inserted = opt.lines ? pages(opt.lines, opt.readKey) : [];
    if (opt.again) inserted = [...inserted, { ...node, instant: true }];
    const rest = opt.end ? [] : lines.slice(index + 1);
    lines = [...lines.slice(0, index + 1), ...inserted, ...rest];
    if (index + 1 >= lines.length) return finish();
    enter(index + 1, !!lines[index + 1].instant);
    return "chose";
  };

  const api = {
    // Start a conversation by id. `speaker` names plain-string lines (the NPC's name).
    // Returns false (and opens nothing) if no variant applies right now.
    open(id, speaker = "") {
      const conv = conversations[id];
      if (!conv) throw new Error(`unknown conversation "${id}"`);
      const visits = story ? story.visit(id) : 0;
      const picked = resolveConversation(conv, story, visits);
      if (!picked) return false;
      speakerName = speaker;
      const variant = conv.variants?.findIndex(v => v.lines === picked.lines || v.cycle?.includes(picked.lines));
      lines = pages(picked.lines, [id, speaker, conv.choiceScope, variant], !!conv.choiceScope);
      onFinish = picked.set;
      enter(0);
      return true;
    },
    close() { selectNarrative(null); lines = null; onFinish = null; index = 0; elapsed = 0; menu = null; },
    get narrative(){return narrative;},
    get pageOffset() {
      return lines ? lines.slice(0, index).reduce((total, page) => total + lengthOf(page), 0) : 0;
    },
    resumePage(offset) {
      if (!lines || !Number.isSafeInteger(offset) || offset <= 0) return;
      let i = 0;
      while (i < lines.length - 1 && !lines[i].options && offset >= lengthOf(lines[i])) {
        offset -= lengthOf(lines[i++]);
      }
      if (offset < lengthOf(lines[i])) enter(i);
    },
    // The interact key. Returns what happened: "idle" | "typed" | "next" | "chose" | "closed".
    advance() {
      if (!lines) return "idle";
      if (!complete()) { elapsed = chars().length / charsPerSecond + 1; return "typed"; } // show the whole line
      if (menu) return choose(menu.selected);
      if (index + 1 < lines.length) { enter(index + 1, !!lines[index + 1].instant); return "next"; }
      return finish();
    },
    // Menu controls (no effect unless a menu is showing).
    moveChoice(delta) {
      if (!api.choosing) return;
      const n = menu.options.length;
      menu.selected = (menu.selected + delta + n) % n;
    },
    chooseIndex(i) {
      if (!api.choosing || !Number.isInteger(i) || i < 0 || i >= menu.options.length) return "idle";
      menu.selected = i;
      return choose(i);
    },
    get choosing() { return lines !== null && menu !== null && complete(); },
    update(dt) { if (lines) elapsed += dt; },
    get isOpen() { return lines !== null; },
    // Everything the text box needs to draw, as plain data.
    view() {
      if (!lines) return { open: false };
      const line = lines[index];
      const done = complete();
      return {
        open: true,
        speaker: line.speaker,
        text: chars().slice(0, revealed()).join(""),
        complete: done,
        hasMore: !menu && index + 1 < lines.length, // show a "more" arrow when true and complete
        choices: done && menu ? { options: menu.options.map((o) => o.text), selected: menu.selected,
          read: menu.options.map(o => story ? !!story.get(o.readKey) : read.has(o.readKey)) } : null,
        index, total: lines.length
      };
    }
  };
  return api;
}
