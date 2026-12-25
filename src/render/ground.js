import { decodeFloorImage, decodeImage } from "../areaLoad.js";
import {paintMasonry} from "./freight.js";
import { paintHill } from "./kilderkin.js";
import { grassRow, isCellar, cellarTile, wooded, surfaceGrid } from "./environment.js";
import { paintInterior } from "./interior.js";
import { paintEdges, paintTreeline } from "./valleyEdges.js";
// Ground: the whole room's terrain is painted once onto a canvas (16 px per tile),
// then shown as one textured plane. Falls back to flat green if no atlas is available.
import * as THREE from "three";
import { neighbourMask, tileFor, cellHash } from "./terrain.js";

const TILE = 16;

// The woodland and meadow edges differ. Lift only the road pixels from
// the supplied transition masks, keeping the native woodland underneath.
function woodlandRoads(atlas) {
  const sheet = document.createElement("canvas");
  sheet.width = atlas.width;
  sheet.height = atlas.height;
  const ctx = sheet.getContext("2d");
  ctx.drawImage(atlas, 0, 0);
  const pixels = ctx.getImageData(0, 0, sheet.width, sheet.height);
  const rgba = new Uint32Array(pixels.data.buffer);
  const grass = new Set();
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE * 4; x++) grass.add(rgba[y * sheet.width + x]);
  for (let i = TILE * sheet.width; i < rgba.length; i++) if (grass.has(rgba[i])) rgba[i] = 0;
  ctx.putImageData(pixels, 0, 0);
  return sheet;
}

