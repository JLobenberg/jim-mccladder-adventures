// The Test 7 village alone: the established doors and conversations sit on
// the old crossroads; new residential and freight lanes make a real town.
import {furnishedRoom} from "../test5/cottages.js";
import {frameValley} from "../valleyEdges.js";

export const VILLAGE_W=76, VILLAGE_H=32;
const p=(room,id,x,y,art)=>room.props.push({id,x,y,...(art?{art}:{})});
const inspect=(room,id,x,y,prompt,message,w=1.5)=>room.interactables.push({
  id:"lean_village_"+id,x,y,w,d:.8,prompt,device:{message}
});
const pickup=(room,id,kind,x,y)=>room.pickups.push({id:"lean_village_"+id,kind,x,y});
function art(room,id,file,x,y,size,solid=null) {
  const layers=room.cottage?.standing??(room.standing??=[]);
  layers.push({id:"lean/village/"+id,url:"./assets/"+file,x,y,size});
  if(solid)room.barriers.push({id:"lean_village_"+id,x,y:y-solid[1]/2,w:solid[0],h:solid[1]});
}
function optionalHome(w,room,id,name,x,y,style,items) {
  const key="lean_village_"+id;
  p(room,"house-small-a",x,y);
  room.interactables.push({id:key,x,y:y+.45,w:1.5,d:.7,prompt:"Enter "+name,dialogue:key,
    door:{room:key,x:12,y:12.5}});
  const home=w[key]=furnishedRoom({id:key,name,parent:room.id,x,y,style,edge:1,items},room.musicPlaylist);
  Object.assign(home,{lastRound:true,returnToSender:true,test5:true,townExits:room.exits,
    cast:room.cast,terrain:w.dry_tap.terrain,worldSite:w.dry_tap.worldSite,pickups:[]});
  return home;
}

