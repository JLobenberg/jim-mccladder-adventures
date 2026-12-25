import { counters } from "../../sim/market.js";
// Standalone development registry. No portals or flags in the story world.
import { playlists } from "../music.js";
import { furnishedRoom, recessedWindow } from "../test5/cottages.js";

const jack = text => ({speaker:"Jim",text});
const premises = [
  {key:"beer",name:"Beer Guild",x:27,y:17,role:"Greta · Cellar brewer",sheet:"market-woman",
    lines:["Try our Märzen. Brewed in March, kept cold all summer. First glass goes to the guest.",
      jack("In Ireland we give the guest the better beer. Irish beer."),"Then bring a cask. We’ll taste them blind. You can keep your eyes open."],
    record:"Cellar slate · Turn the ice. Rinse each glass cold. Leave room for two fingers of foam.",
    items:[["brewery-hearth",5,5.3],["brewery-barrel",17,6],["brewery-barrel",18.6,6],["cottage-recipe-table",7,10]]},
  {key:"weights",name:"Weighhouse",x:56,y:36,role:"Nora · Weigh clerk",sheet:"elder-woman",
    lines:["Watch the beam. Thirty pounds with the sack. Two for the sacking.",{text:"What goes in the public book?",choices:[
      {text:"Twenty-eight.",lines:["Right. Now call it loud enough for the carter to hear."]},
      {text:"Thirty.",lines:["Only if you’re planning to grind the sack into flour."]}]}],
    record:"Public tally · Rye, 28 lb. Sack returned. Both parties saw the beam settle.",
    items:[["home-bookcase",6,5],["shop-workbench",17,9],["cottage-sacks-basket",6,10],["cottage-storage-chest",18,5]]},
  {key:"spirits",name:"Spirits Guild",x:80,y:17,role:"Klaus · Cask keeper",sheet:"tradesman",
    lines:["Smell the pear? Same orchard, two casks. The older one smells of baked fruit.",
      "Write the grower and the filling date on both ends. A barrel rolls, a label falls off."],
    record:"Cooper’s book · Pear spirit. Two fills a year apart. Keep a sample of each.",
    items:[["home-bookcase",17,5],["brewery-barrel",5,6],["brewery-barrel",6.5,6],["brewery-barrel",8,6],["home-side-table",18,10]]},
  {key:"provisions",name:"General Goods",x:49,y:36,role:"Bríd · Grocer",sheet:"elder-woman",
    lines:["Provisions at the bench. If you’re taking the hill road, take water twice."],
    items:[["cottage-kitchen-dresser",5,5],["cottage-sacks-basket",8,6],["cottage-storage-chest",18,6]]},
  {key:"fittings",name:"Fittings",x:63,y:36,role:"Otto · Tinker",sheet:"tradesman",
    lines:["Band for a cask, tap for a barrel, stitching for your pack. Try the bench."],
    items:[["shop-tool-rack",6,3.8],["shop-damaged-brewing-pipe",6,6],["shop-cellar-pump-sketch",17,3.8],["shop-workbench",18,7]]},
  {key:"pub",name:"Taproom",x:43,y:45,role:"Lotte · Innkeeper",sheet:"market-woman",
    lines:["When the weighhouse shuts, the shouting moves here. At least here it’s set to music."],
    items:[["brewery-hearth",5,5.4],["brewery-barrel",17,6],["cottage-recipe-table",18,10],["cottage-wooden-chair",18,11.5]]},
  {key:"malt",name:"Brew Supplies",x:32,y:29,role:"Seán · Hop factor",sheet:"tradesman",
    lines:["Rub a cone between your palms. If it smells of hay, I’ll take the whole sack back."],
    items:[["cottage-sacks-basket",5,6],["cottage-sacks-basket",7,6],["brewery-barrel",16,6],["cottage-kitchen-dresser",19,5]]},
  {key:"lane",name:"Loom Lane",x:16,y:41,role:"Elsa · Weaver",sheet:"elder-woman",
    lines:["I weave a blue thread through every flour sack. When one turns up as a pillowcase, I know."],
    items:[["cottage-bed-teal",6,7],["home-knot-rug",12,10],["home-theatrical-chair",17,9],["home-bookcase",17,5]]},
  {key:"court",name:"Coopers’ Court",x:40,y:67,role:"Róisín · Cooper",sheet:"market-woman",
    lines:["We leave a saucer of milk by the staves for the kobold. Never seen him.", "The cat’s put on a fair bit of weight, mind."],
    items:[["cottage-bed-teal",18,7],["brewery-barrel",5,7],["home-side-table",8,9],["home-copper-kettle",8,8.25,9],["brewery-hearth",7,5.2]]}
];

