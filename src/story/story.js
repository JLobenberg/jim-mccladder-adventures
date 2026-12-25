// Story state: named flags and counters ("q_ledger_started", "discoveries"...). Pure data and
// rules, no DOM, no sim. Dialogue reads it to choose what to say and writes it when a
// conversation finishes; the journal reads it to show progress.
//
// A flag is true/false or a whole number; anything never set reads as false (0 for counters).
// Conditions  ("when"):  { flag: true }  { flag: false }  { flag: 3 }  { flag: { ">=": 2 } }
//                        (operators: >= > <= < !=). All entries must hold.
// Effects     ("set"):   { flag: true }  { flag: false }  { flag: 5 }  { flag: { add: 1 } }

const OPS = {
  ">=": (a, b) => a >= b, ">": (a, b) => a > b, "<=": (a, b) => a <= b, "<": (a, b) => a < b,
  "!=": (a, b) => a !== b
};

export function createStory(initial = {}) {
  const flags = { ...initial };
  const visits = {};  // conversation id -> times opened (for rotating repeat lines)
  let version = 0;    // bumps on every change so the UI knows when to redraw

  const get = (k) => (k in flags ? flags[k] : false);
  const num = (k) => (typeof flags[k] === "number" ? flags[k] : 0);

  function holds(k, want) {
    if (want !== null && typeof want === "object") {
      return Object.entries(want).every(([op, n]) => {
        if (!OPS[op]) throw new Error(`condition on "${k}": unknown operator "${op}"`);
        return OPS[op](op === "!=" ? get(k) : num(k), n);
      });
    }
    if (typeof want === "boolean") return Boolean(get(k)) === want;
    return get(k) === want;
  }

  return {
    get,
    matches: (when) => !when || Object.entries(when).every(([k, want]) => holds(k, want)),
    apply(set) {
      for (const [k, v] of Object.entries(set || {})) {
        if (v !== null && typeof v === "object") {
          if (typeof v.add !== "number") throw new Error(`effect on "${k}": use { add: number }`);
          flags[k] = num(k) + v.add;
        } else flags[k] = v;
      }
      version += 1;
    },
    // Returns how many times `id` was opened BEFORE this call, then counts this one.
    visit(id) { const n = visits[id] || 0; visits[id] = n + 1; return n; },
    snapshot: () => ({ ...flags }),
    // Save / load (see src/save/save.js): plain data in, plain data out.
    toJSON: () => ({ flags: { ...flags }, visits: { ...visits } }),
    load(data) {
      for (const k of Object.keys(flags)) delete flags[k];
      for (const k of Object.keys(visits)) delete visits[k];
      Object.assign(flags, data.flags);
      Object.assign(visits, data.visits);
      version += 1;
    },
    get version() { return version; }
  };
}

// Text with {flag} placeholders -> filled with the current values ("Found {ledger_clues}/3").
export function fillText(text, story) {
  return String(text).replace(/\{([a-z0-9_]+)\}/g, (_, k) => String(story.get(k) === false ? 0 : story.get(k)));
}
