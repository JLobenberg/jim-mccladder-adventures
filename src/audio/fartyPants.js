import { createSfx } from "./sfx.js";

// Load only the cues this scene uses. All bursts share one voice and the
// animation owns each release, including the spacing of doubles and triples.
export function createFartySfx({ releaseFile, isMuted, isHidden, audioFactory }) {
  return createSfx({
    volume: 0.8, isMuted, isHidden, audioFactory,
    baseUrl: releaseFile ? "." : "./assets/audio/sfx/farty-pants",
    sounds: releaseFile ? {
      release: { file: releaseFile, revision: "51680403" }
    } : {
      short: { file: "fart-regular-2.wav", revision: "6ca12293" },
      rescue: { file: "fart-regular-1.wav", revision: "47a7bd54" }
    }
  });
}