const facades = {beer:"beer-guild",weights:"weighhouse",spirits:"spirits-guild",
  provisions:"general-goods",fittings:"fittings",pub:"taproom",malt:"brew-supplies",
  lane:"loom-house",court:"cooper-house"};
const elder="elder-woman", trader="tradesman", seller="market-woman";
const barrels="brewery-barrel", fire="brewery-hearth", books="home-bookcase", bed="cottage-bed-teal",
  chest="cottage-storage-chest", bench="shop-workbench", sacks="cottage-sacks-basket",
  rug="home-knot-rug", chair="cottage-wooden-chair", table="cottage-recipe-table";
function house(key,name,x,y,front,role,sheet,line,items,record) {
  premises.push({key,name,x,y,front,role,sheet,lines:[line],items,record});
}
// Brewers’ Row and Guild Walk
house("kiln","Malt Kiln",17,29,"brew-supplies","Finn · Kilner",trader,
  "Try a grain. If it crunches like toast, the malt’s ready. If it crunches like gravel, that’s the yard.",
  [[fire,5,6],[fire,18,6],[sacks,17,10],[sacks,19,10]]);
house("yeast","Barm House",41,17,"cooper-house","Hilda · Brewer",elder,
  "I lend the baker yeast in a little brown pot. Comes home under a warm loaf.",
  [[barrels,6,6],[barrels,8,6],[table,17,8],[chair,17,9.5],[bed,5,11]]);
house("archive","Town Archive",68,29,"loom-house","Anselm · Archivist",trader,
  "We keep the old street names in the margin. Otherwise half the town would have been born nowhere.",
  [[books,5,5],[books,7,5],[books,17,5],[books,19,5],[chest,17,10]],
  "Street index · Loom Lane. See also Weavers’ Quarter. For the old toll books ask at the bridge.");
house("guild","Carters’ Hall",93,29,"fittings","Maeve · Carter",seller,
  "First cart over the bridge checks the stones. Last cart lights the lamp. Same poor devil most days.",
  [[bench,6,6],["shop-tool-rack",6,3.9],[table,17,9],[chair,17,10.6]],
  "Chalk rota · Empty carts wait on the east side. Give the flour wagons room.");
house("coach","Old Coach House",56,15,"taproom","Dieter · Ostler",trader,
  "Ireland? Aye, and after that shall I hitch up the moon? You’ve been reading fairy tales.",
  [[sacks,5,6],[sacks,7,6],[chest,17,5],[bed,18,11],[rug,12,11]]);
// Loom Lane
house("cloth","Canvas Works",29,41,"general-goods","Una · Tailor",seller,
  "Double seams down the sides. The cellar lads carry more on their aprons than most folk carry in a sack.",
  [[rug,12,11],[chest,5,6],[chest,7,6],[bench,18,8]]);
house("dyer","Dyer’s House",10,55,"cooper-house","Klara · Dyer",elder,
  "See the red thread round the door latch? It means don’t come in wearing white.",
  [[bed,6,7],[barrels,18,6],[barrels,16,6],[fire,5,11],[rug,17,10]]);
house("mender","Mender’s Loft",24,55,"loom-house","Oisín · Mender",trader,
  "I patch the awnings at dawn. By breakfast I can tell which stall sells hot pies by the smell of the cloth.",
  [[bed,18,7],[rug,12,11],[table,6,8],[chair,6,9.6],[books,5,5]]);
