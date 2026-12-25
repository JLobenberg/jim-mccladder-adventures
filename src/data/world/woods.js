import { site, inspect } from "./sites.js";
import { playlists } from "../music.js";
import { prop } from "../dryValley.js";

// Paint connected trails as overlapping discs. Coordinates describe the
// centreline, so a diagonal never leaves a stair-step gap in the road.
export function trail(room, tile, radius, ...points) {
  const rows = room.terrain.rows.map(r => [...r]);
  for (let i = 0; i < points.length; i++) {
    const [a,b] = points[i-1] || points[i], [x,y] = points[i];
    const steps = Math.max(1, Math.ceil(Math.hypot(x-a,y-b)*2));
    for (let j = 0; j <= steps; j++) {
      const u = a+(x-a)*j/steps, v = b+(y-b)*j/steps;
      for (let r = Math.floor(v-radius); r <= v+radius; r++)
        for (let c = Math.floor(u-radius); c <= u+radius; c++)
          if (rows[r]?.[c] && Math.hypot(c+.5-u,r+.5-v) <= radius) rows[r][c] = tile;
    }
  }
  room.terrain.rows = rows.map(r => r.join(""));
}

export function rottenWoods() {
  const r = site("dry_forest",80,64,playlists.woods,{south:40,east:18,north:68},"south");
  const put = (...args) => r.props.push(prop(...args));
  const road = (...points) => trail(r,"d",1.65,...points);
  // A cart road, a loggers' circuit, and a much fainter mushroom trail.
  road([40,64],[40,55],[47,48],[47,40],[57,36],[63,28],[62,21],[68,18],[80,18]);
  road([40,55],[28,50],[17,49],[13,43],[15,34],[25,30],[35,34],[47,40]);
  road([68,18],[68,0]);
  trail(r,"p",.93,[15,34],[9,25],[14,15],[27,12],[35,16],[42,25],[52,26],[62,21]);
  trail(r,"p",.87,[35,34],[42,25]);
  trail(r,"p",.83,[57,36],[67,41],[72,49],[67,55]);
  trail(r,"d",5,[16,46],[21,46]);
  trail(r,"s",4.6,[28,11]);
  trail(r,"s",2,[70,18],[80,18]);

  // Irregular stands separate the loops. Leave the authored road surfaces clear.
  const trees = ["tree-woodland-a","tree-oak-b","tree-birch-a","tree-woodland-b","tree-willow-b"];
  for (const [cx,cy,rx,ry] of [
    [8,9,6,7],[20,23,7,6],[8,36,5,8],[8,54,6,8],[26,59,9,4],[31,42,8,5],
    [35,23,4,5],[45,10,9,8],[57,8,5,6],[53,31,5,3],[56,51,5,9],
    [69,59,8,3],[75,34,4,7],[74,8,3,6],[45,59,3,3]
  ]) {
    for (let y=cy-ry; y<=cy+ry; y+=3) for (let x=cx-rx; x<=cx+rx; x+=3) {
      if (x<3 || y<4 || y>61 || Math.hypot((x-cx)/rx,(y-cy)/ry)>1 || r.terrain.rows[y][x]!=="g") continue;
      const n = x*13+y*7;
      put(trees[n%5],x+(n%3)*.28,y+(n%4)*.2);
      if (n%2) put(n%7 ? "fern-a" : "rock-moss-small-a",x+1,y+1);
    }
  }
  put("fallen-log-a",36,59);
  inspect(r,prop("sign-a",37,53),"forest-fork","Timber Road","read the fingerpost",[
    {when:{nell_ledger:true},lines:["Six names on the post. The same six signed the dispatch ledger."]},
    {when:{co_knocking:true,nell_trail:false},lines:[
      "West · Logging camp and old shrine. East · Brewery carts to the Root Cellar.",
      {speaker:"Melvin",text:"Same mark as the fence. Six names on the back. All in different hands."},
      {speaker:"Mr. Farty Pants",text:"And Nell’s?"},
      {speaker:"Jim",text:"No. There’s a delivery slip under the nail."},
      "Nell’s last run diverted to Root Cellar. Dispatch ledger kept in Deep Vault.",
      {speaker:"Mr. Farty Pants",text:"She writes down every stop. Even my house, and I’ve never ordered a barrel."},
      {speaker:"Jim",text:"Then we want that ledger. Let’s see where she went next."}
    ],set:{nell_trail:true}},
    {lines:["West · Logging camp and old shrine. East · Brewery carts to the Root Cellar. No racing on the bend."]}]);
  // The logging camp's last delivery is still strapped to the cart.
  put("house-small-a",17,44);
  for (const [x,y] of [[11,49],[19,52],[19,53],[24,46],[26,45],[12,40],[21,42]]) put("fallen-log-a",x,y);
  for (const [x,y] of [[14,52],[24,42],[23,48],[28,46],[18,38]]) put("stump-a",x,y);
  inspect(r,prop("rock-small-a",21,45,"toppled-cart"),"forest-load","Delivery slip","check the load",[
    {lines:["Twelve oak staves. Eleven delivered. One put to very good use keeping this wheel on."],set:{forest_load:true}},
  ]);
  for (const [x,y] of [[12,21],[17,16],[24,15],[31,17],[36,19],[39,29],[46,23],[51,24],[54,28]]) {
    put("mushrooms-red-a",x,y); put("mushrooms-gold-a",x+1,y+.6); put("fern-b",x-1,y-.4);
  }
  for (const [x,y] of [[24,10],[26,8],[30,8],[32,10],[31,14],[25,14]]) put("rock-small-a",x,y,"celtic-pillar");
  inspect(r,prop("rock-large-a",28,10,"half-built-stone-wall"),"forest-shrine","Wayside shrine","read the carving",[
    {lines:["For the safe return of those who walk these roads. A smaller hand has added, ‘And the carts, please.’"],set:{forest_shrine:true}}]);
  for (const [x,y] of [[51,43],[59,39],[59,28],[67,31],[71,15],[71,21],[74,15],[74,21]]) put("rock-small-a",x,y,"barrel-pair");
  put("rock-large-a",65,26,"toppled-cart");
  put("stump-a",68,52);
  inspect(r,prop("sign-a",65,13),"forest-hatch","Old hoist","read the hoist sign",[
    {when:{root_done:true},lines:["The hoist now runs straight to the deep vault."]},
    {lines:["Hoist barred below. For the cellar stairs, follow the stone road east."]}]);
  r.pickups = [
    ["oak_stave",16,47],["pub_pretzel",28,12],["spiced_peat",10,23],["water",47,37],
    ["iron_band",67,55],["hops",70,19],["pub_pretzel",73,18]
  ].map(([kind,x,y],i)=>({id:"wood_find_"+i,kind,x,y}));
  for (const [name,group] of Object.entries({
    camp:[["shambler",20,49],["swarmer",24,50]],
    trail:[["swarmer",44,26],["swarmer",49,26]],
    road:[["brewhand",47,43],["swarmer",51,39]],
    carts:[["brewhand",62,25],["lobber",65,21],["swarmer",60,27]]
  })) {
    const pack = group.map(([kind,x,y],i)=>({id:name+i,kind,x,y}));
    r.enemies.push(...pack);
    r.triggers.push({id:name,whenDefeated:pack.map(e=>e.id),set:{["forest_"+name]:true}});
  }
  // The southeast spur bends south toward the stump and Iron Band.
  // This flock belongs to the party vignette, never to an encounter.
  r.rescuePocket = { x:69, y:45, radius:2.5,
    birds:[[63,44],[66,40],[72,41],[75,45],[73,50],[65,49]] };
  // The logging loop, well clear of the shrine, delivery cart and cellar.
  r.ordinary = {
    when: {},
    members: [
      { id: "loop-walker", kind: "shambler", drops: ["hops"] },
      { id: "loop-hen", kind: "chicken" }
    ],
    posts: [
      [[16, 34], [19, 32]],
      [[24, 30], [27, 31]],
      [[31, 32], [34, 34]]
    ]
  };
  return r;
}
