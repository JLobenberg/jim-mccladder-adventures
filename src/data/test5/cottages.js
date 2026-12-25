// Bottom-centre positions in tiles. Each furnishing has pixel size and solid footprint (width, depth).
const furniture = {
  "brewery-barrel": [24, 32, 1.25, 0.8],
  "brewery-hearth": [48, 48, 2.5, 0.8],
  "cottage-bed-teal": [32, 48, 1.5, 2.5],
  "cottage-kitchen-dresser": [48, 48, 2.5, 1],
  "cottage-recipe-table": [48, 32, 2.7, 1.4],
  "cottage-sacks-basket": [32, 24, 1.75, 1],
  "cottage-storage-chest": [32, 24, 1.75, 0.9],
  "cottage-wooden-chair": [16, 24, 0.85, 0.65],
  "home-bookcase": [32, 48, 2, 0.75],
  "home-copper-kettle": [16, 16, 0, 0],
  "home-knot-rug": [48, 32, 0, 0],
  "home-side-table": [32, 24, 1.75, 1],
  "home-theatrical-chair": [32, 40, 1.75, 1],
  "home-velvet-footstool": [16, 16, 0.75, 0.5],
  "shop-cellar-pump-sketch": [24, 24, 0, 0],
  "shop-damaged-brewing-pipe": [32, 40, 1.75, 1],
  "shop-iron-floor-plate": [16, 16, 0, 0],
  "shop-rejected-fittings": [32, 16, 0, 0],
  "shop-tool-rack": [32, 24, 0, 0],
  "shop-workbench": [64, 32, 3.75, 1.5],
  "cottage-recessed-window": [32,40,0,0]
};
export const recessedWindow = "cottage-recessed-window";
const homes = [
  {id:"dry_cottage_east", name:"Eastern Cottage", parent:"dry_village", x:38, y:26, style:"home", edge:1, items:[
    ["brewery-hearth", 4.5, 5.3],
    ["home-bookcase", 8, 4.6],
    [recessedWindow, 12, 3.9],
    ["cottage-kitchen-dresser", 16, 5.1],
    ["cottage-bed-teal", 20, 7.0],
    ["home-knot-rug", 15, 10.0],
    ["home-theatrical-chair", 16, 10.2],
    ["home-velvet-footstool", 16, 11.1],
    ["home-side-table", 18.1, 10.1],
    ["home-copper-kettle", 18.1, 9.35, 10.1],
    ["cottage-recipe-table", 8.0, 8.5],
    ["cottage-wooden-chair", 8, 10.0],
    ["cottage-storage-chest", 4.0, 10.5],
  ]},
  {id:"dry_workshop_ne", name:"Crooked Workshop", parent:"dry_village", x:34, y:14, style:"shop", edge:1, items:[
    ["shop-workbench", 5.5, 5.7],
    ["shop-tool-rack", 5.5, 3.7],
    ["shop-cellar-pump-sketch", 11.5, 3.8],
    ["shop-damaged-brewing-pipe", 19, 5.9],
    ["shop-iron-floor-plate", 19, 5.9],
    ["shop-workbench", 17.5, 9.8],
    ["shop-rejected-fittings", 17.5, 8.8, 9.8],
    ["brewery-barrel", 4.0, 9.8],
    ["brewery-barrel", 5.6, 10.0],
    ["cottage-storage-chest", 19.8, 12],
    ["cottage-wooden-chair", 8.2, 6.1],
  ]},
  {id:"dry_meadow_cottage", name:"Meadow Cottage", parent:"dry_arrival", x:6, y:7, style:"home", edge:3, items:[
    ["brewery-hearth", 6, 5.3],
    [recessedWindow, 11, 3.9],
    ["cottage-kitchen-dresser", 15, 5.1],
    ["cottage-bed-teal", 18.5, 7.3],
    ["cottage-recipe-table", 8, 8.7],
    ["cottage-wooden-chair", 8, 10.2],
    ["cottage-storage-chest", 5, 11.1],
    ["home-knot-rug", 16, 10.0],
    ["home-side-table", 17.9, 10.5],
  ]},
  {id:"dry_fields_cottage", name:"Common Fields Farmhouse", parent:"dry_fields", x:7, y:7, style:"home", edge:3, items:[
    ["cottage-kitchen-dresser", 7, 5.1],
    [recessedWindow, 12, 3.9],
    ["cottage-bed-teal", 18, 7.1],
    ["cottage-sacks-basket", 5.5, 8.0],
    ["cottage-recipe-table", 9.5, 8.9],
    ["cottage-wooden-chair", 9.5, 10.3],
    ["cottage-sacks-basket", 17, 11.0],
    ["brewery-barrel", 5.0, 11.6],
    ["cottage-storage-chest", 19, 11.5],
  ]},
  {id:"dry_forest_cabin", name:"Logging Camp Shelter", parent:"dry_forest", x:17, y:44, style:"shop", edge:3, items:[
    ["shop-workbench", 7.0, 5.7],
    ["shop-tool-rack", 7, 3.8],
    ["cottage-bed-teal", 18, 7.3],
    ["cottage-storage-chest", 16, 5.5],
    ["brewery-barrel", 5.2, 9.5],
    ["cottage-sacks-basket", 7.2, 10.2],
    ["cottage-wooden-chair", 8.2, 6.5],
    ["home-side-table", 17.0, 10.5],
    ["brewery-barrel", 19, 11.2],
  ]},
];
const residents = {
  dry_meadow_cottage: ["elder-woman","Cottager",10.5,8.5,[
    "See how the window faces the road? Mam could spot a neighbour coming and have the kettle on.",
    "If it was the rent man, she could be out the back just as quick."
  ]],
  dry_workshop_ne: ["tradesman","Fitter",15,9,[
    "We used to chalk a stroke on the bench for every sound hoop we sent out.",
    "See that gap? That’s where I’d rest me elbow. Cost me half a morning’s pay."
  ]],
  dry_fields_cottage: ["market-woman","Egg seller",13.5,8,[
    "We pack the eggs in oat straw and tuck a feather under the string.",
    "Means the basket’s to ride up front. Saves shouting ‘gently’ at the back of a cart."
  ]]
};