house("bakery","Bakehouse",69,45,"general-goods","Agnes · Baker",seller,
  "Little twists for market day. A carter can eat one with a finger still through the reins.",
  [[fire,5,6],[sacks,8,6],[table,18,8],[sacks,17,11]]);
// Freight Exchange
house("records","Freight Office",85,41,"loom-house","Fritz · Clerk",trader,
  "I read the weight back to the driver. He reads me the destination. Between us we catch most of the blots.",
  [[books,6,5],[bench,17,8],[chair,17,9.5],[books,18,5]],
  "Dispatch book · Three bolts of canvas for the coach house. Collect the patched awnings on return.");
house("warehouse","Warehouse",99,41,"brew-supplies","Niamh · Porter",seller,
  "We stack grain on boards. A dry floor today says nothing about tomorrow’s river.",
  [[sacks,5,7],[sacks,7,7],[sacks,9,7],[chest,17,10],[barrels,18,6],[barrels,16,6]]);
house("scales","Scale Repair",85,55,"fittings","Gert · Mechanic",trader,
  "A good beam swings freely. Even a bit of string caught at the pivot can cost a baker his breakfast.",
  [[bench,6,8],["shop-tool-rack",6,3.9],["shop-damaged-brewing-pipe",18,7],[chest,17,11]]);
house("porter","Porter’s Rest",99,55,"cooper-house","Edda · Porter",elder,
  "My father counted carts to get to sleep. Trouble was, he’d wake up to count them back.",
  [[bed,6,7],[bed,18,7],[rug,12,10],[table,17,11],[chair,15,11]]);
// Coopers’ Court and quay
house("cellar","Bridge Cellar",68,67,"taproom","Conor · Cellarman",trader,
  "Stout for the walk. Water for the morning. Trust me, you’ll be glad you bought both.",
  [[barrels,5,6],[barrels,7,6],[barrels,9,6],[fire,18,6],[table,18,11]]);
house("toll","Quay Office",92,67,"loom-house","Ida · Toll keeper",elder,
  "The river gave us a new high-water mark last spring. I had to stand on the desk to draw it.",
  [[books,6,5],[bench,18,9],[chest,6,10],[chair,18,10.5]],
  "Bridge book · Before sunrise, one bell for a laden wagon, two for a loose horse.");

