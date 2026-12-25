// Sample poses in seconds relative to a cue so impact has its own frame.
// Never advance a second clock or accumulate drift after a slow frame.
export function poseTime(seconds, cue) {
  return cue + Math.floor((seconds - cue) * 24 + 1e-9) / 24;
}
