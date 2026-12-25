// The first visit is a paired exchange. Later visits rotate the regular's
// short anecdotes without attaching a reply written for another anecdote.
const openings = {
  pickle: {
    jack:"A toast to the one going down there! Shall we smash the glasses for luck?",
    melvin:"Bowl of stew? It’ll cost you an arm and a leg.",
    farty:"Was that thunder over the chapel, or did you have my pickled cabbage?",
    mike:"Mind the counter! Have you nothing to put under that great mug?",
    mark:"I asked for red ale. Why’s the head on it green?"
  },
  crumbs: {
    jack:"Last flight to Cobh leaves at six. I take payment in bread.",
    melvin:"Is that a bit of crust sticking out of your trousers?",
    farty:"I’ll fly ahead and sniff out trouble. Which way’s the wind blowing?",
    mike:"Caught a flying cork in my beak from thirty yards. What side would you put me on?",
    mark:"I can get a letter to Cork before breakfast. Any work going?"
  },
  cap: {
    jack:"I’ve a fairy ring in the Burren and no music for tonight.",
    melvin:"They say nobody gets a wink of sleep under a fairy fort.",
    farty:"Someone’s put the wind up the fair folk. Know anything about it?",
    mike:"Cut through the fairy fort. It’ll save you half a mile.",
    mark:"Careful with that mushroom. It gives you a grand view of the west coast."
  },
  clank: {
    jack:"Any requests? I need a tune the whole pub can clap along to.",
    melvin:"A fast reel for the dancing, or would you prefer a slow air?",
    farty:"The piper’s gone home. Can you fill in for him?",
    mike:"I’ve lost my bodhrán. Can you keep a beat?",
    mark:"I need a whistle for the session. Have you anything in that bag?"
  },
  moth: {
    jack:"Is that an Aran jumper? I’ll have a sleeve and a pot of tea.",
    melvin:"That’s a fine wool suit. Could you spare a lapel?",
    farty:"I’m bringing the moths over to the candle. What’s that smell?",
    mike:"I’m a dab hand with wool. Anything you need mended?",
    mark:"I took a nibble of your sleeve. Did you spill something floral on it?"
  },
  goat: {
    jack:"Three coins in stair tax, by order of the King of Puck Fair.",
    melvin:"Stair tax, please. Three coins, living or dead.",
    farty:"I’m due in Kerry for Puck Fair. Any chance of a lift?",
    mike:"My knees are gone. Carry me up and I’ll waive your stair tax.",
    mark:"I’m king for three days. Where’s the royal taster?"
  }
};

export function greetRegular(room, npc, fighter, host){
  const key=npc.id.slice("patron_".length);
  const first = [
    fighter.name+"! "+openings[key][fighter.id],
    {speaker:fighter.name,text:fighter.replies[key]}
  ];
  const variants=room.conversations[npc.id].variants;
  if(host){
    const offer=variants[0].lines.at(-1);
    offer.text="Nell left you a note about the Spore King. Have a drink while you read it.";
    variants[0].lines=[...first,offer];
  }else{
    variants.unshift({when:{[npc.id]:false},lines:first,set:{[npc.id]:true}});
  }
}

const notes = {
  ransom:"The Spore King has Bríd and Colm under lock and key. He wants a thousand barrels of stout by dawn. We’ve got six.",
  bell:"The Spore King sold the abbey bell for scrap. If it doesn’t ring at dawn, the people of Kells will sleep another hundred years.",
  well:"A púca sold our spring to the Spore King. He’s poisoned the well, and we’re down to the last bucket of clean water.",
  yeast:"The Spore King soured every brew in Cork. There’s one jar of live yeast left under the hill. It’s enough to start again."
};

export function smashBackstory(job, fighter){
  return [fighter.name+",\n"+notes[job.id],job.goal+" — Nell"];
}
