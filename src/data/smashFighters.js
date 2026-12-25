// Smash-only kits. The campaign never equips one.
export const fighters = [
  {id:"jack",name:"Jim McCladder",sprite:"jack",role:"Brawler",skill:"Foam",speed:1,guard:0,hearts:5,
    detail:"Balanced speed and power. Foam pushes the whole crowd back.",
    quote:"A quiet pint in Dublin, I said. Why’s the floor moving?",
    replies:{
      pickle:"Sláinte! And mind the good glass.",
      crumbs:"Any chance of a lift back to Cobh? I’ll bring the crumbs.",
      cap:"Is the ring big enough for a session? I know two fiddlers.",
      clank:"Play The Wild Rover. I know all four claps.",
      moth:"That jumper was knitted by my granny. Leave me the cuffs.",
      goat:"Would the king accept payment in Tayto?"
    }},
  {id:"melvin",name:"Melvin",sprite:"melvin",role:"Undead tank",skill:"Wake",speed:.8,guard:3,hearts:8,
    detail:"Eight hearts and extra guard. Wake stuns foes and restores your guard.",
    quote:"My own wake was mighty craic. I stayed till closing.",
    replies:{
      pickle:"I’d give my right arm for a decent bowl of stew. Here, hold this.",
      crumbs:"Peck the bread, Sir Crumbs. That’s me kneecap.",
      cap:"I slept under a fairy fort for years. Lovely neighbours. Fierce music.",
      clank:"A slow air, please. My feet keep coming off in the reels.",
      moth:"I’m saving this good suit for my next funeral.",
      goat:"I paid the death duties in Limerick. Surely that covers the stairs?"
    }},
  {id:"farty",name:"Mr. Farty Pants",sprite:"mr-farty-pants",role:"Crowd control",skill:"Poot",speed:1.08,guard:0,hearts:5,
    detail:"Poot scatters the crowd. Swing your staff or dodge while the gas follows you.",
    quote:"They’ve issued a yellow wind warning for the whole of Clare.",
    replies:{
      pickle:"It was the cabbage. That’s the last time I have it before Mass.",
      crumbs:"Fly upwind, wee lad. Trust me on this.",
      cap:"If that fairy ring starts bubbling, I owe you an apology.",
      clank:"I can do the pipes. You’ll want the windows open.",
      moth:"Tell the moths to stay clear of the naked flame.",
      goat:"I’ve enough wind to get you to Kerry. Hold on to the crown."
    }},
  {id:"mike",name:"Mike McGurk",sprite:"mike-mcgurk",role:"Heavy hitter",skill:"Slam",swingCooldown:42,speed:.9,guard:1,hearts:6,
    detail:"Commit to a slow windup for double damage. Slam deals heavy damage up close.",
    quote:"My hurley’s in the van. This pint’ll have to do.",
    replies:{
      pickle:"My mam says use a coaster. I’ve put a whole floor under it.",
      crumbs:"You’d make a handy corner forward. Mind the sliotar.",
      cap:"I’ll go round the fort. My granny would come back to haunt me.",
      clank:"Give us a reel. I’ll keep time on the door till it comes off.",
      moth:"Can you darn a Galway jersey? I’ve put a shoulder through mine.",
      goat:"I’ll carry you up the stairs if you put me down as a dependent."
    }},
  {id:"mark",name:"Mark McFlurp",sprite:"mark-mcflurp",role:"Wild brewer",skill:"Mix",speed:1.13,guard:0,hearts:4,
    detail:"Fast but fragile. Mix rolls a fiery blast, a wide stun or a healing brew.",
    quote:"It’s a small batch. The rest went through the roof in Sligo.",
    replies:{
      pickle:"Give it a minute. The rest of it was green when I poured it.",
      crumbs:"Fancy a job delivering samples? You’re quicker than the bus to Cork.",
      cap:"A pinch of that mushroom and I could see the Aran Islands from Athlone.",
      clank:"My last bottle whistled The Kesh Jig before the cork went.",
      moth:"Can you taste the heather? No? Try the other sleeve.",
      goat:"He’s gone home. Would Your Majesty care to try the first sip?"
    }}
];
export const fighterById = id => fighters.find(f=>f.id===id) || fighters[0];
export const portrait = f => "./assets/art-staging/dialogue-portraits/portraits/"+f.sprite+".png";