export function buildTown(characters, { commerce = false } = {}) {
  const rows = Array.from({length:88},()=>Array(112).fill("g"));
  function pave(x,y,w,h,tile="s") {
    for (let i=y;i<y+h;i++) rows[i].fill(tile,x,x+w);
  }
  // Keep the cart routes broad, with narrower bends into the side courts.
  for(const [x,y,w] of [[14,17,80],[14,29,82],[6,41,34],[77,41,29],
    [7,55,37],[69,55,36],[32,67,67]]) pave(x,y,w,3,"p");
  for(const [x,y,h] of [[12,40,36],[21,17,26],[36,17,49],[74,17,51],
    [89,29,47],[103,41,17],[47,17,15],[63,20,12],[47,53,17],[66,54,16]])
    pave(x,y,3,h,"p");
  for(let i=0;i<12;i++){
    pave(22+Math.floor(i/3),43+i,3,1,"p");
    pave(82-Math.floor(i/3),43+i,3,1,"p");
  }
  // Flared corners give carts room to enter the plaza from the side streets.
  for(let y=36;y<54;y++) {
    const inset=Math.max(0,40-y,y-49);
    pave(44+inset,y,24-2*inset,1);
  }
  pave(34,45,12,3,"p"); pave(66,45,13,3,"p");
  pave(42,54,28,2,"p");
  for(const x of [36,74]) {
    pave(x,32,3,9,"g"); pave(x+(x===36?-3:3),32,3,9,"p");
    pave(x-3,39,9,2,"p");
  }
  pave(53,8,6,80);
  pave(77,39,26,6,"d");
  pave(80,54,23,5,"d");
  pave(6,73,100,4);
  for(const {x,y} of premises) pave(x-2,y,4,3);
  const square = {id:"trade_square",name:"Trade Town",bounds:{minX:0,minY:0,maxX:112,maxY:88},
    tradePlaza:true,playerStart:{x:56,y:85},musicPlaylist:playlists.tradeTown,quiet:true,
    terrain:{legend:{g:"grass",d:"dirt",p:"path",s:"stone"}, rows:rows.map(r=>r.join(""))},
    enemies:[],props:[],obstacles:[],barriers:[],standing:[],signs:[],gates:[],triggers:[],targets:[],
    npcs:[],interactables:[],conversations:{},exits:[]};
  const world = {[square.id]:square};
  function person(room,name,sheet,x,y,lines) {
    const character="villager-"+sheet, id=room.id+"_"+sheet+"_"+x;
    characters[character]="./assets/cottages/"+character+".png";
    room.npcs.push({id,name,character,x,y,facing:"south",dialogue:id});
    room.conversations[id]={lines};
  }
  function record(room,name,x,y,text) {
    const id=room.id+"_notice_"+x+"_"+y;
    room.interactables.push({id,name,x,y,w:1.2,d:.7,prompt:"read "+name,dialogue:id});
    room.conversations[id]={lines:[text]};
  }
  function place(file,x,y,size,w,h) {
    square.standing.push({id:file,url:"./assets/"+file+".png",x,y,size});
    if(w) square.barriers.push({x,y:y-h/2,w,h});
  }
  const batch="art-staging/environmental-batch-5/";
  for(const site of premises) {
    const {key,name,x,y,role,sheet,lines,record:note}=site;
    const id="trade_"+key, front=site.front??facades[key];
    const home=["loom-house","cooper-house","taproom"].includes(front);
    const shop=Object.hasOwn(counters,key);
    const [w,h]=key==="weights"?[6,7]:[4,5];
    place("trade-town/buildings/trade-"+front,x,y,[16*w,16*h],w,h);
    square.signs.push({x,y:y-1,name});
    square.interactables.push({id,x,y:y+.45,w:1.6,d:.7,door:{room:id,x:12,y:12.5},dialogue:id,prompt:"enter "+name});
    const items=[...site.items,[recessedWindow,12,3.9]];
    if(shop) {
      items.push(["shop-workbench",8,10]);
      if(key==="fittings") items.push(["shop-rejected-fittings",8,9,10]);
      if(key==="pub") items.push(["home-copper-kettle",8,9,10]);
    }
    if(note) items.push(["cottage-recipe-table",12,6]);
    const room=world[id]=furnishedRoom({id,name,parent:square.id,x,y,style:home||key==="pub"?"home":"shop",items},key==="pub" ? playlists.tavern : playlists.tradeTown);
    if(key==="weights") Object.assign(room.cottage.standing.find(i=>i.id===bench),
      {url:"./assets/trade-town/props/trade-weighhouse-counter.png",size:[64,56]});
    if(key==="bakery") room.cottage.standing.push({id:"bread",url:"./assets/trade-town/props/trade-bread-display.png",size:[32,16],x:8,y:9.2,order:10});
    person(room,role,sheet,12,9,lines);
    if(shop) room.signs=[{x:8,y:10,name:"Trade"}];
    if(note) record(room,"ledger",12,6,note);
    if(shop) room.interactables.push({id:"counter",x:8,y:10,w:3.75,d:1.5,prompt:"trade · "+name,device:{market:key}});
  }
  if (commerce) {
    const addTradeLine = (key, text) => {
      const room = world["trade_" + key];
      room.conversations[room.npcs[0].dialogue].lines.push(text);
    };
    addTradeLine("malt", "I keep hops and yeast at my stall on the southeast side of the square. Finn fires the kiln up on Brewers’ Row if you need peat.");
    addTradeLine("bakery", "Máire takes the morning bake to the square. She sends me back an empty tray and calls that a stock report.");
  }
  const kit="trade-town/props/trade-";
  function board(x,y,name,text) {
    place(kit+"market-board",x,y,[16,24],.8,.5);
    record(square,name,x,y,text);
    square.signs.push({x,y,name});
  }
  place(kit+"balance-scale",56,45,[48,40]);
  square.barriers.push({x:56,y:44.1,w:3.75,h:3.75});
  for (const x of [44,68]) for(const y of [38,52])
    square.props.push({id:"tree-oak-a",x,y});
  for (const x of [51,61]) for(const y of [36,53,58])
    square.props.push({id:"bush-flowering-a",x,y});
  square.conversations.trade_arrival={lines:[jack("Wooooow... would ye look at the size of this place!")]};
  board(53,49,"Market Square","North · Public scales. Northwest · Brewers’ Row. Northeast · Guild Walk. West · Weavers. East · Freight. South · Coopers and bridge.");
  if (commerce) {
    square.conversations.trade_square_notice_53_49.lines.push(
      "Market counters · Kiln malt and provisions at the north stalls. Fittings and baked goods in the middle. Canvas and brew supplies at the south stalls.",
      "Open a counter to buy supplies or sell items from your pack. The Taproom and Bridge Cellar have their own counters."
    );
  }
  board(27,30,"Brewers’ Row","North for the Beer Guild. East past the barm house for coaches. West for kiln malt.");
  board(80,30,"Guild Walk","North for spirits. West for the archive. East for the carters.");
  board(21,47,"Weavers’ Quarter","Canvas and looms to the north. Repairs, dyes and hot bread to the south.");
  board(92,47,"Freight Exchange","North for dispatch and stores. Southwest for beam repairs. Weigh goods in the square first.");
  board(48,69,"Coopers’ Court","Casks to the west. Bridge Cellar to the east. Take the quay for tolls.");
  board(52,76,"River Quay","Cross south for the approach road. This town trial ends at the far bank.");
  // Open-air counters use the same stock, prices and sell rules as their shops.
  for(const [y,left,right] of [[41,"kiln","provisions"],[46,"fittings","bakery"],[51,"cloth",commerce ? "malt" : "pub"]]) {
    const west=y===46?49:50, east=y===46?63:62;
    place(kit+"market-stall-green",west,y,[64,48],3.75,1.5);
    if(y===46) place("cottages/shop-rejected-fittings",west,y-.8,[32,16]);
    else place(y===41?"cottages/cottage-sacks-basket":"cottages/cottage-storage-chest",west,y-.55,[32,24]);
    square.standing.at(-1).order=y;
    place(kit+"market-stall-rust-stocked",east,y,[48,48],2.8,.85);
    place(batch+"props/brewery-barrel-a",west-2.9,y,[24,32],1.3,.8);
    place("cottages/cottage-sacks-basket",east+2.6,y,[32,24],1.7,1);
    for(const [key,x,w,d] of [[left,west,3.75,1.5],[right,east,2.8,.85]])
      square.interactables.push({id:"stall_"+key,x,y,w,d,prompt:"trade · "+counters[key].name,device:{market:key}});
  }
  place(batch+"props/brewery-copper-vat-a",22,17,[48,48],2.5,1.3);
  place(batch+"props/brewery-bottle-rack-a",85,17,[48,48],2.6,1);
  for(const [type,x,y] of [["beer",30,17],["spirits",77,17],["weighhouse",52,36]])
    place(kit+"sign-"+type,x,y,[16,32],.8,.5);
  for(const [x,y] of [[17,17],[36,29],[43,28],[40,45],[45,67],[64,67],[72,67],[33,74],[69,75],[15,60],[98,74]])
    place(kit+"cask-cradle",x,y,[32,24],1.8,.9);
  for(const [x,y] of [[81,41],[95,41],[103,41],[81,55],[94,55],[97,67],[86,75],[25,75],[61,15],[36,41],[30,55],[77,68]]) {
    place(kit+"crate-stack",x,y,[32,32],1.75,1);
    place(kit+"cargo-crate",x+1.7,y,[24,24],1.3,.9);
  }
  person(square,"Lorenz · Carter",trader,51,43,[
    "I take the west lane with a full cart. Fewer cobbles. Fewer bruises on the pears.",
    ...(commerce ? ["Nora weighs the sacks just north of here. Once she’s called the weight, I drop Seán’s hops at the southeast stall and pick up bread from Máire."] : [])
  ]);
  person(square,"Máire · Bread seller",seller,61,47,[
    "The first loaf goes to the carter. If he gets here at noon, we call it lunch.",
    ...(commerce ? ["Agnes baked these at the Bakehouse west of here. You can buy pretzels at the stall beside me. Lotte keeps foam refills at the Taproom counter."] : [])
  ]);
  person(square,"Ute · Spinner",elder,60,42,[
    "Hear the loom? When it stops for tea the whole lane comes round.",
    ...(commerce ? ["We take finished aprons to the southwest stall. For a stronger pack, ask at the Fittings counter across the square."] : [])
  ]);
  person(square,"Ernst · Boatman",trader,61,75,["The stone bridge cost me half my fares. Now I row folk out to see it."]);
  for(const x of [4,10,17,26,35,44,50,63,72,79,88,96,107]) {
    for(const y of [6,86]) square.props.push({id:"tree-oak-a",x,y});
    for(const y of [22,48,62,72]) {
      if(y===48 && x>=38 && x<=74) continue;
      square.props.push({id:y===72?"bush-flowering-a":"tree-oak-a",x,y});
      square.props.push({id:"bush-flowering-a",x:x+1.7,y:y-.5});
    }
  }
  for(const [x,y] of [[40,34],[42,35],[71,33],[69,35],[39,51],[40,53],[71,51],
    [73,52],[44,59],[47,60],[68,59],[71,61],[29,49],[30,47],[92,61],[96,60],
    [24,24],[27,25],[83,24],[85,25],[51,70],[61,70]]) {
    square.props.push({id:"tree-oak-a",x,y});
    square.props.push({id:"bush-flowering-a",x:x-1,y:y+.8});
  }
  for(const y of [12,19,28,35,42,55,68,75])
    for(const x of [3,109]) square.props.push({id:"tree-oak-a",x,y});
  // The six-tile stone road is the only crossing.
  square.barriers.push({x:26.5,y:80,w:53,h:6},{x:85.5,y:80,w:53,h:6});
  return world;
}