export function dressLeanVillage(w) {
  const r=w.dry_village;
  if(r.leanVillage)return w;
  r.leanVillage=true;
  // The western 48 tiles, including all quest anchors, remain at their
  // previous coordinates. Extra settlement lies between East Lane and fields.
  r.bounds={...r.bounds,maxX:VILLAGE_W};
  const cells=r.terrain.rows.map(row=>[...row.padEnd(VILLAGE_W,"g")]);
  const fill=(ch,x0,y0,x1,y1)=>{
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)cells[y][x]=ch;
  };
  // Main street, residential loop, commercial side lane, and riverside lane.
  fill("p",48,18,76,20);
  fill("p",45,10,48,19); fill("p",47,10,71,12);
  fill("p",69,12,71,18); fill("p",58,11,60,19);
  fill("d",50,5,65,10); fill("d",51,12,57,16);
  fill("d",63,12,69,17);
  fill("p",48,19,50,25); fill("p",49,24,70,26);
  fill("p",69,20,71,26); fill("d",53,21,66,24);
  fill("d",6,4,11,9); fill("p",7,8,9,15);
  fill("p",7,15,13,17);
  fill("d",4,18,9,21);
  r.terrain={...r.terrain,rows:cells.map(row=>row.join(""))};

  // Edge collision and edge art are generated together. Only the east exit
  // moves. The bridge and the north/south approaches stay intact.
  r.spawns.east={x:73,y:19};
  Object.assign(r.portalZones.east,{x:VILLAGE_W-.6});
  Object.assign(r.exits.find(e=>e.id==="east"),r.portalZones.east);
  const back=w.dry_fields.exits.find(e=>e.to?.room===r.id);
  Object.assign(back.to,r.spawns.east);
  const otherBarriers=r.barriers.filter(b=>!(/^(north|south|east|west|stream)\d/.test(b.id)));
  frameValley(r,{north:true,south:true,east:true,west:true});
  r.barriers.push(...otherBarriers);

  // A quiet nook off the original pub yard. Not another required NPC.
  p(r,"house-small-a",8,6);
  p(r,"bush-flowering-a",5.8,7.8); p(r,"trouser-line",10.8,5.4);
  art(r,"old_luggage","npc-network/luggage.png",10,9,[32,26],[1.2,.7]);
  inspect(r,"case",10,9.6,"Look at the travel case","A travel case, carefully wrapped against the rain.");
  p(r,"wall-stone-a",5,8.5); p(r,"wall-stone-a",5,9.4);
  p(r,"pie-table",7.5,20.7);
  art(r,"bench","kilderkin/flower-tub.png",5.8,20.6,[19,20]);
  p(r,"bush-flowering-a",10,21.5);

  // Cart loop and the old delivery store. Freight can be read at a glance:
  // neatly queued casks, personal belongings undelivered, worn wagon tracks.
  for(const [id,x,y,appearance] of [
    ["house-small-a",54,7],["house-small-a",67,8],["tree-oak-b",50,4.5],
    ["tree-willow-a",73,6],["tree-birch-a",73,13],["valley-alder",62,6],
    ["rock-small-a",54,13.4,"barrel-pair"],["rock-small-a",56.3,13.4,"barrel-pair"],
    ["rock-small-a",65,13.6,"barrel-pair"],["wall-stone-a",51,5.5],
    ["wall-stone-a",51,6.5],["wall-stone-a",51,7.5],["bush-woodland-a",51,16],
    ["fence-h-a",62.5,5],["fence-h-a",63.5,5],["fence-h-a",64.5,5],
    ["fence-v-a",66,6],["bush-flowering-a",68,15.6],
    ["farm-waypost",72,17.8],["tree-oak-a",73,23.5],
    ["tree-birch-b",48.5,27],["valley-alder",60.5,27.2],
    ["bush-flowering-a",52.3,27],["bush-flowering-a",66.5,27.2]
  ]) p(r,id,x,y,appearance);
  art(r,"loaded_cart","npc-network/cart-loaded.png",63.5,15.5,[48,28],[2.6,.9]);
  art(r,"small_parcels","npc-network/luggage.png",53.2,15.3,[34,26],[1.4,.75]);
  art(r,"stacked_crates","trade-town/props/trade-crate-stack.png",66,15.3,[32,32],[1.5,.8]);
  art(r,"tally","npc-network/tally.png",65.5,16.75,[30,16]);
  p(r,"sign-a",61.5,17);
  inspect(r,"shipping",61.5,17.5,"Read the loading notice","Casks accepted. Personal parcels to be held at the collection shelf.");
  inspect(r,"cart",63.5,16.2,"Check the wagon","The wheels have sunk deeply into the dirt. All the casks are marked EMPTY.",2.4);
  inspect(r,"parcels",53.2,15.9,"Inspect the wrapped parcels","Two parcels carried back from the road. The labels are still intact.",1.7);
  r.ruts=[...(r.ruts??[]),[47,18.5],[50,18.5],[53,18.5],[56,18.5],[60,18.5],[63,18.5],[66,18.5],[68,18.5],[61,11],[64,11],[66,11]];
  pickup(r,"yard_water","water",56.3,14.9);

  // Two optional, enterable buildings. Their doors share the ordinary
  // cottage machinery and don't participate in the story gate conditions.
  const store=optionalHome(w,r,"store","Carrier's Store",61,9,"shop",[
    ["shop-workbench",5.5,5.6],["shop-tool-rack",5.5,3.7],
    ["brewery-barrel",17,6],["brewery-barrel",19,6],
    ["cottage-storage-chest",19,10.5],["cottage-sacks-basket",5.2,10.8]
  ]);
  art(store,"case_inside","npc-network/luggage.png",8,8.3,[34,26],[1.4,.8]);
  art(store,"shoebox","trade-town/props/trade-cargo-crate.png",8,10.7,[24,24],[1,.65]);
  inspect(store,"store_case",8,8.9,"Examine the case","A child's initials on the travel case. The forwarding address is blank.");
  inspect(store,"store_box",8,11.3,"Look at the small parcel","A shoebox, tied up with fresh string. RETURN TO SENDER is crossed out.");
  pickup(store,"store_pretzel","pub_pretzel",17,12);

  const home=optionalHome(w,r,"garden_home","Gardener's Cottage",54,24,"home",[
    ["brewery-hearth",5,5.3],["home-bookcase",8,4.6],
    ["cottage-kitchen-dresser",16,5.1],["cottage-bed-teal",20,7],
    ["cottage-recipe-table",8,8.5],["cottage-wooden-chair",8,10],
    ["home-side-table",17,10.5],["home-knot-rug",15,10],
    ["cottage-sacks-basket",4.5,11]
  ]);
  art(home,"saucer","npc-network/saucer.png",8,8,[19,11]);
  inspect(home,"saucer",8,9.2,"Look at the place setting","A saucer of stout in the window. Someone still keeps the old custom.");
  pickup(home,"cottage_yeast","yeast_clump",5.5,12);

  // The rest of the neighbourhood is lived-in: a market display, washing,
  // garden walls, and the little path which returns to Eastern Lane.
  p(r,"house-small-a",65,24); p(r,"trouser-line",67.3,26.6);
  p(r,"pie-table",58.2,22.8);
  art(r,"garden_hay","npc-network/hay.png",57,25.9,[25,18]);
  art(r,"garden_carrots","npc-network/carrots.png",64,26.4,[21,18]);
  for(const x of [57,58,59,61,62,63])p(r,"fence-h-a",x,27.4);
  p(r,"mushrooms-gold-a",64.9,27.6);
  inspect(r,"market_display",58.2,23.5,"Look at the pie stall","The pies are gone. Someone has left a clean plate and a coin-sized mark.",1.8);
  pickup(r,"garden_hops","hops",64,26.8);

  // Strengthen the visual landmarks in the already-approved interiors
  // without shifting any target rectangles or creating more required talk.
  art(w.dry_tap,"collection_parcels","npc-network/luggage.png",19.5,3.9,[34,26]);
  // Native pixel correspondence: top-right stamp is discernible on the
  // shelf at gameplay scale. Inline art means no extra asset request.
  (w.dry_tap.standing??=[]).push({id:"lean/village/postcard",x:19.4,y:4.7,size:[25,18],
    url:"data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="25" height="18" viewBox="0 0 25 18" shape-rendering="crispEdges"><path fill="#5a493c" d="M0 2h25v16H0z"/><path fill="#ead9b3" d="M1 1h23v15H1z"/><path fill="#d2b78e" d="M2 14h21v1H2z"/><path fill="#a04f42" d="M17 2h6v6h-6z"/><path fill="#e4b06e" d="M18 3h4v4h-4z"/><path fill="#875c47" d="M3 5h11v1H3zM3 8h8v1H3zM3 11h13v1H3zM18 10h5v1h-5zM17 12h6v1h-6z"/></svg>')});
  art(w.dry_tap,"collection_case","trade-town/props/trade-cargo-crate.png",21,4.2,[24,24]);
  // Fintan's coat is visible by the nest BEFORE the required discovery.
  // The old coat-hook artwork is re-used; no new character render is needed.
  art(w.dry_fields,"fence_coat","props/office-coat-hook.png",27,9.5,[16,32]);
  p(w.dry_fields,"fence-h-a",27,9.35);
  art(w.dry_cottage_east,"recipe_saucer","npc-network/saucer.png",8,8.05,[19,11]);
  art(w.dry_workshop_ne,"sample_crate","trade-town/props/trade-cargo-crate.png",4.0,11.0,[24,24]);
  return w;
}
