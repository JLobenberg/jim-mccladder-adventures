// Bake into the room texture once, keeping the canopy clear of Jim and the HUD.
import { cellHash } from "./terrain.js";

export function paintBridge(ctx, { x, y, width, depth }, water = true) {
  const left = (x-width/2)*16, top = y*16, span = 16*width, height = depth*16;
  const rect = (x,y,w,h,color) => { ctx.fillStyle = color; ctx.fillRect(x,y,w,h); };
  if (water) {
    rect(0,top-2,ctx.canvas.width,height+4,"#34452c");
    rect(0,top,ctx.canvas.width,height,"#28665e");
    rect(0,top+4,ctx.canvas.width,height-7,"#388685");
    for (let i=0; i<ctx.canvas.width; i++) {
      const n = cellHash(i, top);
      rect(i,top+n%height,2+n%7,1,n%3 ? "#479994" : "#80b8a0");
      rect(i,top-3,1,n%6,"#537238");
      rect(i,top+height-3,1,n%5,"#70933f");
    }
  }
  rect(left,top-3,span,height+6,"#392b21");
  for (let i=top-2; i<top+height+2; i+=6) {
    rect(left+1,i,span-2,5,"#996135");
    rect(left+1,i,span-2,1,"#cb9454");
    rect(left+8+i%17,i+3,13,1,"#7d482a");
    for (const edge of [left+4,left+span-6]) rect(edge,i+2,2,2,"#4e3526");
  }
  for (const edge of [left-3,left+span-2]) {
    rect(edge,top-5,5,height+8,"#412d22");
    rect(edge+1,top-5,2,height+8,"#af7640");
    for (const post of [top-5, top+height-2]) {
      rect(edge-1,post,7,7,"#412d22");
      rect(edge,post+1,5,4,"#dcab67");
    }
  }
}

export function paintEdges(ctx, room) {
  if (room.bridge) paintBridge(ctx, room.bridge);
  for (const { side, start, end } of room.edges || []) {
    const horizontal = side === "north" || side === "south";
    const outside = side === "south" || side === "east";
    const size = horizontal ? ctx.canvas.height : ctx.canvas.width;
    ctx.save();
    if (horizontal) ctx.transform(1,0,0,outside ? -1 : 1,0,outside ? size : 0);
    else ctx.transform(0,1,outside ? -1 : 1,0,outside ? size : 0,0);
    const a = start*16, b = end*16;
    ctx.beginPath(); ctx.rect(a,0,b-a,32); ctx.clip();
    ctx.fillStyle = "#163a29"; ctx.fillRect(a,0,b-a,15);
    for (let i=a+6; i<b+10; i+=18) {
      const seed = cellHash(i, size);
      const base = 18 + seed%6;
      ctx.fillStyle = "#233624"; ctx.fillRect(i-3,6,6,base-5);
      ctx.fillStyle = "#76502a"; ctx.fillRect(i-2,6,3,base-6);
      // Layer little clusters of leaves over a dark, scalloped silhouette.
      for (const [dx, dy, r, color] of [[0,0,12,"#183a25"],[-5,1,7,"#21502d"],[5,3,7,"#326532"],
        [0,-2,10,"#347436"],[-5,-3,6,"#498b3e"],[4,-6,5,"#599443"],[-6,-6,3,"#82ae49"]]) {
        ctx.fillStyle = color;
        for (let j=-r; j<=r; j++) {
          const half = Math.floor(Math.sqrt(r*r-j*j)) + cellHash(i,j)%2;
          ctx.fillRect(i+dx-half,base-10+dy+j,half*2+1,1);
        }
      }
    }
    ctx.restore();
  }
}

// Trees along the impassable fringe share one ground texture. Keep their crowns
// inside the same road cutouts as the hedge, including at the corners.
export function paintTreeline(ctx, room, trees) {
  const { width, height } = ctx.canvas;
  for (const { side, start, end } of room.edges) {
    const horizontal = side === "north" || side === "south";
    const a = start * 16, b = end * 16;
    ctx.save();
    ctx.beginPath();
    if (horizontal) ctx.rect(a, 0, b-a, height);
    else ctx.rect(0, a, width, b-a);
    ctx.clip();
    for (let i = a + 16; i <= b - 16; ) {
      const seed = cellHash(i, a + (horizontal ? 43 : 17));
      const tree = trees[seed % trees.length];
      const w = 30 + (seed >>> 8) % 9, h = Math.round(w * 4/3);
      const inset = 4 + (seed >>> 16) % 7;
      const x = horizontal ? i : side === "west" ? inset : width-inset;
      const y = horizontal ? side === "north" ? 26+inset : height+h-14-inset : i+Math.floor(h/2);
      if (tree) {
        ctx.drawImage(tree, x-Math.floor(w/2), y-h, w, h);
      }
      i += 19 + seed%12;
    }
    ctx.restore();
  }
}