// Old street grids predate the approach. Keep interior positions and place
// displaced loose stacks in the clear central aisle before pickup creation.
export function restoreTownLayout(room,story,loaded) {
  if (story.get("trade_layout3")) return;
  const original=!story.get("trade_layout2");
  story.apply({trade_layout2:true,trade_layout3:true,trade_arrived:!!loaded});
  if (!loaded) return;
  if (original && room.id==="trade_square") Object.assign(loaded.player,{x:56,y:46});
  let i=0;
  for (const stack of loaded.ground ?? []) {
    if (stack.room!=="trade_square") continue;
    if (!original && (stack.x<18 || stack.x>100 || stack.y<20 || stack.y>72)) continue;
    stack.x=53+i%7;
    stack.y=(original?48:58)+Math.floor(i/7);
    i++;
  }
}

// Only the establishing shot runs at 30 samples/s. The simulation is paused
// while the camera travels and the normal dialogue controller owns the hold.
export function arrivalShot() {
  let phase="waiting", t=0, still=false;
  return {
    get active(){return phase!=="waiting" && phase!=="done";},
    get moving(){return phase==="out" || phase==="back";},
    get focus(){
      if (!this.active) return;
      const k=phase==="line"?1:Math.min(1,Math.floor(t*30)/30/(phase==="out"?2:1.35));
      const ease=k*k*(3-2*k);
      const amount=phase==="back"?1-ease:ease;
      return {x:56,y:46,amount,zoom:1/(1+2.35*amount)};
    },
    update(dt,player,dialogue,reduce){
      if (phase==="done") return;
      if (phase==="waiting") {
        if (player.y>77.5) return;
        phase="out"; still=reduce;
      }
      t+=dt;
      if (phase==="out" && (still || t>=2)) {
        phase="line";
        dialogue.open("trade_arrival","Jim");
      } else if (phase==="line" && !dialogue.isOpen) {
        phase="back"; t=0;
      }
      if (phase==="back" && (still || t>=1.35)) phase="done";
    }
  };
}
