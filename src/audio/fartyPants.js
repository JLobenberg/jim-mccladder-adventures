import { createSfx, fx } from "./sfx.js";

// Animation still owns every release. Distinct generated recordings share one voice.
export function createFartySfx({ releaseFile, isMuted, isHidden, audioFactory }) {
  return createSfx({volume:.8,isMuted,isHidden,audioFactory,sounds:releaseFile?
    {release:fx("fart-squeaker","poot")} :
    {short:fx("fart-raspberry","poot"),rescue:fx("fart-sputter","poot")}});
}
