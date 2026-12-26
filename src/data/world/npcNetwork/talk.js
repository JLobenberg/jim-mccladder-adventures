// Everything anybody says.
//
//   beats   play by themselves, once, the first time their `when` holds
//   topics  things Jim can ask; each leaves the menu once heard
//   idle    what they say when there's nothing new (first match wins, lines rotate)
//   SCENES  beats shared by several people: talk to any of them to start it
//
// `q` ties a beat or topic to a questline (quests.js), which is what puts a mark
// over somebody's head. `set` holds short flag names (flags.js adds the prefix).
// Everything heard can be read again in the journal, under People.
// `lines` may be a function of (has) when the wording depends on what happened.
import { ORDERS } from "./flags.js";

export const J = text => ({ speaker: "Jim", text });
export const S = (speaker, text) => ({ speaker, text });
export const N = text => ({ speaker: " ", text }); // narration
const ask = (text, choices) => ({ text, choices });
const opt = (text, lines, extra = {}) => ({ text, lines, ...extra });

const ORDER_LINES = {
  oats: "One sack of oats a week. Cut thin.", wicks: "Five lamp wicks a month. One always comes back.",
  casks: "Six small casks, stamped with a hare.", scale: "One public scale, adjusted.",
  horse: "One loose horse, every Tuesday, not to be remarked on.", hours: "Night hours for eight porters."
};

// All six receipts carry the same address. Town evidence makes the
// deduction possible even when none of the optional prison notes survived.
const remember = ({ memory: m }) => {
  if (m?.copy) return "I found a copy sewn into a coat. Same word. Witnesses.";
  if (m?.file) return "My file called it a statement. All I did was tell the publican what I saw.";
  if (m?.slip) return "My transfer slip said witness. Cell nine to Room nine.";
  if (m?.carbon) return "A carbon on the Goods Road had that wee hare under the ink.";
  if (m?.casks) return "I found a lead hare in a barrel stave on the Goods Road. Same as mine.";
  if (m?.rubbing) return "There was a rubbing of that hare under a bowl where they held me.";
  return "I saw a delivery, told the publican and woke up locked in. I’d call that a witness.";
};

const MINUTE = [
  S("Anselm", "The date’s gone. “Passenger Row. Close the gate tonight. Goods only.” And the coachman on duty was… oh. It was Dieter."),
  S("Anselm", "“Board the three waiting below at the town’s expense until it reopens. Charge to nobody.”"),
  J("Nobody."),
  S("Anselm", "Then somebody copied it out as N. O’Body. And after that, Mr. N. O’Body. Oh dear. He was never a person at all."),
  N("Pinned to the page is a penny. A harp on one side. On the other, a hen."),
  J("An Irish penny. My nan had a jar of them.")
];
const LAST_COACH = [
  "Eleven people and a dog, in the rain, in their good coats.",
  "The man at the arch said goods only. He wouldn’t let them through.",
  "Three of them went below, to wait where it was dry. He said it’d be an hour.",
  "Then he gave me the form. It asked who was waiting. I was frightened, and I wrote: nobody.",
  J("…N. O’Body."),
  "I’ve been saying it ever since. If there’s no Ireland, then I didn’t leave anybody behind."
];