const url = id => id.startsWith("brewery-") ? "./assets/art-staging/environmental-batch-5/props/"+id+"-a.png" : "./assets/cottages/"+id+".png";
export function addCottages(world, characters) {
  for (const {id,name,parent,x,y,style,edge,items} of homes) {
    const east = id==="dry_cottage_east";
    // Keep the family visit and recipe interaction at centre. Enter on the right after introductions.
    world[parent].interactables.push({
      id, dialogue:id, prompt:"enter "+name, x:east?39:x, y:east?27.2:y+.45,
      w:east ? .75:1.5, d:.7, door:{room:id,x:12,y:12.5},
      ...(east ? {t5:true,revealWhen:"co_friends",when:{co_friends:true}} : {})
    });
    const room = world[id] = {
      ...furnishedRoom({id,name,parent,x,y,style,edge,items}, world[parent].musicPlaylist),
      townExits:world.dry_village.exits, worldSite:world.dry_tap.worldSite, lastRound:true, returnToSender:true,
      cast:world.dry_tap.cast, terrain:world.dry_tap.terrain
    };
    if(residents[id]){
      const [sheet,name,x,y,lines]=residents[id], character="villager-"+sheet;
      characters[character]=url(character);
      room.npcs.push({id:character,character,name,x,y,facing:"south",dialogue:character});
      room.conversations[character]={lines};
    }
  }
}

export function furnishedRoom({id,name,parent,x,y,style,edge=1,items}, musicPlaylist) {
  const room = {
    id, name, indoor:"cottage", quiet:true,
    musicPlaylist,
    bounds:{minX:0,minY:0,maxX:24,maxY:16}, playerStart:{x:12,y:12.5},
    enemies:[], props:[], obstacles:[], gates:[], triggers:[], targets:[],
    conversations:{}, npcs:[], interactables:[{id:"leave",dialogue:"leave",prompt:"leave "+name,x:12,y:15.45,w:2,d:.55,door:{room:parent,x,y:y+1.25}}],
    exits:[{id:"door",x:12,y:15.45,w:2,h:1.1,to:{room:parent,x,y:y+1.25}}],
    barriers:[{x:12,y:2,w:24,h:4}, ...[edge+1,47-edge].map(x=>({x:x/2,y:8,w:edge+1,h:16})),
      {x:5.5,y:15,w:11,h:2},{x:18.5,y:15,w:11,h:2}],
    cottage:{parent,x,y,edge,style,ground:[],standing:[]}
  };
  for(const [item,x,y,order] of items) {
    const [width,height,w,d]=furniture[item];
    if(w && d) room.barriers.push({x,y:y-d/2,w,h:d});
    const layer = w || order ? room.cottage.standing : room.cottage.ground;
    layer.push({id:item,url:url(item),size:[width,height],x,y,order});
  }
  return room;
}