export function createGround(room, terrainDef, atlasUrl, propDefs, env, art) {
  const { bounds } = room;
  const w = bounds.maxX - bounds.minX;
  const h = bounds.maxY - bounds.minY;

  const canvas = document.createElement("canvas");
  canvas.width = w * TILE;
  canvas.height = h * TILE;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#5aa05a"; // shown until the atlas has loaded
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.colorSpace = THREE.SRGBColorSpace;

  let ready = Promise.resolve();
  if(room.plan) {
    ctx.fillStyle="#111217";
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ready = paintMasonry(ctx,room.plan,env.underworks).then(()=>{texture.needsUpdate=true;});
  } else if (room.hill) {
    ready = paintHill(ctx,room).then(()=>{texture.needsUpdate=true;});
  } else if (room.cottage) {
    ready = paintCottage(ctx,room.cottage).then(()=>{texture.needsUpdate=true;});
  } else if (room.indoor) {
    paintInterior(ctx, room.indoor);
    texture.needsUpdate = true;
  } else if (room.terrain && terrainDef && atlasUrl) {
    const grid = surfaceGrid(room);
    const cellar = isCellar(room);
    const load = (url, required = false) => {
      const image = new Image();
      image.src = url;
      return required ? decodeFloorImage(image) : decodeImage(image, 4000);
    };
    const forest = wooded(room.id);
    const decals = cellar ? env.spills : forest ? [] : env.blooms;
    const extras = [cellar ? null : env.grass, room.bridge ? env.paving : null, ...decals, ...(room.ruts ? env.ruts : [])];
    ready = Promise.all([
      load(cellar ? env.floorUrl : atlasUrl, true),
      room.tradePlaza ? load("./assets/trade-town/tiles/trade-town-plaza-atlas.png",true) : null,
      room.tradePlaza ? load("./assets/trade-town/tiles/trade-town-flooring-atlas.png").catch(() => null) : null,
      ...extras.map((url) => url && load(url).catch(() => null))
    ]).then(([img, setts, floor, grass, paving, ...marks]) => {
      const ruts = marks.splice(decals.length);
      const roads = forest && grass && woodlandRoads(img);
      for (let y = 0; y < grid.h; y++) {
        for (let x = 0; x < grid.w; x++) {
          const stamp = (source, col, row) =>
            ctx.drawImage(source, col * TILE, row * TILE, TILE, TILE, x * TILE, y * TILE, TILE, TILE);
          const seed = cellHash(x, y);
          if (cellar) {
            stamp(img, ...cellarTile(env.floor, x, y));
            if (y > 5 && y < 22 && seed % 53 === 0) {
              const mark = marks[2];
              if (mark) stamp(mark, 0, 0);
            }
            // Place spilled beer by equipment, outside the pickup trail.
            if (y === 11 && (x === 9 || x === 31) && marks[0]) stamp(marks[0], 0, 0);
            if (y === 14 && x === 20 && marks[1]) stamp(marks[1], 0, 0);
            continue;
          }
          const name = grid.cells[y][x];
          const mask = paving && name === "dirt" && neighbourMask(grid, x, y, "stone");
          const { col, row } = tileFor(grid, x, y, terrainDef);
          if (room.wayroad && y>=20 && y<=25) {
            ctx.fillStyle=["#223437","#223b41","#26474a","#26474a","#223b41","#223437"][y-20];
            ctx.fillRect(x*TILE,y*TILE,TILE,TILE);
            ctx.fillStyle="#456266";ctx.fillRect(x*TILE+seed%9,y*TILE+seed%14,3+seed%6,1);
          } else if (setts && y>=77 && y<83 && (x<53 || x>=59)) paintRiverTile(ctx,x,y,seed);
          else if (setts && name==="stone") {
            if (!floor || (y>=77 && y<83)) stamp(setts,seed%4,0);
            else paintMarketTile(stamp, grid.cells, floor, x, y, seed);
          }
          else if (mask) stamp(paving, mask % 4, Math.floor(mask / 4));
          else if (name === "grass" && grass && (!row || roads)) {
            const family = grassRow(room.id, x, y);
            stamp(grass, seed % 4, family);
            if (row) stamp(roads, col, row);
            else if (!forest && seed % 17 === 0) {
              const mark = marks[seed % marks.length];
              if (mark) stamp(mark, 0, 0);
            }
          } else stamp(img, col, row);
        }
      }
      room.ruts?.forEach(([x,y], i) => {
        const track = ruts[i % ruts.length];
        if (track) ctx.drawImage(track, x * TILE, y * TILE);
      });
      if (setts) paintScaleCourt(ctx);
      paintEdges(ctx, room);
      art?.ground(ctx, grid);
      if (room.edges && art?.trees) paintTreeline(ctx, room, art.trees);
      art?.portal?.(ctx);
      texture.needsUpdate = true;
      if (room.edges && !art?.trees) {
        const trees = ["valley-oak", "valley-alder"].map((id) => {
          const tree = new Image();
          tree.src = propDefs[id].url;
          return tree.decode().then(
            () => tree,
            () => null
          );
        });
        Promise.all(trees).then((images) => {
          paintTreeline(ctx, room, images);
          texture.needsUpdate = true;
        });
      }
    });
  }

  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: texture }));
  mesh.rotation.x = -Math.PI / 2; // lay flat; image top = north
  mesh.position.set(bounds.minX + w / 2, 0, bounds.minY + h / 2);
  mesh.renderOrder = 0;
  return {mesh, ready};
}