export const PEOPLE = {
  // ------------------------------------------------------------------ Taproom
  lotte: {
    beats: [
      { id: "lotte_hello", q: "so", title: "A room, and a hare", set: { so_start: true, ld_brid: true, ld_ida: true, ld_roisin: true }, lines: [
        "Come in, come in, shut the door. You look starved, the lot of you.", J("Have you a room?"),
        "Where are you from?", J("Ireland."), "Ah. Then it’s already paid for.", J("By who?"), "Nobody.", J("…Right. Well, tell nobody I said thanks."),
        N("Jim sets the little lead hare on the bar."),
        J("My friend’s family brewed this. I got the seal off a pint in Ireland. Seen it about?"),
        "I have. On casks. They only go by after dark.",
        "Try Bríd at the grocer’s, or Ida at the toll. Or Róisín, who makes the barrels, down in Coopers’ Court. Did you eat yet?"] }
    ],
    topics: [
      { id: "lotte_town", ask: "Who runs this town?", lines: [
        "The guilds set the prices. The porters and the carters do the lifting, and fight about who does more of it.",
        "Sit on a bench till evening and you’ll meet them all in here. There’s stew on."] },
      { id: "lotte_motion", ask: "What’s on the slate behind you?", when: { mo_start: false }, set: { mo_start: true }, q: "mo", lines: [
        "That’s the yearly vote. “That Ireland does not exist.” Dieter puts it up every time.",
        J("And it passes?"), "Every year. Then we have sausages.", J("I’m from Ireland."),
        "Are you? Then you’d want to get round a few of them before the vote. I only do the counting. Do you like sausages?"] },
      { id: "lotte_door", ask: "Who bolted the cellar door?", when: { td_doors: true, td_lotte: false }, keep: true, q: "td", lines: [
        J("There’s no bolt on Greta’s side. There’s no bolt on Klaus’s. So what’s in the middle?"),
        "…My cellar stairs.", "I was nineteen. I’d gone down for a jug. And somebody knocked, from under the floor. Three knocks. Very polite.",
        J("And you bolted it."), "I bolted it and I sang so I wouldn’t hear. By morning the brew had burst and they were already shouting at each other.",
        "They each thought the other one did it. And I let them.",
        ask("What do we tell them?", [
          opt("The truth. I’ll sit beside you.", ["All right. Tonight, when they’re both in.", "Will you eat something while you’re waiting?"], { set: { td_truth: 1, td_lotte: true } }),
          opt("It was the frost. Leave it at that.", ["The frost.", "All right. Tonight, when they’re both in."], { set: { td_truth: 2, td_lotte: true } })])] },
      { id: "lotte_room", ask: "Who really paid for my room?", when: { so_laid: true }, set: { so_room: true }, q: "so", quiet: true, lines: [
        "Mr. O’Body. Strays go on his slate. My gran did it, and her aunt before.", J("Strays."),
        "People who come in from nowhere. You’re the fourth since I took over.",
        J("Where did the other three go?"), "They were gone by morning. I thought they’d left early. I never asked.",
        N("Lotte puts a second bolt on the front door that night. This time she tells everybody.")] },
      { id: "lotte_eoin", ask: "Would you take on a quiet lad?", when: { h_eoin_hello: true, ko_home: false }, set: { ko_lotte: true }, q: "ko", lines: [
        J("He’s neat, he’s honest, and he can’t look at porridge."),
        "Can he wash a glass?", J("He sold eels."), "That’s not what I asked you. Ah, send him in. I’ll feed him."] },
      { id: "lotte_call", ask: "Get everybody in here tonight.", when: { so_ready: true }, set: { meet_called: true }, q: "so", title: "Calling the town in", end: true, lines: [
        "Everybody? On a night with no music?", J("Tell them Nobody’s buying."),
        "…Oh, that’s very good. They’ll be here in ten minutes."] }
    ],
    idle: [
      { when: { so_done: true }, lines: ["I’ve wiped the slate clean. Sit down, I’ll get you a bowl.", "Your room’s on me now. Don’t argue. Eat."] },
      { when: { td_lotte: true, td_done: false }, lines: ["Tonight, when they’re both in. Stay near me, would you?"] },
      { when: { phase: 2 }, lines: ["We’re shut. Sit down."] },
      { lines: ["They’ll all be in by evening. Have you had your dinner?", "Eat something. You’re all elbows."] }
    ]
  },
  // ------------------------------------------------------------- Beer and Spirits
  greta: {
    beats: [{ id: "greta_hello", title: "Beer Guild", lines: [
      "That’s Märzen! Brewed in March, kept cold all summer, and the first glass is yours! Go on!",
      J("In Ireland the guest gets the better beer. Irish beer."), "Ha! Then bring me a cask of it, and we’ll taste them side by side! And I’ll win!"] }],
    topics: [
      { id: "greta_klaus", ask: "What’s behind the big door?", set: { td_start: true, td_greta: true }, q: "td", lines: [
        "A cellar! We shared it, Beer and Spirits! Till a CERTAIN PERSON bolted it, the first night of the frost!",
        "There was forty gallons of wedding brew in there, and it froze and it burst! Forty!", J("Whose wedding?"),
        "…That doesn’t matter now.", J("Which certain person?"), "Him! Across the way! With the labels!"] },
      { id: "greta_seal", ask: "Do you know this hare?", lines: [
        "The Returning Hare! That’s the McGuffins! Only a small house, but LOVELY beer! I cried when they shut!",
        J("I came in with one. He’s here on guild business."), "I know he is! I heard him from here!"] },
      { id: "greta_box", ask: "Who opened Mr. O’Body’s account?", when: { so_laid: true, td_done: false, so_minute: false }, set: { td_start: true, td_box: true }, q: "so", quiet: true, lines: [
        "Before my time. It’d be in the guild strongbox. That takes two keys.", J("And you’ve one."),
        "And HE has the other one! And I’m not asking him! He can say good morning to me first!"] }
    ],
    idle: [
      { when: { so_done: true, td_done: true }, lines: ["We’ve named it! The Unbolted! Klaus has a longer name for it! It’s on the back!"] },
      { when: { td_done: true }, lines: ["Pear! In beer! I could’ve been doing that for nine winters!"] },
      { when: { phase: 1 }, lines: ["I always sit here! Who’s looking at him? I’m not looking at him!"] },
      { lines: ["Cold glass! Two fingers of foam! Anybody who tells you different is selling spirits!"] }
    ]
  },
  klaus: {
    beats: [{ id: "klaus_hello", title: "Spirits Guild", lines: [
      "Good day. This is pear spirit. Two casks from one orchard, a year apart. Please do not touch the labels.",
      J("There’s a label on the door says “Door”."), "Yes. It is a door."] }],
    topics: [
      { id: "klaus_greta", ask: "And what’s that door labelled?", set: { td_start: true, td_klaus: true }, q: "td", lines: [
        "“Not Mine.” It was a shared cellar. I owned one half. The other party bolted it, from her side.",
        "Forty gallons were lost. I had grown the pears myself.", J("Greta says you bolted it."),
        "She mentioned me? What did she say, exactly?", J("She was fairly loud about it."), "Ah. Then she is well."] },
      { id: "klaus_box", ask: "Have you a key to the strongbox?", when: { so_laid: true, td_done: false, so_minute: false }, set: { td_start: true, td_box: true }, q: "so", quiet: true, lines: [
        "I have one of the two. They must be turned together.", J("So go over and ask her."), "I have written to her. I have not sent it."] }
    ],
    idle: [
      { when: { so_done: true, td_done: true }, lines: ["I have changed the label on the door. It now says “Ours”. I wrote it four times before I was satisfied."] },
      { when: { td_done: true }, lines: ["I had kept two casks of the pear must for nine winters. She asked me why. I told her."] },
      { when: { phase: 1 }, lines: ["I sit here every evening. The light is good."] },
      { lines: ["The grower and the date go on both ends of the cask. One label may fall off. Two rarely do."] }
    ]
  },
  // ------------------------------------------------------------------ The scales
  nora: {
    beats: [{ id: "nora_hello", title: "The public scales", lines: [
      "Watch the beam. Thirty pounds with the sack. Two for the sacking. What goes in the public book?",
      { choices: [opt("Twenty-eight.", ["Twenty-eight. Correct. I’ll write it down."]), opt("Thirty.", ["No. You take the sack off. It’s twenty-eight."])] }] }],
    topics: [
      { id: "nora_seal", ask: "Ever weigh anything with this hare?", set: { ld_gert: true }, lines: [
        "Six small casks. Declared empty. They weigh empty.", J("But?"), "An empty cask shouldn’t slosh, and these did. I wrote that in the margin. I’m not allowed to open them.",
        "Gert tuned the beam for that customer in the spring. He had a work order. Ask Gert."] },
      { id: "nora_agnes", ask: "You sealed the bakehouse.", when: { sw_start: true, sw_gert: false }, q: "sw", quiet: true, lines: [
        "Fourteen ounces in every pound loaf. I weighed eleven of them, twice. I didn’t want to seal it.",
        J("Could the scale be wrong?"), "No. It’s never been wrong."] },
      { id: "nora_short", ask: "Who else was weighed on it?", when: { sw_done: true }, set: { np_short: true, so_light: true }, q: "sw", quiet: true, lines: [
        "Everybody. Every load since spring. Porters are paid by the pound. They’ve been paid light, every week, by me.",
        J("Why would anybody want a scale that reads light?"), "So a cart could carry something extra, and nobody would see it in the book.",
        J("What’s the something extra?"), "I don’t know. Something that sloshes."] }
    ],
    idle: [
      { when: { sw_done: true, sw_told: 1 }, lines: ["Gert comes at two every day to check the pivot. It doesn’t need it. I haven’t told him to stop."] },
      { when: { sw_done: true }, lines: ["Sixteen to the pound. I test it twice every morning now, and I let people watch."] },
      { when: { phase: 1 }, lines: ["I read the whole day’s book back before I lock it up. Every line."] },
      { lines: ["Both sides watch the beam settle. That way nobody has to take anybody’s word.", "That scale has never been wrong."] }
    ]
  },
  gert: {
    beats: [{ id: "gert_hello", title: "Scale Repair", lines: [
      "A good beam swings free. Even a bit of string at the pivot can cost a baker her… her, um. Breakfast.", J("That’s very specific."), "Is it?"] }],
    topics: [
      { id: "gert_seal", ask: "Do you know this hare?", set: { so_scale: true }, q: "so", lines: [
        N("Gert drops a spanner. He picks it up and drops it again."),
        "That was on a work order. “One public scale, to be adjusted. N. O’Body.”", J("And you did it?"),
        "It was official. It had a… there was a stamp. I thought… it was official."] },
      { id: "gert_confess", ask: "Tell me about the string, Gert.", when: { sw_known: true, sw_gert: false }, keep: true, q: "sw", lines: [
        "It’s only two ounces in the pound. The order said the beam read heavy.", J("Did it read heavy?"), "…No. It was… no. It was right.",
        "And then Agnes got shut down, and I should’ve… I didn’t.", "Eight months, Nora’s been reading out wrong weights. Because of me.",
        ask("So who’s going to tell her?", [
          opt("You are. I’ll stand beside you.", ["…Could you stand slightly in front?"], { set: { sw_told: 1, sw_gert: true, so_scale: true } }),
          opt("I will. You bring the ladder.", ["I’ll… yes. I’ll bring the ladder."], { set: { sw_told: 2, sw_gert: true, so_scale: true } }),
          opt("Let’s start with Agnes.", ["Oh no. Oh, she’ll be so loud."], { set: { sw_told: 3, sw_gert: true, so_scale: true } })])] }
    ],
    idle: [
      { when: { sw_done: true, sw_told: 1 }, lines: ["Two o’clock every day. She says “mind the beam”. I say “I will”. It’s going very well."] },
      { when: { sw_done: true }, lines: ["She let me hold the pound weight. The real one."] },
      { when: { sw_gert: true }, lines: ["Down at the scales. With you. Before I… yes."] },
      { when: { phase: 1 }, lines: ["There’s a squeak in the third stair. I could… no. I’ll leave it."] },
      { lines: ["It’s swinging fine. The beam. Why, did somebody… it’s fine."] }
    ]
  },
  agnes: {
    beats: [
      { id: "agnes_hello", q: "sw", title: "Sealed for short weight", set: { sw_start: true, sw_exhibit: true }, lines: [
        "DON’T touch that seal! They’ll only fine me again!", J("What did you do?"),
        "I baked a pound loaf and it weighs a POUND! That scale says fourteen ounces! Eleven years I’ve been doing this by hand! Look at these arms!",
        J("Those are honest arms."), "Here! Exhibit A! You put that on any other scale in town! And do NOT eat it!"] }
    ],
    topics: [
      { id: "agnes_loaf", ask: "Bríd’s scale says sixteen ounces.", when: { sw_loaf: true, sw_gert: false }, q: "sw", quiet: true, lines: [
        "SIXTEEN! I KNEW it! Didn’t I say it?", "And Nora wouldn’t cheat me! She fined herself once! So it’s the beam!", J("Who minds the beam?"), "Gert does! …Ah no. Not Gert."] },
      { id: "agnes_note", ask: "Could a twist hold a note?", when: { sw_done: true, so_laid: true, so_done: false }, set: { agnes_note: true }, lines: [
        "It’ll hold whatever you like! Who’s it for?", J("Somebody that’s locked up. I don’t know who yet."), "Then I’ll make it a BIG one!"] }
    ],
    idle: [
      { when: { so_done: true }, lines: ["Three dozen before dawn! And one on the side! You know who that’s for!"] },
      { when: { sw_done: true }, lines: ["Mind, it’s HOT! Sixteen ounces! Go on, weigh it!", "Hilda’s getting her pot back tonight, and the biggest loaf she’s ever SEEN!"] },
      { when: { phase: 1 }, lines: ["That’s the flour money I’m drinking! What else would I do with it?"] },
      { lines: ["I still get up at FOUR! My arms don’t know we’re shut!", "There’s people walking past here with no breakfast in them! It’s a CRIME!"] }
    ]
  },
  // ------------------------------------------------------------------- Supplies
  brid: {
    beats: [{ id: "brid_hello", title: "General Goods", lines: [
      "Mind the step, love. You’re one of the three that came over the bridge, aren’t you? I heard.", "It’s oats, string and soap, mostly. But if you want to know anything about anybody, you ask me."] }],
    topics: [
      { id: "brid_seal", ask: "Do you know this hare?", set: { so_oats: true, np_prepaid: true, ld_elsa: true }, q: "so", lines: [
        "On a docket, every Monday. Mr. N. O’Body. One sack of oats, cut thin.", J("How thin?"),
        "He’s very firm on it. I sent decent ones once and he sent a note back. “Thinner.”", J("And you’ve met him?"),
        "I haven’t, and I’ve met everybody. He pays in advance, so I never asked.", "But between ourselves, he buys off Elsa as well. Up Loom Lane. She sews my sacks."] },
      { id: "brid_loaf", ask: "Would you weigh a loaf for me?", when: { sw_exhibit: true, sw_done: false }, set: { sw_loaf: true }, q: "sw", lines: [
        N("Bríd puts Exhibit A on her own little counter scale."), "Sixteen ounces. On the nose.", J("Nora’s says fourteen."),
        "Then Nora’s is wrong. You didn’t hear that from me, love."] },
      { id: "brid_bread", ask: "What’s the loaf with the cross on?", set: { di_bread: true }, lines: [
        "Nobody’s bread, my gran called it. Soda and buttermilk. You cut a cross on top to let the fairies out.",
        J("That’s soda bread. That’s my mam’s bread."), "It’s just bread, love.",
        N("She gives him the heel of it, with butter. It tastes the same.")] },
      { id: "brid_truth", ask: "Who gets the porridge?", when: { so_laid: true, so_done: false }, set: { so_brid: true }, q: "so", quiet: true, lines: [
        J("The account says board for witnesses. I reckon they’re feeding prisoners."),
        "He kept asking for it thinner. I thought he’d a bad stomach.",
        "God forgive me, love. I’ve been starving somebody."] }
    ],
    idle: [
      { when: { so_choice: 1 }, lines: ["One sack by the back door. Thick ones. In case anybody comes up those stairs hungry."] },
      { when: { so_done: true }, lines: ["Cut thick now, with honey in. The docket still says thin. You didn’t hear that from me."] },
      { when: { np_done: true }, lines: ["Shelves are full, love! And did you hear? Maeve’s having Niamh to dinner!"] },
      { lines: ["Half my stock’s stuck in that yard with the strike. I’ve string, love, if you want string.", "If you’re going up the hill road, bring water. And tell me who you see."] }
    ]
  },
  elsa: {
    beats: [{ id: "elsa_hello", title: "Loom Lane", set: { di_sacks_on: true }, lines: [
      "I put one blue thread in every sack I weave. I can tell when one has been used for something else.", J("Does that happen a lot?"),
      "Three are missing at present. If you see them, tell me where. I shan’t be cross."] }],
    topics: [
      { id: "elsa_seal", ask: "Do you know this hare?", set: { so_wicks: true }, q: "so", lines: [
        "Mr. O’Body. Five lamp wicks, every new moon. And every month, one comes back unburnt.",
        J("A different one?"), "The same one. I tied a knot in it last winter, to be certain. It has come back nine times."] },
      { id: "elsa_thread", ask: "Is this your blue thread?", when: { sw_pivot: true, sw_done: false }, set: { sw_thread: true }, q: "sw", quiet: true, lines: [
        "It is. Off an oat sack. See the wax? Where was it?", J("Tied round the pivot of the public scale."),
        "He used whatever was to hand. It’s a very neat bow.", "Gert ties a bow like that. He puts them on everything he mends."] },
      { id: "elsa_sacks", ask: "I found your three sacks.", when: { di_threads: true }, set: { di_sacks: true, schnitzel_coin: { add: 8 } }, lines: [
        J("A pillow, an apron, and a curtain in a cellar."), "A curtain.", N("Elsa sits very straight, and says nothing for a moment."),
        "They may keep them. I only wanted to know where they were.", "Eight coins, for your trouble."] },
      { id: "elsa_row", ask: "Where was Passenger Row?", when: { so_laid: true, so_minute: false }, set: { row_elsa: true }, q: "so", quiet: true, lines: [
        "They changed all the names. Mother said that on Passenger Row you could smell barm on one side and horses on the other."] }
    ],
    idle: [
      { when: { so_choice: 2 }, lines: ["Two threads on the right sack, so they’ll know which one to open. I checked it three times."] },
      { when: { so_done: true }, lines: ["The fifth wick went back burnt this month. I lit it myself."] },
      { when: { phase: 1 }, lines: ["The light’s no good for weaving after six. I sit out here instead."] },
      { lines: ["I stop at four for tea. The neighbours come in then. You may too."] }
    ]
  },
  // -------------------------------------------------------------- Coopers’ Court
  roisin: {
    beats: [
      { id: "roisin_hello", q: "ko", title: "A saucer of milk", set: { ko_start: true }, lines: [
        "Mind the saucer! That’s for the kobold.", J("The what?"),
        "The kobold! In the loft! He sweeps up, he sorts the staves, and he never says a word! Three weeks now!",
        J("And you’ve seen him?"), "You’re not supposed to LOOK! It’s bad luck!", "He gets the cat’s milk now. The cat’s not happy.",
        "Go on up, if you’re brave. Bring something salty. Gran said they like salt."] },
      { id: "roisin_met", q: "ko", title: "About your kobold", when: { h_eoin_hello: true, ko_home: false }, set: { ko_told: true }, lines: [
        J("Your kobold’s a man called Eoin. He sells eels."), "A kobold that does EELS?", J("He’s a man, Róisín."),
        "He can be both! Gran knew a man who was both!", "Will he be wanting the milk?"] }
    ],
    topics: [
      { id: "roisin_seal", ask: "Do you know this hare?", set: { so_casks: true }, q: "so", lines: [
        "The Returning Hare! Gran made the casks for the McGuffins. Said it meant they’d come home.",
        J("Who’s paying for them now?"), "Mr. O’Body. Six small ones a month. And they never do come home.",
        "That’s bad luck, that is. A hare that doesn’t come home."] },
      { id: "roisin_hare", ask: "Eoin’s frightened of that hare.", when: { ko_hare: true }, set: { hare_two: true }, q: "ko", quiet: true, lines: [
        "Gran called it a promise. You send a thing out, it comes back.",
        J("Somebody’s been putting it on doors that only open one way."), N("She takes the branding iron off its hook and puts it in her apron."),
        "Then they can’t have it."] }
    ],
    idle: [
      { when: { ko_home: 3 }, lines: ["He says thank you for the milk now! A kobold that says thank you! Gran would never believe it!"] },
      { when: { ko_done: true }, lines: ["I still put the saucer out. The cat’s delighted. And you never know."] },
      { when: { so_done: true }, lines: ["No more hares for Mr. O’Body. They’re only for casks that come home."] },
      { lines: ["Never whistle near a barrel. Gran lost a finger that way.", "Shh! Hear that? No? That’s him!"] }
    ]
  },
  eoin: {
    beats: [{ id: "eoin_hello", q: "ko", title: "Out of the hay", lines: [
      "Eoin. From Ballyvaughan. I sell eels. I’m sorry about the milk.", J("Jim. How did you end up in the hay?"),
      "I asked where a cart went. Next thing I knew, I was locked in a room with a hatch for a door.",
      "It was six days before I got out. I hid in a load of sacks, and this is where they went."] }],
    topics: [
      { id: "eoin_notes", ask: "Did you leave word for the next one?", q: "ko", quiet: true, lines: has => [
        "I scratched an arrow. I did one on the beam here as well. I wake up and I don’t know where I am.",
        ...(has.memory?.slate ? [J("I read a note. ‘Took me six days. You can have it for free.’"), "Somebody else got out? Oh, that’s great. That’s great."]
          : has.memory?.tally ? [J("Six marks and an arrow. I saw those too."), "You saw them? So it was a real place. I’d started to wonder."]
          : [J("Would you mind if I borrowed the idea?"), "Work away. I’ve a nail here you can have."]) ] },
      { id: "eoin_cell", ask: "What did you see in there?", set: { eoin_cell: true }, q: "ko", lines: [
        "A bowl, a lamp and a hatch. I never saw a face. The sacks had a blue thread in them, and I used to talk to it.",
        J("Was there anybody else?"), "There was knocking, some nights. Three knocks, through the wall.", "I knocked back. I hope they heard."] },
      { id: "eoin_hare", ask: "Do you know this hare?", set: { ko_hare: true }, q: "ko", quiet: true, lines: [
        N("Eoin goes back into the hay."), "Put that away!", J("It’s only a brewery. I know the man. He makes pies."),
        "It’s on the bowl. It’s on the hatch. It’s on the inside of the door, where the handle should be.",
        N("Jim turns the tankard round. After a while the hay comes back out.")] },
      { id: "eoin_home", ask: "You can’t live in hay.", when: { ko_home: false }, keep: true, q: "ko", lines: [
        "I don’t mind the hay.", ask("Who’d have me, though?", [
          opt("Lotte wants somebody for the glasses.", ["A pub? I’m not much of a talker.", J("They’ve plenty of talkers.")], { when: { ko_lotte: true }, set: { ko_home: 1, ko_done: true, give_pebble: { add: 1 } } }),
          opt("Edda has a spare bed, and porters’ work.", ["I can lift. I’d like that. Thank you."], { when: { ko_edda: true }, set: { ko_home: 2, ko_done: true, give_pebble: { add: 1 } } }),
          opt("Stay. Róisín thinks you’re a kobold.", ["I’m not one, though.", J("There’s milk in it.")], { set: { ko_home: 3, ko_done: true, give_pebble: { add: 1 } } }),
          opt("Let me ask around first.", ["No rush. You’re very good."])])] }
    ],
    idle: [
      { when: { so_done: true }, lines: ["When you go up to that arch, I’ll go with you. I’m frightened of it. I’ll go, though."] },
      { when: { ko_home: 1 }, lines: ["A man gave me a coin today, and I’d only brought him his glass."] },
      { when: { ko_home: 2 }, lines: ["Edda doesn’t sleep either. We sit up, and she tells me about the carts."] },
      { when: { ko_home: 3 }, lines: ["I did the staves by height. She says it’s a very good sign.", "That pebble I gave you has the way I came painted on it. I’m no artist."] },
      { lines: ["It’s nice to hear somebody from home."] }
    ]
  },
  // ------------------------------------------------------------- Quay and carts
  ida: {
    beats: [{ id: "ida_hello", title: "Quay Office", lines: [
      "Feet. Thank you. Bridge toll is one coin, waived for anybody who can spell “aqueduct”.", J("A-Q…"), "Go on through."] }],
    topics: [
      { id: "ida_seal", ask: "Seen this hare on anything?", set: { so_horse: true, lh_start: true, lh_ida: true, ld_edda: true }, q: "so", lines: [
        "One bell for a laden wagon. Two for a loose horse. On Tuesdays there is a loose horse.", J("Every Tuesday?"), "She’s very punctual.",
        J("With a hare on her harness?"), "I didn’t ask about the harness, and neither should you.",
        "That is Mr. O’Body’s mark. He paid for our river wall, and we are all very grateful to him. Stand up straight."] },
      { id: "ida_edda", ask: "Edda says your horse has wheels.", when: { lh_both: true, lh_done: false }, set: { lh_admit: true }, q: "lh", quiet: true, lines: [
        "Edda ought to be asleep.", "…It has wheels. The first night I was alone, it was dark, and there was nobody holding the reins. So I wrote “loose horse”.",
        "After that I’d have had to cross it out. I have never crossed anything out."] },
      { id: "ida_flood", ask: "What’s the line on the wall?", set: { di_flood: true }, lines: [
        "That is last spring’s flood. I drew it myself, standing on the desk.",
        J("It’s over my head."), "It was over the school. We got every child out. Then I asked the guilds for a wall, and all four of them said no.",
        "Then Mr. O’Body sent the money. I never asked him why. I should have."] },
      { id: "ida_row", ask: "Where was Passenger Row?", when: { so_laid: true, so_minute: false }, set: { row_ida: true }, q: "so", quiet: true, lines: [
        "It’s in the first toll book. “Passenger Row: third lamp north of the scales. Wait for the bell.”", "There’s no third lamp now. There’s only a coach lane nobody uses."] },
      { id: "ida_truth", ask: "I followed your loose horse.", when: { lh_seen: true, lh_done: false }, keep: true, q: "lh", lines: [
        J("There’s nobody driving. She does the round by herself."), "Then it IS a loose horse.", J("It is."), "I was right.", J("You were completely right."),
        "I’ve felt sick about it for eight months, and I was RIGHT.",
        ask("What do I put in the book?", [
          opt("The truth. Laden cart, no driver.", ["It’ll be read out at the quarter meeting, in front of everybody.", "Good. I’ve a very clear reading voice."], { set: { lh_book: 1, lh_done: true, schnitzel_coin: { add: 8 } } }),
          opt("“Loose horse.” Don’t warn anybody.", ["Very well. It’s true, so I can write it."], { set: { lh_book: 2, lh_done: true, schnitzel_coin: { add: 8 } } })])] }
    ],
    idle: [
      { when: { so_done: true }, lines: ["I’ve sent Mr. O’Body his money back. We shall build our own wall.", "Two bells tonight. And then I’m going to walk along beside her."] },
      { when: { lh_done: true }, lines: ["I leave a lamp out for her now. It’s only good manners."] },
      { when: { phase: 2 }, lines: ["You’re out late. If you must wait for that horse, wait on the bench, and keep quiet."] },
      { lines: ["No running on the bridge. That goes for grown men."] }
    ]
  },
  edda: {
    beats: [
      { id: "edda_tag", title: "A luggage label", when: { so_tags: true }, set: { edda_tag: true, edda_tickets: true, give_camomile: { add: 1 } }, lines: [
        N("Jim puts a luggage label on the table. “N. Farrell. Two seats.”"), "…That’s her writing.",
        J("It was on a peg, up at the old yard. Somebody’s kept the dust off it."), "Two seats. That was hers, and that was mine.",
        N("Edda puts it in her pocket, and keeps her hand on it."),
        "I still polish her shoes, you know. They’re there by the door.", "Take this. It’s only camomile. It might help you sleep."] },
      { id: "edda_hello", title: "Porter’s Rest", lines: [
        "Come in, I’m not asleep. I’m never asleep.", "My father counted carts to drop off. Trouble was, he’d wake up to count them back."] }
    ],
    topics: [
      { id: "edda_carts", ask: "What do you count?", set: { lh_start: true, lh_edda: true, ld_ida: true }, q: "lh", lines: [
        "There are six carts in Maeve’s yard. Some nights, seven go past my window.", J("Ida says there’s a loose horse."),
        "Loose horses don’t have iron tyres. I know what I heard.", "It’s Tuesdays, after the last lamp. You could wait on the bench by the quay."] },
      { id: "edda_tickets", ask: "You don’t laugh when I say Ireland.", set: { edda_tickets: true }, lines: [
        "My mother had two tickets. Hers and mine. I was eight.", "They shut the road the night we were going. She kept her good shoes by the door for seventeen years.",
        J("I’m sorry."), "So no. I don’t laugh."] },
      { id: "edda_eoin", ask: "Have you a spare bed?", when: { h_eoin_hello: true, ko_home: false }, set: { ko_edda: true }, q: "ko", lines: [
        J("He’s quiet. He’s been a kobold."), "Does he sleep?", J("Not much."), "Then he’ll be company for me. Send him over."] },
      { id: "edda_seven", ask: "I followed the seventh cart.", when: { lh_seen: true }, set: { lh_told: true }, q: "lh", quiet: true, lines: [
        J("It’s a horse on her own. She stops at the doors and people load her in the dark."), "On her own?",
        "I always pictured a driver. I’d given him a face and everything.", "Seven, then. I’ll say goodnight to her."] }
    ],
    idle: [
      { when: { so_done: true }, lines: ["I slept last night. Four hours."] },
      { when: { phase: 2 }, lines: ["Four. Five. Six. …Ssh."] },
      { when: { phase: 1 }, lines: ["I like the square at this hour, when they’re all going home."] },
      { lines: ["You can sit, if you like. It’s quiet till the carts come in."] }
    ]
  },
  ernst: {
    beats: [{ id: "ernst_hello", title: "The boatman", lines: [
      "Forty years I rowed this river. Then they built a bridge, forty feet from my boat. Forty!", J("Where would you have put it?"), "Anywhere! There’s a whole river!"] }],
    topics: [
      { id: "ernst_carrots", ask: "Why are there carrots on the wall?", set: { di_carrots: true, lh_start: true }, lines: [
        "The children leave them. For the night horse.", J("Do they ever see who’s driving?"), "They say there’s nobody. They say she takes the carrot and keeps on walking.",
        "In my day they’d have been out in a boat."] },
      { id: "ernst_fares", ask: "Do you still get any fares?", set: { di_sock: true, give_sock: { add: 1 } }, lines: [
        "The odd Sunday. They want to see the bridge. From MY boat.", "One of them left a sock behind. You have it. I’m sick of looking at it."] },
      { id: "ernst_row", ask: "Did your father row passengers?", when: { so_laid: true, so_minute: false }, set: { row_ernst: true }, q: "so", quiet: true, lines: [
        "Eleven of them, last load ever. Trunks, a dog, a clock. “Up past the scales,” he told them, “and stop at the smell of horse.”",
        "He waited all that night to row them back. There was no bridge then, you see."] }
    ],
    idle: [
      { when: { so_done: true }, lines: ["If that road opens there’ll be people with trunks. You’d want a boat for that. Not a bridge."] },
      { when: { phase: 1 }, lines: ["It’s worse in the evening. The sun comes right through it."] },
      { lines: ["There it is. The bridge. Go on, walk over it. Everybody does."] }
    ]
  },
  // ------------------------------------------------------------- Freight Exchange
  fritz: {
    beats: [{ id: "fritz_hello", title: "Freight Office", lines: [
      "Oh! Sorry. You haven’t brought a letter, have you?", J("No."), "Oh, thank goodness. Sorry. Sit anywhere. Not there. Sorry."] }],
    topics: [
      { id: "fritz_hours", ask: "Who pays for the night work?", set: { so_hours: true, np_start: true, np_fritz: true }, q: "np", lines: [
        "It’s a standing authorisation. “Night hours. N. O’Body.” I sign it every Tuesday.", J("What’s it for?"),
        "I… don’t know. I don’t read it. There’s so much of it.", J("And the porters aren’t getting paid."), "Aren’t they? Oh no. They never said!",
        N("One of the desk drawers is so full that it hums when he leans on it. He looks away from it very quickly.")] },
      { id: "fritz_seal", ask: "Do you know this hare?", when: { so_hours: false }, set: { so_hours: true }, q: "so", lines: [
        "It’s on the night docket. Mr. N. O’Body. I sign for him.", J("Why don’t they sign for themselves?"), "I should have asked that. Shouldn’t I? Sorry."] },
      { id: "fritz_drawer", ask: "It’s about the drawer, Fritz.", when: { np_letters: true, np_done: false }, q: "np", quiet: true, lines: [
        "I was going to open them. I was. I kept thinking, tomorrow.", J("They’re from Niamh. She asked eleven times."), "…I filed them under Weather. It’s where I put things I can’t do anything about."] }
    ],
    idle: [
      { when: { so_done: true }, lines: ["I read it this time, all of it, and I didn’t sign! My hands are still shaking."] },
      { when: { np_done: true }, lines: ["I open one every morning now. They’re not all bad! Some of them are only bills!"] },
      { when: { phase: 1 }, lines: ["I’ll go home soon. I’ll just do this one. And this one."] },
      { lines: ["Sorry, sorry, I’ll be with you in a minute. Is it urgent? Don’t tell me if it’s urgent."] }
    ]
  },
  maeve: {
    beats: [{ id: "maeve_hello", title: "Carters’ Hall", lines: [
      "You a porter? No? Then take the other end of this.", N("Jim takes the other end of it. It’s extremely heavy."),
      "Down there. Good. What do you want?"] }],
    topics: [
      { id: "maeve_stop", ask: "Why has the yard stopped?", set: { np_start: true, np_maeve: true }, q: "np", lines: [
        "Niamh. I taught that girl to lift. One Wednesday she sat down on a crate, and she hasn’t got up since.", J("What does she want?"),
        "She never said! She never asked! She just stopped!", "And I’ve a cart gone missing every Tuesday, and back every Wednesday with mud on it. Nobody’ll tell me who has it."] },
      { id: "maeve_row", ask: "What’s up past the coach house?", when: { so_minute: true }, set: { maeve_road: true }, q: "so", quiet: true, lines: [
        "Nothing. A lane. It’s off the rota.", J("Off it since when?"), "Since always. There’s a gap at the top of the rota where it used to be."] }
    ],
    idle: [
      { when: { so_done: true }, lines: ["The north lane’s back on the rota. Top line.", "Nobody goes past that arch without a pass and two lamps. That includes your two friends."] },
      { when: { np_done: true }, lines: ["She’s coming to dinner. First time since the stoppage. Don’t make a fuss about it."] },
      { when: { phase: 1 }, lines: ["Same crates as yesterday. Not one of them moved."] },
      { lines: ["First cart over checks the stones. Last cart lights the lamp. That’s the rule."] }
    ]
  },
  niamh: {
    beats: [{ id: "niamh_hello", q: "np", title: "On strike", set: { np_start: true, np_niamh: true, ld_fritz: true }, lines: [
      "Get off that crate. We’re on strike.", J("All of ye?"), "All eight of us.",
      "Every Tuesday, after dark, we load a cart. And nobody pays us for it.", J("Nobody… or Nobody?"), "What’s the difference? We’re not getting paid.",
      "I wrote to Fritz about it. Eleven times. He’s the one signs for the work. Go and ask HIM."] }],
    topics: [
      { id: "niamh_seal", ask: "Is this hare on the night crates?", set: { so_hours: true }, q: "so", lines: [
        "On every one. Here’s the chit. “Night hours, eight porters. Charge to N. O’Body.”", J("What’s in them?"),
        "How would I know? They’re heavier than they should be. And one of them hummed.", J("Hummed?"), "That’s what I said."] },
      { id: "niamh_maeve", ask: "Maeve says you never asked.", when: { np_maeve: true, np_done: false }, q: "np", quiet: true, lines: [
        "Never ASKED?", "I asked eleven times! I just didn’t ask HER. I shouldn’t have to. She’s Maeve."] },
      { id: "niamh_short", ask: "You’ve been paid light since spring.", when: { np_short: true }, set: { np_told_short: true }, q: "np", quiet: true, lines: [
        J("The scale was two ounces out in the pound. Nora only just found out."), "Two ounces. In the POUND.", N("Niamh works it out on her fingers."),
        "That’s a cow. That’s a whole COW I’ve carried for free."] }
    ],
    idle: [
      { when: { so_done: true }, lines: ["Next Tuesday we’re loading it out in the open, with the lamps lit. Let him complain."] },
      { when: { np_deal: 1 }, lines: ["There’s a night book now. Every name, every hour. I check it."] },
      { when: { np_done: true }, lines: ["Mind your back! Coming through!"] },
      { when: { phase: 1 }, lines: ["Edda counts out loud. All night. And I’ve work in the morning. Well, I haven’t."] },
      { lines: ["A month I’ve been sitting here. I’m not getting up first."] }
    ]
  },
  // ------------------------------------------------------------ Coaches and paper
  dieter: {
    beats: [{ id: "dieter_hello", title: "No such place", lines: [
      "Where are you from, then?", J("Ireland."), "Ireland! HA! And after lunch shall I hitch up the moon?", J("I was there for a pint."),
      "HA! A pint in Ireland! And did the fairies pour it for you?"] }],
    topics: [
      { id: "dieter_motion", ask: "What have you against Ireland?", set: { mo_start: true }, q: "mo", lines: [
        "Nothing! There’s nothing there to be against!", "No such place! Never was! I move it every year, and every year it passes!",
        J("What if I brought you an Irishman?"), "HA! And I’ll bring you a unicorn!"] },
      { id: "dieter_luggage", ask: "Whose is all this luggage?", set: { dieter_lug: true }, lines: [
        "It’s… props. For a play.", J("What’s the play?"), "It’s about luggage.",
        N("There are eleven pieces. Somebody dusts them.")] },
      { id: "dieter_horse", ask: "Is the night horse one of yours?", when: { lh_seen: true }, set: { lh_dieter: true }, q: "lh", quiet: true, lines: [
        "Punctual. Her gran pulled the last coach. I never taught her the round. She just goes.",
        "I leave the gate open for her, and water in the bucket. I’ve never asked where she goes."] },
      { id: "dieter_night", ask: "What happened on Closing Night?", when: { so_minute: true, so_dieter: false }, keep: true, q: "so", lines: [
        "Nothing! Nothing happened! It closed, that’s all!", { choices: [
          opt("You left them waiting.", ["…Get out of my coach house.", "No. Take this first.",
            N("He throws a key at him."), "That’s the back door. Go and look for yourself."], { set: { so_dieter: 2, so_hard: true, yard_open: true } }),
          opt("Edda’s mother kept her good shoes out.", ["…Seventeen years. I know. I walk the long way round so as not to pass the door.", ...LAST_COACH, "Here. The back door. It’s all still up there. I sweep it."], { when: { edda_tickets: true, so_tags: false }, set: { so_dieter: 1, yard_open: true } }),
          opt("There’s a peg up there with your name on.", ["…You went up.", J("You keep it very clean."), ...LAST_COACH, "I sweep it on Sundays. Nobody knows."], { when: { so_tags: true }, set: { so_dieter: 1, yard_open: true } }),
          opt("Another time.", ["Good! Grand! Another time!"])] }] },
      { id: "dieter_sorry", ask: "I read what’s on the wall.", when: { so_hard: true, yard_read: true, so_done: false }, set: { so_dieter: 1, so_mended: true }, q: "so", quiet: true, lines: [
        J("You didn’t shut the road. You were only the one driving on it."), ...LAST_COACH, J("You were only a lad."), "I was. I was only a lad."] }
    ],
    idle: [
      { when: { so_done: true, phase: 0 }, lines: ["She’ll need a wash, the old coach. And four new wheels.", "Next year I’ll move that Ireland has terrible weather! HA!"] },
      { when: { so_done: true }, lines: ["No motion this year. It’s very quiet, isn’t it?"] },
      { when: { so_dieter: 1 }, lines: ["If you’re telling them tonight, I’ll be there. I should be there."] },
      { when: { phase: 1 }, lines: ["Same motion as last year! Same motion as every year! Who’s buying?"] },
      { lines: ["No passengers. No passengers since I was a lad. I just like the smell of the leather."] }
    ]
  },
  anselm: {
    beats: [
      { id: "anselm_hello", title: "The Town Archive", lines: [
        "A visitor! Oh, sit down, sit down! Not there. Or there. Would you like to see the river maps?", "Nobody ever comes in here.", J("I keep hearing about him."), "Who? …Oh! Oh, I see. Nobody! Yes. Oh, that’s very good."] }
    ],
    topics: [
      { id: "anselm_orders", recall: ORDERS.map(o => "so_" + o), ask: "Can you lay these orders side by side?", when: { so_four: true, so_laid: false }, keep: true, q: "so", lines: has => [
        N("Anselm moves a great heap of paper from one table to another."),
        ...ORDERS.filter(o => has("so_" + o)).map(o => S("Anselm", ORDER_LINES[o])),
        N("Under each total, the same tiny print. “Board per head. No visitors. Escort to be paid separately.”"),
        ask("One customer. What’s he keeping down there?", [
          opt("He’s opening an inn.", ["An inn with no visitors? No, no. That can’t be it."], { again: true }),
          opt("He’s keeping a horse.", ["A horse wouldn’t need an escort. I don’t think. No."], { again: true }),
          opt("He’s keeping people.", [
            "Here’s the rest of the stamp. “Witnesses. Hold separately.”", J(remember(has)),
            "Then it’s a prison. Oh dear. The whole town’s been supplying a prison.", J("And none of ye noticed."), "Each of us noticed one sack.",
            "The first page will be in the guild strongbox. Greta has one key and Klaus has the other, and they haven’t spoken in nine winters.",
            "But there’s an address as well! Passenger Row. It’s not on any map now. Find out which house it was, and I can look it up here."], { set: { so_laid: true } })])] },
      { id: "anselm_row", ask: "About Passenger Row…", when: { so_laid: true, so_minute: false }, keep: true, q: "so", lines: [
        ask("Say which house stands there now, and I’ll find the drawer.", [
          opt("The Old Coach House.", ["Barm on one side, horses on the other. Of course it is! Oh, well done!", N("He pulls at the drawer. It sticks, and then it opens."), ...MINUTE], { set: { so_minute: true, so_via: 1 } }),
          opt("The Quay Office.", ["Let me see… no. That’s knitting patterns. Rather nice ones."], { again: true }),
          opt("The Barm House.", ["No, that’s… oh, that’s where my lunch went. No, not there."], { again: true }),
          opt("I’ll ask around.", ["Oh, do. Try the ones whose families have been here longest. Ida, or Elsa, or Ernst."])])] },
      { id: "anselm_hand", ask: "Who wrote these orders?", when: { so_minute: true }, set: { so_hand: true }, q: "so", quiet: true, lines: [
        "The oats, the wicks and the casks are all in one old handwriting. Pages of it.", "The scale, the toll and the night work are new, since this spring. Somebody else wrote those. With better ink.",
        J("So the town was only feeding three people. And then somebody else started using the account."), "Yes. For something worse, I think."] },
      { id: "anselm_ireland", ask: "Do you think Ireland’s real?", when: { mo_start: true }, lines: [
        "Oh, I couldn’t possibly say. There’s no file.", J("That’s not a no."), "No. It isn’t, is it?"] }
    ],
    idle: [
      { when: { so_done: true }, lines: ["I’ve started a drawer for Ireland! There’s nothing in it yet. Would you write something for me?"] },
      { when: { phase: 2 }, lines: ["Open till somebody comes. And here you are! I can go to bed!"] },
      { lines: ["Did you know this street’s had four names? Oh, you’re not in a hurry, are you? The first one was…"] }
    ]
  },
  // ------------------------------------------------------------------ The lads
  farty: {
    beats: [{ id: "farty_hello", title: "Guild of the Flatus", lines: [
      "Jim! I’ve filed my papers with the Guild of the Flatus.", J("In triplicate?"), "Downwind."] }],
    topics: [
      { id: "farty_business", ask: "How’s the guild business?", lines: [
        "I’m asking them to stand behind Granny’s house. Two seconders and a quiet evening.", J("Have you the seconders?"), "I’ve Hilda. She says I’m very good for the dough.", J("And the quiet evening?"), "One thing at a time, Jim."] },
      { id: "farty_hare", ask: "Somebody’s buying casks with your hare.", when: { so_casks: true, so_done: false }, set: { farty_hare: true }, lines: [
        "Not I. I’ve been drinking out of the same six since Granny.", "She only put that mark on a thing if she’d feed whoever carried it.", J("We’ll get it back."), "I’d sooner know who’s going hungry on the strength of it."] },
      { id: "farty_laid", ask: "They’re charging for witnesses.", when: { so_laid: true, so_done: false }, lines: [
        "They’ve put a price on witnesses?", J("Board per head. No visitors."), N("Mr. Farty Pants puts his pie down. Jim has never seen him do that."), "You find me the door, Jim. I’ll bring the gravy."] }
    ],
    idle: [
      { when: { so_done: true }, lines: ["Ho ho! What a night! I haven’t eaten like that since Granny’s!"] },
      { when: { phase: 1 }, lines: ["This table rocks. And don’t tell me it’s the floor."] },
      { lines: ["The bread’s risen twice since I came in. I take no credit."] }
    ]
  },
  melvin: {
    beats: [{ id: "melvin_hello", title: "A list of names", lines: [
      "I’ve been very polite. Two of them have fainted.", J("It’s the face, Melvin."), "I did wonder. I thought it might be the list."] }],
    topics: [
      { id: "melvin_list", ask: "Any luck with your names?", set: { melvin_list: true }, lines: [
        "“Gone home.” It’s beside every one of them. The same two words, in the same hand.", J("And did they?"), "I asked what road they took. That’s where it goes quiet."] },
      { id: "melvin_hand", ask: "Would you know this handwriting?", when: { so_hand: true }, lines: [
        "The old hand, no. The new one’s using company ink. It doesn’t blot. I always rather resented that.", J("Blackmalt’s?"), "I said the ink, Jim. Ink gets about."] },
      { id: "melvin_eoin", ask: "I found a man who got out.", when: { h_eoin_hello: true }, set: { melvin_eoin: true }, lines: [
        "Would he mind being written down? I’ve kept a page for people who got home. It’s blank.", J("He’s not home yet."), "Then I’ll use pencil."] }
    ],
    idle: [
      { when: { so_done: true }, lines: ["Three people, waiting below. I’d like to find out their names."] },
      { when: { phase: 1 }, lines: ["Mr. Pants is telling them the one about the hen. I’m the hen."] },
      { lines: ["Third cupboard, bottom shelf. …Sorry. It’s just something I say in offices."] }
    ]
  }
};

