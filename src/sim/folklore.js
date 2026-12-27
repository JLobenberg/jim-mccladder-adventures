// Optional wildlife only, never combat targets or solid NPC footprints.
import {activeColliders} from "./gates.js";
import {resolveWorld,rayHitsBox} from "./collision.js";
const p=(id,name,character,x,y)=>({id,name,character,x,y,facing:"south",dialogue:character,footprint:{w:.55,d:.48}});
export function folklorePlacements(campaign,room,leanMeadow=false){
 if(campaign!=="test6")return [];
 if(room==="dry_arrival"&&leanMeadow)return [p("little_cobbler","Leprechaun","leprechaun",54,23),p("meadow_fairy","Fairy","fairy",50,35),p("meadow_gold","Pot of gold","folklore_gold",54.9,24.2)];
 if(room==="dry_arrival")return [p("little_cobbler","Leprechaun","leprechaun",39,14),p("meadow_fairy","Fairy","fairy",25,24),p("meadow_gold","Pot of gold","folklore_gold",40,15.25)];
 if(room==="dry_crossing")return [p("road_fairy","Fairy","fairy",13,60),p("road_cobbler","Leprechaun","leprechaun",17,21)];
 return [];
}
const line=(text,speaker="Jim")=>({speaker,text});
const variant=(flag,lines,cycle)=>({variants:[{when:{[flag]:false},lines,set:{[flag]:true}},{cycle:cycle.map(s=>[s])}]});
export const folkloreConversations={
 leprechaun:variant("gi_met_leprechaun",[line("Ah, go ’way out of that. A real leprechaun? I thought you were only in stories!"),"A real what? I’m a cobbler, and you’ve just stood on me best clover.",line("Sorry, lad. This place gets stranger by the minute.")],["If it fits your foot, it’s a shoe. If it fits your head, it’s a hat. Remember that.","My gold is my business. Your boots, however, are a disgrace.","No, I’m not telling you where the rainbow ends."]),
 fairy:variant("gi_met_fairy",[line("Is that... a fairy? Jaysus, they told us about your lot back home. Never thought I’d see one."),"And yet here you are. Larger than I’d imagined, too.",line("I’ll take that as a compliment.")],["Mind the flowers, great big feet.","The moths are dreadful gossips.","Shh. I’m listening to the grass."]),
 folklore_gold:variant("gi_saw_folklore_gold",[line("Would you look at that! We’re rich!"),line("Only the leprechauns value that gold. Shops here use Schnitzel Coins.","Local knowledge"),line("Ah. A terrible disappointment altogether.")],["A leprechaun’s treasure. Not legal tender in Schnitzelfritz."])
};
export function attachFolklore(state,actors){
 if(!actors.length)return [];
 const wanderers=actors.map((n,i)=>({...n,homeX:n.x,homeY:n.y,origin:i*2.2,walk:0,moving:false,radius:.20,vector:{x:0,y:1}}));
 state.npcs=[...(state.npcs||[]),...wanderers]; // interaction only; state.colliders already built
 return wanderers;
}
export function stepFolklore(state,actors,elapsed,dt){
 if(!actors.length||!dt)return;
 const walls=activeColliders(state);
 for(const n of actors){
  if(n.character==="folklore_gold")continue;
  const dx=n.x-state.player.x,dy=n.y-state.player.y,d=Math.hypot(dx,dy),phase=(elapsed+n.origin)%9;
  const wary=d>.72&&d<2.5&&phase>3&&phase<5;
  const still=d<1.55&&!wary || (!wary&&phase<3.2);
  let vx=0,vy=0;
  if(!still){
   const goalX=n.homeX+Math.cos((elapsed+n.origin)*.62)*1.1,goalY=n.homeY+Math.sin((elapsed+n.origin)*.69)*.9;
   vx=wary?dx/d:goalX-n.x;vy=wary?dy/d:goalY-n.y;
   if(Math.hypot(n.x-n.homeX,n.y-n.homeY)>2){vx=n.homeX-n.x;vy=n.homeY-n.y;}
  }
  const len=Math.hypot(vx,vy),scale=len?Math.min(len,(wary?1.9:.75)*dt)/len:0;
  const oldX=n.x,oldY=n.y;n.x+=vx*scale;n.y+=vy*scale;
  resolveWorld(n,state.bounds??state.room.bounds,walls);n.moving=Math.hypot(n.x-oldX,n.y-oldY)>.001;
  if(n.moving){n.vector={x:n.x-oldX,y:n.y-oldY};n.walk+=dt*2.1;}
  else if(d<1.55&&d>.2)n.vector={x:-dx,y:-dy};
 }
}
export const folklorePoses=(actors,t)=>actors.map(n=>({id:n.id,x:n.x,y:n.y,facing:n.vector,walk:n.character==="fairy"?t*1.8:n.walk,moving:n.character==="fairy"||n.moving,
 ...(n.character==="fairy"&&{lift:.14+.1*Math.sin(t*4+n.origin)})}));

// The tiny flitting sprites have a little extra conversation reach. Facing is
// unnecessary when close, but no conversation through a wall.
export function nearFolklore(state,actors){
 let hit=null;
 for(const n of actors){const dx=n.x-state.player.x,dy=n.y-state.player.y,d=Math.hypot(dx,dy);
  if(d>1.55||hit&&d>=hit.distance)continue;
  if(d&&activeColliders(state).some(w=>rayHitsBox(state.player.x,state.player.y,dx/d,dy/d,w,0,0,d-.05)))continue;
  hit={target:n,npc:n,kind:"npc",distance:d};
 }
 return hit;
}