// Ordered floor repeats, masonry and flat decorations share the one room texture.
async function paintCottage(ctx,{style,edge,ground}) {
  const wall = style==="shop" ? "stone" : "limewash";
  const load = url => {
    const image = new Image();
    image.src=url;
    return decodeImage(image);
  };
  const [floor,back,side,cap,base,sill,...decals] = await Promise.all([
    ...[style==="shop"?"slate-floor-repeat":"oak-floor-repeat",wall+"-rear-wall-repeat",
      wall+"-wall-cap-v",wall+"-wall-cap-h",wall+"-wall-base-south"]
      .map(id=>load("./assets/cottages/cottage-"+id+".png")),
    load("./assets/cottages/"+style+"-entry-threshold.png"),...ground.map(d=>load(d.url))
  ]);
  ctx.fillStyle="#201915";
  ctx.fillRect(0,0,384,256);
  ctx.save();
  ctx.beginPath();
  ctx.rect(edge*16,16,384-edge*32,240);
  ctx.clip();
  ctx.fillStyle=ctx.createPattern(floor,"repeat");
  ctx.fillRect(0,64,384,192);
  for(let x=edge*16;x<384;x+=80) ctx.drawImage(back,x,16);
  for(let y=64;y<224;y+=16) for(const x of [edge,23-edge]) ctx.drawImage(side,x*16,y);
  for(let x=edge;x<24-edge;x++) if(x!==11 && x!==12){
    ctx.drawImage(cap,x*16,224);
    ctx.drawImage(base,x*16,240);
  }
  ctx.drawImage(sill,176,240);
  ground.forEach(({x,y},i)=>ctx.drawImage(decals[i],Math.round(x*16)-decals[i].width/2,Math.round(y*16)-decals[i].height));
  ctx.restore();
}

function paintRiverTile(ctx,x,y,seed) {
  const px=x*TILE, py=y*TILE;
  ctx.fillStyle=["#263f46","#315457","#396163","#396163","#315457","#263f46"][y-77];
  ctx.fillRect(px,py,TILE,TILE);
  ctx.fillStyle="#62847b";
  ctx.fillRect(px+seed%7,py+3+seed%10,3+seed%6,1);
  const edge = y===77 ? py : y===82 ? py+12 : null;
  if(edge!==null || x===52 || x===59) {
    const rail=x===52 ? px+10 : x===59 ? px : null;
    ctx.fillStyle="#463c39";
    if(rail!==null) ctx.fillRect(rail,py,6,16);
    if(edge!==null) ctx.fillRect(px,edge,16,4);
    ctx.fillStyle="#aa987b";
    if(rail!==null) ctx.fillRect(rail+1,py,4,15);
    if(edge!==null) ctx.fillRect(px,edge,15,2);
  }
}

// Inlaid stone ring and two stepped courses under the brass scales.
// Draw once at terrain resolution, keeping the cobbles visible between bands.
function paintScaleCourt(ctx) {
  const band=(r,dy,color,thickness=r) => {
    ctx.fillStyle=color;
    for(let y=-r;y<r;y++) {
      const width=Math.min(r,Math.round(r*1.42)-Math.abs(y));
      const edge=Math.min(width,Math.abs(y)>=r-thickness?width:thickness);
      ctx.fillRect(896-width,705+y+dy,edge,1);
      ctx.fillRect(896+width-edge,705+y+dy,edge,1);
    }
  };
  band(64,0,"#443d36",6); band(63,0,"#c49b65",3);
  band(53,0,"#4a4339",2);
  for (const [r,y] of [[31,5],[27,2]]) {
    band(r,y,"#392e28"); band(r,y-3,"#907c60");
    band(r-1,y-3,"#e0bd80",2); band(r-4,y-3,"#605441");
  }
}

// Atlas rows 0–2 are opaque paving, rows 3–4 are compass-ordered trims.
const aprons = [[25,17],[78,17],[66,29],[91,29],[54,36]];
const edges = [[0,-1],[1,0],[0,1],[-1,0]];
function paintMarketTile(stamp, cells, floor, x, y, seed) {
  const brick = aprons.find(([a,b]) => x>=a && x<a+4 && y>=b && y<b+2);
  const inset = Math.max(0,40-y,y-49);
  const market = y>=37 && y<53 && x>=45+inset && x<67-inset;
  stamp(floor, seed%4, brick ? 2 : market ? 0 : 1);
  if (brick) {
    if (y===brick[1]+1 && cells[y+1][x]==="stone") stamp(floor,2,3);
  } else if (y<73 && seed%3===0) {
    const side = edges.findIndex(([dx,dy]) => ["grass","dirt"].includes(cells[y+dy]?.[x+dx]));
    if (side>=0) stamp(floor,side,4);
  }
}
