// Preferences are global to the game, never part of a campaign save.
// 100% preserves the authored mix; 0% only silences that bus.
export const MUSIC_LEVEL_KEY = "jim-mccladder.musicVolume";
export const EFFECTS_LEVEL_KEY = "jim-mccladder.effectsVolume";
export function browserAudioStorage() {
  try { return globalThis.localStorage ?? null; } catch { return null; }
}
export function volumeLevel(value, fallback = 1) {
  if (value == null || value === "" || !Number.isFinite(Number(value))) return fallback;
  return Math.max(0, Math.min(1, Number(value)));
}
export function createVolumePreference(key, storage = browserAudioStorage()) {
  let value = 1;
  try { value = volumeLevel(storage?.getItem(key)); } catch {}
  return {
    get value() { return value; },
    set(next) {
      value = volumeLevel(next, value);
      try { storage?.setItem(key, String(value)); } catch {}
      return value;
    }
  };
}
export const effectsLevel = createVolumePreference(EFFECTS_LEVEL_KEY);