// ------------------------------------------------------------------ Shared scenes
export const SCENES = [
  { id: "sw_scene", q: "sw", title: "Sixteen to the pound", who: ["nora", "gert", "agnes"], when: { sw_gert: true, sw_done: false, phase: 0 },
    set: { sw_done: true, schnitzel_coin: { add: 6 }, garden_pretzels: { add: 2 } }, lines: has => [
      ...({
        1: [S("Gert", "The beam’s two ounces light. I did it. There was a work order. I should’ve said. I’m saying."), S("Nora", "Show me."),
          N("She reads the order twice. Then she climbs up and takes the thread off herself."),
          S("Nora", "You signed it."), S("Gert", "I sign everything I do."), S("Nora", "…Yes. You do. Two o’clock tomorrow. Bring your tools, and no string.")],
        2: [J("The beam’s two ounces light, Nora. Gert was told to do it, and he did."), S("Nora", "Eight months."), S("Gert", "I was going to say."), S("Nora", "When?"), S("Gert", "Fridays."),
          N("She climbs up and takes the thread off. She doesn’t look at him. Then she hands him the ladder to carry.")],
        3: [S("Agnes", "TWO! OUNCES!"), N("Every window on the square opens."), S("Agnes", "MY LOAVES ARE SIXTEEN OUNCES AND SO IS EVERY WORD I’M SAYING!"),
          S("Nora", "…The beam is wrong."), N("Nobody says anything. Gert looks at his boots."), S("Nora", "I was wrong. Agnes, I was wrong. Would you say it again, please, so it goes in the book?")]
      }[has.num("sw_told")] ?? []),
      N("Nora crosses the square and breaks the bakehouse seal with her own key."),
      S("Agnes", "Get in here, all of you. I’ve eight months of bread to do.")] },
  { id: "td_scene", q: "td", title: "Two sides of a door", who: ["greta", "klaus", "lotte"], when: { td_lotte: true, td_done: false, phase: 1 },
    set: { td_done: true, drink_stout: true, garden_foam: { add: 2 } }, lines: has => [
      ...(has.num("td_truth") === 1 ? [
        S("Lotte", "It was me. I bolted it. I was frightened, and then I was ashamed, and then you were both so busy."),
        S("Greta", "Nine winters."), S("Klaus", "Nine winters and four months."), S("Greta", "You kept count?"), S("Klaus", "Yes."),
        S("Lotte", "I’m sorry. I’d have told you, only you’d stopped being in the same room to tell."), N("Greta reaches over and pulls her sister’s hair, once, quite hard. That seems to settle it.")
      ] : [
        S("Lotte", "Jim’s been down to look. It was the frost. Shot the bolt straight across."), S("Greta", "Frost. Shot a bolt."), S("Klaus", "Sideways."), S("Greta", "…It was a very cold winter."), S("Klaus", "Exceptionally."),
        N("They both look at Lotte. Neither of them says it.")
      ]),
      S("Klaus", "I still have two casks of the pear must."), S("Greta", "I still have the yeast."), S("Lotte", "…I still have the key."),
      N("There’s stout on the house. By closing time they’re arguing about the recipe.")] },
  { id: "td_strongbox", q: "so", title: "The guild strongbox", who: ["greta", "klaus"], when: { td_done: true, so_laid: true, so_minute: false },
    set: { so_minute: true, so_via: 2 }, lines: [
      S("Greta", "Two keys."), S("Klaus", "Two keys."), J("Ye’ve been practising that."),
      N("They turn them together. There’s one old ledger inside. Greta sends for Anselm to read it."), ...MINUTE] },
  { id: "np_scene", recall: ["np_short"], q: "np", title: "Eleven letters", who: ["maeve", "niamh", "fritz"], when: { np_heard: true, np_done: false },
    set: { np_done: true, schnitzel_coin: { add: 10 } }, lines: has => [
      N("Jim fetches the three of them to one crate, and puts eleven unopened letters on it."),
      S("Maeve", "What are those?"), S("Niamh", "That’s me asking."), S("Fritz", "I filed them."), S("Maeve", "Under what?"), S("Fritz", "…Weather."),
      ...(has("np_short") ? [J("And the scale’s been light since spring. The porters are owed two ounces in every pound."), S("Maeve", "On MY loads?")] : []),
      { speaker: "Maeve", text: "Well? What do we do about it?", choices: [
        opt("Write it down. Charge whoever ordered it.", [
          J("Mr. O’Body pays in advance. Bríd says he always has. There’s years of it sitting there."), S("Fritz", "There’s… oh! There is! Oh, there’s a LOT."),
          S("Niamh", "A night book. Names, hours, what was in the crate."), S("Maeve", "On the desk. Open.")], { when: { np_prepaid: true }, set: { np_deal: 1 } }),
        opt("Carters pay half. The office pays half.", [S("Maeve", "Half!"), S("Niamh", "Half, and dinner."), S("Maeve", "…Half and dinner.")], { set: { np_deal: 2 } }),
        opt("No more night work. Daylight or nothing.", [S("Niamh", "Suits me."), S("Fritz", "I’d have to write and tell him. Oh dear. …No. I’ll do it.")], { set: { np_deal: 3 } })] },
      S("Maeve", "You could have asked ME, you know."), S("Niamh", "You could have noticed."),
      N("Maeve picks up one end of a crate. After a moment, Niamh picks up the other.")] },
  { id: "meeting", recall: ["ko_done", "h_eoin_hello", "td_done", "sw_done", "np_done", "lh_done", "row_ernst", "di_bread", "so_brid", "di_sacks"],
    q: "so", title: "The motion before the house", who: ["lotte", "dieter"], when: { meet_called: true, so_done: false, phase: 1 },
    set: has => ({ so_done: true, mo_start: true, mo_done: true, mo_carried: carries(has), mug_tier: Math.max(3, has.mug), schnitzel_coin: { add: 20 } }), lines: has => {
      const { against, forIt } = votes(has, true), carried = carries(has);
      return [
        S("Lotte", "Quiet! Nobody’s buying, and he’s asked for the floor. Dieter first. The usual motion."),
        S("Dieter", "That Ireland…"), N("He stops. It’s the first time anybody has heard him stop."),
        J("Before ye vote. Who here sells to Mr. O’Body?"),
        N("No hands. Then Bríd’s. Then all the rest, one after another."),
        S("Bríd", "Oats."), S("Elsa", "Wicks."), S("Róisín", "Casks."), S("Gert", "…A scale."), S("Ida", "Tolls. He paid for the river wall."), S("Fritz", "I signed it. I signed all of it."),
        S("Mr. Farty Pants", "That’s Granny’s hare on those casks. It meant supper for whoever carried them. I’d like it back."),
        J("I saw a delivery I wasn’t meant to see. They locked me up. Your bills say “board for witnesses”. I’d like to know who else they’ve got."),
        ...(has("ko_done") && has("h_eoin_hello") ? [S("Eoin", "The porridge was very thin, missus."), S("Bríd", "God forgive me, love. I didn’t know."), S("Eoin", "You weren’t to know.")] : []),
        S("Anselm", "The minute mentions three waiting below. The account’s still open. That’s all we know."),
        S("Melvin", "Would you have their names? I’ve a list, you see. Some of it’s missing."),
        ...(has("td_done") ? [S("Lotte", has.test6 && has.num("td_truth")===2 ? "It wasn’t frost. I heard knocking and bolted the door myself. I’m sorry." : "I heard them knocking, years ago. I was frightened, and I bolted the door. I’m sorry.")] : [N("Behind the bar, Lotte has gone very white. She doesn’t say why.")]),
        S("Maeve", "Then we stop the orders. Tonight."), S("Bríd", "And if there’s somebody down there now? What do they eat?"),
        { speaker: " ", text: "The whole town looks at Jim.", choices: [
          opt("Stop it all. Not one more sack.", [S("Bríd", "Then I’ll keep one by the back door. Thick. In case anybody comes up hungry."),
            S("Niamh", "And when he sends somebody to ask where his oats are, we’ll all be awake.")], { set: { so_choice: 1 } }),
          opt("Send better food, and a note inside.", [S("Agnes", has("sw_done") ? "I’ll bake it in a twist! Give me an HOUR!" : "I’ll break that seal with my own TEETH! Give me an hour and an oven!"),
            S("Elsa", "Two blue threads on the right one. So they know which to open."), J("Put this in. “We heard you. Keep knocking.”")], { set: { so_choice: 2 } }),
          opt("Send it as usual. Then follow it.", [S("Ida", "I shall write: loose horse."), S("Edda", "I’ll count."),
            S("Maeve", "And I’ll have six people near that arch. With crowbars.")], { set: { so_choice: 3 } })] },
        S("Lotte", "There’s still a motion."),
        N("Dieter gets up. He looks at the slate for a long time. Then he licks his thumb and rubs out one word."),
        N("It says: “That Ireland does exist.”"), S("Dieter", has.num("so_dieter") === 1 ? "I’ve been as far as the door. I’d like to go a bit further. Seconders?" : "I’ve been as far as the door. That’s all I’m saying. Seconders?"),
        S("Lotte", `For the motion, ${against.length}. Against, ${forIt.length}.`),
        ...(carried ? [S("Lotte", "Carried. …Carried! Somebody write down what day it is!"), N("Edda has gone to the door for a bit of air. She’s wearing very good shoes.")]
          : [S("Lotte", "Not carried."), N("But this time nobody laughs.")]),
        S("Lotte", "Here, this was my gran’s. It’s pewter. You have it."),
        S("Mr. Farty Pants", "Ho ho! Well, that was thirsty work! Who’s hungry?")];
    } }
];

