// Blackthorn Keep is a possible continuation of The Roads Remember. Its
// testimony and endings live entirely in the standalone dungeon session.
const say = speaker => text => ({speaker,text});
const jack=say("Jim"), mel=say("Melvin"), farty=say("Mr. Farty Pants");
const lord=say("Malachy Blackthorn"), clerk=say("Fergus Grimble");
const page=say("In the margin");
const ticket = (flag,...lines) => ({lines,set:{[flag]:true}});

export const keepScenes = {
  brief: {lines:[
    mel("The arch behind the wreck brought us here. Blackthorn Keep. Headquarters of the Hollow Order."),
    farty("Three carts for Ireland this morning. And Edda’s mother couldn’t get two seats in seventeen years."),
    jack("How’s a barrel better company than a woman and her daughter?"),
    mel("Malachy Blackthorn bought the freight road. He keeps the Returning Hare’s First Pour under lock and key."),
    farty("A drop on the public hearth will open the passenger road again. I’ll keep the fire here. You get the bottle."),
    jack("Break in, pinch the First Pour, bring it back to this hearth. Right. Keep two seats for Edda."),
  ],set:{bk_brief:true}},
  melvin:{variants:[
    {when:{bk_done:true},lines:[mel("They’ve offered me the night coach."),jack("Afraid of the dark?"),mel("Afraid of the luggage rack.")]},
    {when:{bk_first:true},lines:[mel("Pour it into the hearth, Jim. It’s a road you’re opening."),jack("I was only smelling it.")]},
    {lines:[mel("The east tower takes the captain’s key. The west sluice drains a passage under the wall."),
      jack("How long have you known the way in?"),mel("I used to deliver here. I’m rather hoping nobody’s expecting me back.")]}]},
  host:{lines:[farty("Granny’s rule. Set a chair for a late arrival and a bowl for a stranger."),
    jack("And if the stranger’s a murderer?"),farty("He’s got to put the knife down to eat the soup, hasn’t he?")]},
  arch:{lines:[page("TRADE TOWN SOUTH. IRELAND NORTH. Beneath the ivy, a line of fresh chisel marks."),
    jack("There’s the distance they scraped off the milestone."),page("One open house at either end.")]},
  docket:{lines:[page("Fortress orders. Ring the east guard bell only if the watch fails to report. Key stays on the captain."),
    page("F. Grimble requests, for a third time, that nobody map the west sluice on the back of this notice."),
    jack("Ah, Fergus. You’ve even drawn a wee fish.")]},
  wet:{lines:[page("Grandmaster Flushmore certifies this culvert fit for human passage in one direction."),
    jack("Which direction?"),page("Away from Grandmaster Flushmore.")]},
  hearth:{variants:[
    {when:{bk_done:true,bk_list:true},lines:[mel("They’ve put all three of them on the board."),jack("There’ll be a crowd at the other end."),mel("That was rather the idea.")]},
    {when:{bk_done:true,bk_jack:true},lines:[jack("Lamplight on the sill. Rain coming sideways. I’d know it anywhere.")]},
    {when:{bk_done:true},lines:[farty("Postcard from Edda. ‘It’s lovely.’"),jack("Told her it was.")]},
    {when:{bk_first:true},lines:[
      farty("Go on, then. Mind the good rug."),
      page("One drop hits the embers. For a moment the whole keep smells of wet coats and turf smoke."),
      mel("I can see the pub, Jim. There’s a fire opposite the door."),
      jack("That’s where I always said I’d put mine."),
      {speaker:"Melvin",text:"The road’s open for everyone. Who goes on the first coach?",choices:[
        {text:"Edda and her mother",set:{bk_done:true,bk_edda:true},lines:[
          farty("Two tickets, number sixty-two. One blue strap mended specially for the occasion."),
          mel("What will you do till the next coach?"),jack("I’ve always wanted to be on this side of the counter. What’ll you have?")]},
        {text:"I’m going home",set:{bk_done:true,bk_jack:true},lines:[
          jack("I owe a man in Ireland for a pint."),mel("One?"),jack("I’ll be back on Thursday. Tell Edda there’s a coach every morning now."),
          farty("I’ll leave your chair out.")]},
        {text:"Read the lost names",when:{bk_tag1:true,bk_tag2:true,bk_tag3:true},set:{bk_done:true,bk_list:true},lines:[
          mel("Bríd Byrne. Con Doyle. Nell Blackthorn."),clerk("They’ll have to stop calling them empty seats now."),
          jack("Leave the doors open. Edda’s bringing her mother. Your Nell can come too."),
          mel("You’re short a chair."),farty("You can have mine."),mel("That’s the second time you’ve done that. I remember both.")]},
        {text:"Give me a moment",end:true}
      ]}
    ]},
    {lines:[page("PUBLIC HEARTH · Returning Hare. First Pour required."),jack("I’ll bring it back. Don’t let the fire go out.")]}
  ]},
  tag1:ticket("bk_tag1",page("A waxed ticket in the guard’s boot. BRÍD BYRNE. Fare paid in full."),
    page("‘I’ve left soup on the hob for Con. Tell him which day he’ll be home.’"),jack("A passenger struck off the books. I’ll keep the name.")),
  confession:{lines:[
    clerk("This is a speaking pipe. Kindly stop putting your eye to it."),
    jack("Fergus Grimble?"),clerk("Deputy registrar. Junior deputy. The key you need is in two halves."),
    clerk("Make Nora’s scales agree with Lot 17 in the west. In the east, stamp the books in the order the work was done."),
    jack("And why would you help us?"),clerk("Because I’ve just had to sign for my own mother. As an empty cask.")
  ],set:{bk_met:true}},
  scale:{lines:[page("Nora’s copy. Lot 17, declared empty. Beam at 40 lb. An empty cask of this size weighs twelve."),
    jack("Load forty pounds. I can send a cask back by pulling it again.")]},
  clock:{lines:[page("Released at seven. Dispatched at nine. Signed back in at eight that same morning."),
    clerk("It’s the order of the jobs, not the hours. Release. Dispatch. Return."),
    jack("That’s the hour Bartley was keeping down in his cellar. He’s sold it twice.")]},
  seal:{lines:[page("Sir Reginald B. Coddington. ‘I did not sign the outward authorization for Ireland.’"),
    page("Beneath it, six pages of practice signatures. On the last, the ink’s gone through."),
    jack("Farty offered that man gravy while the real thief was still at the table.")]},
  tag2:ticket("bk_tag2",page("CON DOYLE. Coach house porter. Refused boarding after his death."),
    page("‘I was very much alive when I joined the queue.’"),jack("I’d be putting that on the complaint form meself.")),
  recipe:{lines:[page("Mike McGurk’s hand. Water. Malt. Hops. Yeast. In Mark’s hand, a potato with a halo."),
    page("The Returning Hare’s first serving goes to the house. All the rest go to the guests."),
    jack("The taste was right at supper. I was pouring it into the wrong opening.")]},
  drain:{lines:[clerk("Feed the copper pipes from the spring. Send the flow to the mill, never down the waste pipe."),
    page("A small map. A east. B north. C west to the mill. Pull the brake lever once the wheel turns.")]},
  charge:{lines:[page("At the trial stamp, stand on the brass ring until the red mark appears under your feet. Then step clear."),
    clerk("The stamp strikes where you WERE. Blackthorn’s seals break the very same way.")]},
  warning:{lines:[lord("Have they told you how a road dies, Jim? One empty coach at a time."),
    lord("I kept the wagons running. Coal. Medicine. Seed. Nobody paid to bring the coach back."),
    jack("So you locked the gate and charged ’em for the key?"),lord("I made sure there would always be a gate.")],set:{bk_warning:true}},
  tag3:ticket("bk_tag3",page("NELL BLACKTHORN. Blue thread through the corner. Mother of Fergus Grimble."),
    clerk("Mum called her brother a thief at supper. My uncle took her off the list before pudding."),
    jack("I’ll read it out where he can hear it.")),
  challenge:{lines:[
    lord("Jim McCladder. Still looking for a pub of your own?"),
    jack("You. ‘I trust you’ll enjoy the journey.’"),
    lord("You saw our wagon behind the pub. I offered you a sample. You kept the lead seal. I’ve been paying for that mistake ever since."),
    jack("I told half the snug and a fella waiting for the bus. Are you bringing them all over?"),
    lord("One private ticket. An inn in Ireland. A fire opposite the door. Leave my freight road alone."),
    jack("A pub where I get to choose who comes through the door, is it?"),
    lord("Of course."),jack("Grand. I choose everybody.")
  ],set:{bk_challenge:true}},
  last:{lines:[clerk("Two seals bind him. When one glows, lead his stamp onto it, then get clear. Strike him between seals."),
    page("The red marks remember your position. A raised mug won’t stop a stamp.")]},
  bottle:{variants:[
    {when:{bk_first:true},lines:[jack("A circle on the wood where the bottle stood. Like a pint waiting for its man.")]},
    {lines:[page("RETURNING HARE · FIRST POUR. The seal under Jim’s tankard handle fits the neck exactly."),
      clerk("I could put the bottle on the wagon. It’ll be there an hour before we send it."),
      jack("I think I’ll carry it. Open the lift to the public hearth."),
      clerk("If you found the three cancelled tickets, read their names before the coach leaves. Someone’s still waiting.")
    ],set:{bk_first:true}}
  ]},
  ghost:{lines:[page("A claim for damages. One suit ruined by a falling keg. One perfectly good Shamrock Brew spilled."),
    jack("He said he’d rather not talk about it."),page("In Melvin’s handwriting, ‘Ow.’")]},
  coda:{variants:[
    {when:{bk_done:false},lines:[page("NO PASSENGERS. Freight to Ireland leaves daily. No waiting on the steps."),jack("They’ve worn the steps away waiting.")]},
    {when:{bk_list:true},set:{bk_ending:true},lines:[page("BLACKTHORN KEEP · The names restored"),clerk("Mother’s written. She says the fare was very reasonable."),jack("Fergus, it was free."),clerk("She’s asked for a receipt.")]},
    {when:{bk_jack:true},set:{bk_ending:true},lines:[page("BLACKTHORN KEEP · The long way home"),jack("Same stool. Same publican. Same tab."),jack("Ah, it’s good to be home.")]},
    {set:{bk_ending:true},lines:[page("BLACKTHORN KEEP · Room for two"),mel("A cart came back this morning. Empty."),jack("How much did it weigh?"),mel("Twelve pounds."),jack("Good.")]}
  ]}
};
