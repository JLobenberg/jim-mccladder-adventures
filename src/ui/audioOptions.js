// Shared menu descriptors. Native ranges for touch/mouse and D-pad/arrow adjustment.
export const volumeRows = o => [
  {id:"music-volume", label:"Music volume", slider:{id:"music-volume", value:o.musicVolume ?? 1}},
  {id:"effects-volume", label:"Game effects volume", slider:{id:"effects-volume", value:o.effectsVolume ?? 1}}
];
export function sliderRows(rows) {
  return rows.some(row => row.slider) ? {sliders:rows.map(row=>row.slider ?? null)} : {};
}
