// Reloading the game frame is how travel works. Only the current tab's play
// session can resume its temporary checkpoint. Continue reads the named save.
export function createSession(id, runId, storage, revision) {
  const key = "jim.play." + id;
  function access() {
    return storage ?? window.sessionStorage;
  }
  // A missing checkpoint can fall back to the named save. A checkpoint
  // from a different run must never start the replacement adventure.
  function inspect() {
    let entry;
    try {
      entry = JSON.parse(access().getItem(key));
    } catch {
      entry = null;
    }
    const replaced = !!entry && entry.runId !== runId;
    // Another tab may have manually saved this same named run since our
    // last frame. Fall back to its durable state instead of replaying ours.
    const stale = revision && entry?.revision !== revision();
    return { checkpoint: replaced || stale ? null : entry, replaced };
  }
  return {
    inspect,
    read: () => inspect().checkpoint,
    // Travel reloads from this tab. Development also resumes from a durable
    // save, so neither store should advance alone when storage is full.
    writeArrival(save, durable) {
      if (!durable) return this.write(save, null);
      let previous;
      try { previous = access().getItem(key); } catch { return false; }
      if (!this.write(save, null)) return false;
      if (durable.write(save) || durable.isCurrent(save)) return true;
      try {
        if (previous === null) this.clear();
        else access().setItem(key, previous);
      } catch {
        // If the prior tab record no longer fits, fall back to Continue.
        this.clear();
      }
      return false;
    },
    write(save, introTime) {
      if (!save) return false;
      try {
        access().setItem(key, JSON.stringify({ runId, save, introTime, revision: revision?.() }));
        return true;
      } catch {
        return false;
      }
    },
    clear() {
      try {
        access().removeItem(key);
      } catch {
        /* unavailable storage */
      }
    }
  };
}
