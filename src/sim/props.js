// Props: placements in a room + definitions from asset manifests -> collision boxes.
// Pure data transforms (no files, no DOM). Art never decides collision: the
// footprint declared in the manifest does (see docs/ENVIRONMENT_SPEC.md).
//
// A placement is { id, x, y } where (x, y) is the ANCHOR: the middle of the south
// edge of the prop's footprint. The footprint extends north (-y) by `d` and
// +-w/2 sideways, so its centre is (x, y - d/2).

// Turn a manifest ({ props: [...] } / { buildings: [...] } / an array) into { id: def }.
export function indexDefs(manifest, category, baseUrl = ".") {
  const list = Array.isArray(manifest) ? manifest : (manifest && manifest[category]) || [];
  const out = {};
  for (const e of list) {
    out[e.id] = { ...e, category, url: `${baseUrl}/${category}/${e.file}` };
  }
  return out;
}

function defFor(room, propDefs, placement) {
  const def = propDefs[placement.id];
  if (!def) throw new Error(`room "${room.id}": unknown prop id "${placement.id}"`);
  return def;
}

// Several placements reuse a small rock or fence definition for a wider sprite.
const artFootprints = {
  "cellar-door-arched-a": { w: 3, d: 1 },
  treasure: { w: 2, d: 0.9 },
  "barrel-pair": { w: 2.5, d: 0.9 },
  "toppled-cart": { w: 2.75, d: 0.9 },
  "fermentation-vat": { w: 2.5, d: 1.25 },
  "half-built-stone-wall": { w: 2, d: 1 },
  "stump-with-key": { w: 1.5, d: 0.75 },
  "jammed-fence-latch": { w: 1.5, d: 1 },
  "brewery-lever": { w: 1.5, d: 1 },
  "brewery-crank": { w: 1.5, d: 1 },
  "brewery-bolt": { w: 1.5, d: 1 },
  "brewery-wheel": { w: 1.5, d: 1 }
};

export function buildColliders(room, propDefs) {
  const out = [];
  (room.props || []).forEach((p, i) => {
    const def = defFor(room, propDefs, p);
    if (!def.blocks) return;
    const { w, d } = artFootprints[p.art] || def.footprint;
    out.push({ id: `${p.id}#${i}`, kind: def.category, x: p.x, y: p.y - d / 2, w, h: d });
  });
  return out;
}

// Door triggers (buildings): rectangles just in front of the door. Nothing uses
// them yet; they exist so room transitions can be added without touching art.
export function buildTriggers(room, propDefs) {
  const out = [];
  (room.props || []).forEach((p, i) => {
    const def = defFor(room, propDefs, p);
    for (const door of def.doors || []) {
      out.push({
        id: `${p.id}#${i}:${door.id}`, target: door.target,
        x: p.x + (door.x || 0), y: p.y + door.d / 2, w: door.w, h: door.d
      });
    }
  });
  return out;
}
