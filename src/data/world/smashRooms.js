// A deal is independent of the three layout streams. Preserve the key,
// encounter and all through roads. Only a bonus cache depends on a puzzle.
// Coordinates here are offsets from the centre of an eight-tile half-room.
const rooms = {
  cooper: {
    title:"Bank Shot", loot:"fresh_foam_refill",
    clue:"Roll east to the brass stop, then north onto the square. Ring to recall.",
    build({r,x,y,id,open,add}) {
      // Claude Dungeon 1. Brass sills contain the barrel, never the fighter.
      const lips=[];
      for(let i=-4;i<=4;i++)lips.push([x+i,y-4],[x+i,y+2]);
      for(let j=-3;j<=1;j++)lips.push([x-5,y+j],[x+4,y+j]);
      r.casks={zones:[{id,homes:[[x-3,y+1]]}],plates:[{flag:open,x:x+3,y:y-3}],
        lips,channels:[],posts:[],stones:[],cracks:[],
        links:[{flag:open,points:[[x+3.5,y-2.5],[x+5,y-2.5],[x+5,y-5]]}]};
      add("reset",5,4,"handbell","recall the rolling barrel",{control:"recall",zone:id});
    }
  },
  curfew: {
    title:"Last Orders", loot:"pub_pretzel",
    clue:"Ring for day. Sign the Sun book. Ring again for night and sign the Moon book.",
    build({add,x,y,r,gate,id,open}) {
      // Long Way Down. The two short crossings alternate. Neither is a dungeon exit.
      const day=id+"day", night=id+"night";
      add("ring",0,1,"bell","switch sun and moon doors",{control:"curfew",day,night});
      for(const [side,name,flag] of [[-1,"Sun",day],[1,"Moon",night]]){
        gate(id+name.toLowerCase()+"_door",x+side*3,y,4,1,flag);
        add(name.toLowerCase(),side*3,-3,"socket","sign the "+name+" book",{label:name,when:{[flag]:true},
          lockedMessage:"Wrong shift. Ring the centre bell.",message:name+" shift signed."});
      }
      r.rules.push({flag:open,when:{[id+"sun"]:true,[id+"moon"]:true},message:"Both shifts paid. Chest open!"});
    }
  },
  midnight: {
    title:"Clock Out", loot:"fresh_foam_refill",
    clue:"Push the west cask up its rail. Wind the east hand. Release the centre brake.",
    build({r,x,y,id,add,open}) {
      const left=id+"weight",right=id+"wind",rail=id+"rail";
      r.plan.clock={x,y,hands:[{flag:left,dx:-1,dy:0},{flag:right,dx:1,dy:0}],complete:open};
      (r.blocks??=[]).push({id:rail,x:x-4,y:y+1,dx:0,dy:-1,steps:3});
      (r.plates??=[]).push({x:x-4,y:y-2,flag:left,requires:"block"});
      add("wind",4,0,"crank","wind the east hand",{message:"The east hand catches."});
      add("open",0,0,"lever","release the clock brake",{when:{[left]:true,[right]:true},
        lockedMessage:"Both hands must glow. Cask west, windlass east.",message:"Midnight. Paid overtime!"});
      add("reset",5,4,"lever","return the loose cask",{control:"resetRail",rail});
    }
  },
  organ: {
    title:"Wind Pipes", loot:"hops",
    clue:"Turn both elbows. Feed the bell from the west blower without blowing the drain.",
    build({r,x,y,id,open,add}) {
      const parts=[["air","S",-5,1],["low","NE",-1,1],["high","NE",-1,-2],["bell","B",4,-2],["drain","D",-1,4]]
        .map(([key,shape,u,v])=>({key,shape,x:x+u,y:y+v,turn:id+key}));
      const [air,low,high,bell,drain]=parts;
      r.plan.organ={parts,pipes:[[air,low],[low,high],[high,bell],[low,drain]],open};
      for(const p of [low,high])add(p.key,p.x-x,p.y-y,"elbow","turn the "+p.key+" pipe",{control:"organ",key:p.key});
      add("reset",5,4,"lever","rewind the pipes",{control:"organ"});
    }
  },
  customs: {
    title:"Duty Free", loot:"water",
    clue:"Stamp in order of arrival. Beer at 9, malt at 7, hops at 8. A bad stamp voids the lot.",
    build({add,id,open}) {
      // Blackthorn registry. Keep this local sequence separate from the Fairy Ring.
      const sequence={sealed:"All three loads stamped.",order:["malt","hops","beer"],prefix:id,flag:open,
        miss:"Rejected. Start at seven again.",response:"Stamped.",solved:"Duty paid. Open the chest!"};
      for(const [i,symbol] of ["beer","malt","hops"].entries())
        add(symbol,(i-1)*4,i===1?-2:1,"socket","stamp "+symbol,{control:"sequence",label:symbol.toUpperCase(),sequence,symbol});
    }
  },
  embers: {
    title:"Afterglow", loot:"pub_pretzel",
    clue:"Light all four lamps. Each flips itself and its linked neighbours. Try the two ends.",
    build({r,x,y,id,open,add}) {
      const points=[[-5,0],[-2,-2],[2,-2],[5,0]].map(([a,b])=>[x+a,y+b]);
      const ids=points.map((_,i)=>id+i), edges=[[0,1],[1,2],[2,3]];
      r.plan.wicks=[{x,y,points,edges,done:open,initial:Object.fromEntries(ids.map(k=>[k,false])),
        message:"All four lit. Chest open!",local:true}];
      points.forEach(([u,v],i)=>add(i,u-x,v-y,"brazier","turn the linked lamp",
        {control:"wick",group:0,flip:ids.filter((_,j)=>Math.abs(i-j)<=1)}));
      add("reset",5,4,"lever","restore lamps",{control:"wick",group:0,reset:true});
    }
  },
  freight: {
    title:"Room Service", loot:"fresh_foam_refill",
    clue:"Slide both walls out to the brass stops. Send the crate as goods, never as a guest.",
    build({r,x,y,id,open,add}) {
      const walls=[-1,1].map(side=>({id:id+(side<0?"west":"east"),x:x+2*side,y:y-1,w:1,h:3,
        dx:3*side,dy:0,prompt:"slide the partition",say:"Push again to return it."}));
      r.house={walls,art:[],cast:[],counter:id+"shoves"};
      add("open",0,1,"socket","stamp GOODS",{label:"GOODS",when:{[walls[0].id]:true,[walls[1].id]:true},
        lockedMessage:"Freight lane blocked. Shove both partitions outwards.",message:"The crate checks out."});
      add("guest",5,4,"note","stamp GUEST",{label:"GUEST",message:"Guests stay. Goods go. Try the centre stamp."});
    }
  }
};

