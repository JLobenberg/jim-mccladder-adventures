// Optional detours. Keep the existing prize flags and seeded room positions.
export const points=[3,7,14,12]; // A switch and its immediate neighbours.
export const caps=["Moon","Sun","Leaf","Star"];

export function addSidePuzzle(plan,device,fixture,x,y,prefix,order){
  const iron=prefix==="rail_",flag=prefix+"song";
  if(iron){
    // A solvable scramble, independent of enemy and layout rolls.
    const start=order.slice(0,3).reduce((mask,k)=>mask^points[k],15);
    plan.siding={start,flag};
    device("rail_score",x-4,y+4,"note","read the porter manifest",{
      message:"Cork stout · Levers flip adjacent rails too. Align all four."});
    points.forEach((mask,i)=>device("rail_point_"+i,x-6+4*i,y-3,"point","flip track "+(i+1)+" and neighbours",
      {control:"points",mask}));
    fixture("inscription",x,y-6,null,{label:"CORK STOUT   >   QUAY"});
  }else{
    const names=order.map(k=>caps[k]);
    plan.sequence={flag,prefix:"cap_note_",order:names.map(n=>n.toLowerCase()),
      response:"The ring answers.",miss:"The fair folk fall silent. Follow the rhyme from the start.",
      sealed:"Ring restored. The fair folk left a gift."};
    const clues={Moon:"night",Sun:"day",Leaf:"oak",Star:"wish"};
    const rhyme={Moon:"Dance by light",Sun:"Come and play",Leaf:"Fairy folk",Star:"Silver fish"};
    device("cap_score",x-6,y+5,"note","read the fairy rhyme",{
      message:rhyme[names[3]]+" · "+names.map(n=>clues[n]).join(" → ")});
    const ring=[[0,-5],[5,-1],[0,2],[-5,-1]];
    caps.forEach((name,i)=>device("cap_note_"+name.toLowerCase(),x+ring[i][0],y+ring[i][1],"toadstool",
      "wake the "+name+" cap",{control:"sequence",symbol:name.toLowerCase(),label:name}));
    fixture("sockets",x,y-3,"cap_song_step");
  }
  device(prefix+"music",x+4,y+4,"chest",iron?"open the porter crate":"take the fairy gift",
    {when:{[flag]:true},lockedMessage:iron?"Straighten all four tracks. Check the manifest.":"Read the rhyme and wake the ring.",
      bundle:["pub_pretzel","fresh_foam_refill"],coins:4});
}

export function addCanteen(device,x,y,prefix){
  for(const [id,dx,name,effect] of [["hops",-3,"Hop oil","+1 Blast damage"],["oak",3,"Bog oak","+2 guard"]]){
    device(prefix+id,x+dx,y+5,"tap","8 coins · "+name+" · "+effect,
      {control:"fitting",label:name,perk:"smash_"+id,message:name+" fitted · "+effect+" for this run."});
  }
}