function carries(has) { const { against, forIt } = votes(has, true); return against.length > forIt.length; }

// How each of them would vote tonight on “Ireland does not exist”, and why.
export const VOTERS = {
  edda: [() => true, "Always has"], roisin: [() => true, "Believes in everything"], greta: [() => true, has => (has("td_done") ? "Voting with Klaus" : "Klaus is for it")],
  klaus: [has => has("td_done"), "Voting with Greta"], lotte: null, dieter: null,
  nora: [has => has("sw_done"), "Weighed the evidence"], agnes: [has => has("sw_done"), "Her honest scale said so"],
  gert: [has => has("sw_done"), "Voting with Nora"], niamh: [has => has("np_done"), "Jim got it in writing"],
  maeve: [has => has("np_done"), "Whatever Niamh says. Don’t tell Niamh"], fritz: [has => has("np_done"), "Read the question this time"],
  ida: [has => has("lh_done"), "Prefers a true entry"], ernst: [has => has("row_ernst"), "Da rowed them over"],
  brid: [has => has("di_bread") || has("so_brid"), "It was the bread"], elsa: [has => has("di_sacks"), "Jim counts carefully"],
  anselm: [has => has("so_minute"), "It has been filed"], eoin: [() => true, "Is from there"]
};
export function votes(has, atMeeting = false) {
  const against = [], forIt = [];
  for (const [id, rule] of Object.entries(VOTERS)) {
    if (!rule || (id === "eoin" && !has("ko_done"))) continue;
    (rule[0](has) ? against : forIt).push(id);
  }
  // Lotte only counts. Dieter moves it every year, and on the last night he doesn't.
  (atMeeting ? against : forIt).push("dieter");
  return { against, forIt };
}