export function dealRooms(shuffled,roll){
  return [
    {[roll(2)?"Hook":"Wheel"]:shuffled[0]},
    {Depot:shuffled[1],[roll(2)?"Brake A":"Brake B"]:shuffled[2]},
    {Nursery:shuffled[3],[["Amber","Violet","Jade"][roll(3)]]:shuffled[4]}
  ];
}
export const roomPool=Object.keys(rooms);

export function fitRoom(kit,zone,x,y,key){
  const {r,plan,device,gate}=kit;
  const chamber=plan.chambers.find(c=>c.id===zone);
  const spec=rooms[key], id="sm_"+zone+"_", open=id+"open";
  const add=(suffix,u,v,kind,prompt,action)=>device(id+suffix,x+u,y+v,kind,prompt,action);
  chamber.challenge={key,id,open,x,y,title:spec.title};
  if(["Depot","Nursery"].includes(chamber.label))chamber.label=spec.title;
  add("notice",-5,-5,"note","read "+spec.title,{message:spec.clue});
  add("loot",5,-5,"chest","open "+spec.title+" cache",{when:{[open]:true},
    lockedMessage:spec.clue,bundle:[spec.loot],coins:2});
  spec.build({r,x,y,id,open,add,gate});
  // Keep all four passage mouths, the retreat point and the original goal clear.
  // Stagger cover so guards can be pulled out into either side aisle.
  if(key==="organ" || key==="customs"){
    kit.posts("barrel",[x-6,y-1],[x+6,y-1],[x-2,y+5],[x+2,y+5]);
  }else if(key==="curfew"){
    kit.posts("pillar",[x-7,y+4],[x+7,y+4],[x-7,y-1],[x+7,y-1]);
  }else{
    kit.posts("pillar",[x-7,y+4],[x+7,y+4]);
  }
  const guards=r.enemies.filter(e=>e.zone===chamber.rect);
  guards.forEach((e,i)=>Object.assign(e,{x:x+[-3,3,0][i],y:y+(i===2?-3:5)}));
}
