// Saved openings keep their original maps and share the first-fight controller.
export const PRISON = "prison_block";
export const WICKS = "wild_wicks";
export const isAwakening = id => id === "wild_halls" || id === WICKS || id === PRISON;