// ------------------------------------------------------------------- Neighbours
export const SMALLTALK = {
  otto: [[{ np_done: true }, ["It’s all come in! Bands, taps, the good staves!"]], [{}, ["Three crates of my stock are stuck out in that yard. I can see them from the door."]]],
  sean: [[{ td_done: true }, ["Greta AND Klaus were in for hops. Together. They argued the whole time, same as the old days."]], [{}, ["Rub a cone between your palms. If it smells of hay, I’ll take the whole sack back."]]],
  finn: [[{}, ["Try a grain. If it crunches like toast, the malt’s ready."]]],
  hilda: [[{ sw_done: true }, ["My pot’s come home, under a loaf the size of a child."]], [{}, ["I lend Agnes yeast in a little brown pot. It’s been sitting here looking at me since they sealed her.", "That lane behind me? Smells of barm on this side and horse on the other. Always has."]]],
  una: [[{}, ["Double seams down the sides. The cellar lads carry more in their aprons than most people carry in a sack."]]],
  klara: [[{}, ["See the red thread on the latch? It means don’t come in wearing white."]]],
  oisin: [[{}, ["I patch the awnings at dawn. By breakfast I can tell which stall sells hot pies by the smell of the cloth."]]],
  conor: [[{ so_done: true }, ["I’ve been down to listen, behind the back wall. I knocked. Three times. I’ll knock every night till somebody knocks back."]], [{}, ["Stout for the walk, water for the morning. You’ll be glad you bought both."]]],
  maire: [[{ sw_done: true }, ["Twists! Hot twists! Get them while they’re hot!"]], [{}, ["I sell bread, when there’s bread. There’s been none since they sealed Agnes."]]],
  lorenz: [[{ np_done: true }, ["Pears, Tuesday. Canvas, Wednesday. My back hurts. I’ve never been so happy."]], [{}, ["Nothing to carry till Maeve and Niamh make it up. I’ve washed the cart twice. I’ve started on the horse’s ears."]]],
  ute: [[{ so_done: true }, ["I’m not saying anything. For once. I’m just going to stand here and be proud of us."]], [{ sw_done: true }, ["Two o’clock. Every day. With his hair wet down. I’m knitting them something."]], [{}, ["Every Friday Gert oils that scale. It doesn’t need it. She doesn’t notice. I’m ageing.", "Lotte’s Greta’s sister, you know. You’d never think it. One’s all noise, and the other’s hiding something."]]]
};
export const SMALLTALK_SETS = { ute: { sw_ute: true } };
// Three sacks with a blue thread in them, and none of them holding flour.
export const SACK_TOPICS = {
  oisin: { id: "oisin_pillow", ask: "That’s a nice pillow.", when: { di_sacks_on: true }, set: { di_s1: true }, lines: ["Isn’t it? Soft as anything. It was “Best Oats” on one side.", J("There’s a blue thread in it."), "…Is she cross?"] },
  klara: { id: "klara_apron", ask: "Where did you get the apron?", when: { di_sacks_on: true }, set: { di_s2: true }, lines: ["Made it myself. Out of a… yes. All right. Out of a sack. Tell her I dyed round the thread. I’m not an animal."] },
  conor: { id: "conor_curtain", ask: "Why has a cellar got a curtain?", when: { di_sacks_on: true }, set: { di_s3: true }, lines: ["There’s a bit of wall there I don’t like the look of. There’s knocking.", J("Knocking?"), "Pipes.", J("Have you pipes?"), "…No."] }
};
