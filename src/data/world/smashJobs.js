// Each contract uses the existing floor seals. A completed floor in a pre-contract
// checkpoint still counts and its stairs remain open.
const jobs = {
  ransom: {
    title:"A Ransom in Stout",
    brief:"The Spore King wants a thousand barrels for two rival master brewers.",
    steps:[
      ["Stores","free Bríd of the Red Stag","Bríd’s free. She’s offered half a barrel."],
      ["Stores","free Colm of the Silver Pike","Colm’s free. He’s offered Bríd’s barrel.","rail_clear","Defeat the five guards in Stores."],
      ["Spore King","tear up the ransom bond","Both brewers are home. Still no barrel."]
    ]
  },
  bell: {
    title:"The Bell of Kells",
    brief:"The Spore King sold the abbey bell for scrap. Get it ringing by dawn.",
    steps:[
      ["Boiler","salvage the bronze clapper","The clapper’s warm enough to toast bread.","boiler","Shut off the steam at the lever first."],
      ["Siding","unload the abbey bell","The abbot owes you a pint and a quiet Sunday.","rail_song","Straighten all four tracks at the Siding."],
      ["Spore King","ring the abbey bell","Kells is awake. All of it."]
    ]
  },
  well: {
    title:"The Púca’s Toll",
    brief:"A púca sold the Spore King a spring that belongs to the parish.",
    steps:[
      ["Boiler","lift the silver ladle","A drop of spring water still clings to it."],
      ["Dispatch","reverse the sluice","Fresh water runs under the hill again.","rail_off","Turn the Dispatch crank first."],
      ["Spore King","break the spell on the well","The parish has water. The púca has a bill.","cap_off","Drain the poison at the Cistern first."]
    ]
  },
  yeast: {
    title:"The Last of the Barm",
    brief:"The Spore King soured every brew in Cork. One jar of yeast survived.",
    steps:[
      ["Stores","save the last live barm","Still bubbling. Mind the cork."],
      ["Canteen","feed the barm with malt","It’s eaten breakfast. And the spoon."],
      ["Spore King","pitch the yeast into the vat","Cork is brewing again. Stand well back."]
    ]
  }
};

export function installSmashJob(floors){
  const roads=floors[0].plan.passages;
  // A fully linked wing has both cross passages and an unbroken spine.
  const loop=side=>roads.filter(p=>p.b.startsWith(side)).length===4;
  const west=loop("west"),east=loop("east");
  const side=west!==east ? (west?"west":"east") :
    (roads.find(p=>p.b==="secret_tab").a==="east0"?"east":"west");
  const landing=floors[1].plan.passages.filter(p=>p.a==="rail_9"||p.b==="rail_9").length;
  const id=west?"ransom":east?"bell":landing<=2?"well":"yeast";
  const job=jobs[id];
  floors.forEach((room,i)=>{
    const [label,prompt,message,need,lockedMessage]=job.steps[i];
    const chamber=room.plan.chambers.find(c=>c.label===label && (i || c.id.startsWith(side)));
    const [l,t,r,b]=chamber.rect;
    const location=(i?"":side+" ")+label;
    const flag=i===2?"cap_done":"job_"+i;
    const gate=need==="boiler"?side+"_off":need;
    const goal=prompt[0].toUpperCase()+prompt.slice(1)+(i===2?" at the north wall.":" in "+location+".");
    const done=room.interactables.find(o=>o.id===room.dungeon.completion);
    room.plan.job={id,title:job.title,brief:job.brief,goal,flag,gate,lockedMessage,message,index:i};
    for(const c of room.plan.chambers){
      if(c.secret)continue;
      room.plan.fixtures.push({kind:"pennant",x:c.rect[2]-3,y:c.rect[1]+2});
    }
    if(i<2){
      const x=(l+r)/2+3,y=(t+b)/2+(label==="Siding"?1:-3);
      room.plan.fixtures.push({kind:"contract",x,y,flag,deviceId:flag});
      room.interactables.push({id:flag,hideWhen:flag,x,y:y+.5,w:1.5,d:1,prompt,
        device:{flag,message,when:gate?{[gate]:true}:{},lockedMessage}});
      room.barriers.push({kind:"fitting",x,y,w:1.25,h:.85});
      done.device.when[flag]=true;
      done.device.lockedMessage=goal+" Defeat the "+(i?"Foreman":"Warden")+" to claim the chest.";
      room.bossReward.message=(i?"Foreman":"Warden")+" down · Check the north chest and your Journal.";
    }else{
      room.plan.fixtures.find(o=>o.deviceId===flag).kind="contract";
      done.hideWhen=flag;
      done.prompt=prompt;
      done.device.message=message;
      if(gate){
        done.device.when[gate]=true;
        done.device.lockedMessage="Drain the Cistern and defeat the Spore King.";
      }
      room.bossReward.message="Spore King down · "+goal;
      room.hints[0][1]=goal;
    }
  });
}

export function jobStep(room,story){
  const j=room.plan.job;
  if(story.get(room.dungeon.completion)||story.get(j.flag))return "✓ "+j.message;
  return (j.gate&&!story.get(j.gate)?j.lockedMessage+" ":"")+j.goal;
}
