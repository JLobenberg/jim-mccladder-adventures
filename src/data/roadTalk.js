// Short walking exchanges, grouped by where they make sense. Earlier groups
// get first pick. Keys are permanent save IDs, independent of script order.
const jack = text => ["Jim", text];
const mel = text => ["Melvin", text];
const pants = text => ["Mr. Farty Pants", text];

export const roadTalk = [
  {
    room: "dry_fields", when: { co_knocking: true },
    lines: {
      answer: [mel("You stayed."), jack("You said nobody knocked back."), mel("Yes. Thank you.")],
      pastry: [pants("I shall wrap it in my good handkerchief."), mel("Which one's that?"), pants("The one with no pie in it.")],
      count: [jack("Six searchers, Nell, and the three of us."), pants("Ten for supper."), mel("Nine. I'll sit with you, though.")],
      fence: [mel("Look at the fence. All the scratches are on this side."), jack("They were trying to get out."), mel("That's what I did.")]
    }
  },
  {
    room: "dry_village", when: { co_business: true, co_knocking: false },
    lines: {
      letter: [pants("You signed your full name."), jack("Her mother ought to know who's looking.")],
      provisions: [pants("I've packed enough for three days."), jack("How far are the farms?"), pants("Oh, I meant lunch.")],
      orders: [jack("Right. East."), mel("That's the first time you've said a direction."), jack("I'm trying it out loud first.")]
    }
  },
  {
    room: "dry_village", when: { co_friends: true, co_business: false },
    lines: {
      appointment: [pants("Let me do the talking. I know the mayor."), mel("Does he know you?"), pants("Hence the need for tact.")],
      adviser: [pants("As your chief adviser, I advise a short rest."), jack("When did I appoint you?"), pants("You looked terribly busy. I saw to it.")],
      crumbs: [mel("Are we leaving a trail of crumbs?"), pants("Heavens, no. Those are for the return journey.")]
    }
  },
  {
    room: "dry_village", when: { co_publican: true, co_friends: false },
    lines: {
      scent: [jack("Can you smell pastry?"), mel("No."), jack("Right. You watch for carts. I'll follow me nose.")],
      tab: [mel("You left money on the bar."), jack("For Nell's pint."), mel("He said there wasn't any."), jack("There will be.")],
      trousers: [mel("If you see a clothesline, say something."), jack("What, to the clothesline?"), mel("To me, ideally.")]
    }
  },
  {
    room: "dry_village", when: { co_publican: false },
    lines: {
      directions: [mel("I remember the way now."), jack("What jogged your memory?"), mel("The sign saying 'Pub'.")],
      cobbles: [mel("They've put the cobbles back."), jack("Were they gone?"), mel("I suppose I was.")],
      whistle: [jack("You were whistling there."), mel("Was I?"), jack("Aye. I knew the tune."), mel("Oh, good. How does it end?")]
    }
  },
  {
    room: "dry_orchard",
    lines: {
      beds: [mel("Sweet peas went along here."), jack("You remember the garden?"), mel("Only where to put my feet.")],
      cart: [jack("That cart's had a bad day."), mel("It's resting on its side."), jack("I know a bad day when I see one.")],
      weeds: [jack("How do you tell a weed from a flower?"), mel("Pull it up. If somebody shouts, it's a flower.")],
      share: [mel("I used to leave the little apples low down."), jack("For the children?"), mel("I think so. I hope so.")]
    }
  },
  {
    room: "dry_arrival",
    lines: {
      spot: [jack("Somewhere round here I lost a perfectly good evening."), mel("Shall we look for it?"), jack("I reckon we're still having it.")],
      specimen: [mel("I've found another leaf."), jack("Same one?"), mel("I'd have to see them together.")],
      barstool: [jack("If a barstool lands beside us, duck."), mel("Is there usually much warning?")],
      wager: [mel("What became of the chicken?"), jack("We settled our differences."), mel("In whose favour?")]
    }
  },
  {
    room: "dry_crossing", when: { co_assist: true },
    lines: {
      elbow: [jack("There's another one!"), mel("Where?"), jack("Only joking. You put that elbow away.")],
      footsteps: [mel("I used to walk this road in the dark."), jack("How can you tell?"), mel("I keep stepping over a hole that isn't there.")],
      toll: [jack("Do they charge to cross the bridge?"), mel("Only on market days."), jack("What day is it?"), mel("That's rather a large question.")]
    }
  },
  {
    when: { co_friends: true },
    lines: {
      ambition: [
        pants("Jim, my boy, what would you do with a brewery of your own?"),
        jack("Build another brewery!"),
        pants("Ho ho ho! An entrepreneur!"),
        mel("That seems unnecessarily complicated.")
      ],
      last_words: [
        jack("Do you remember your last words, Melvin?"),
        mel("Apparently they were ‘That’ll hold.’")
      ],
      home: [
        mel("Have either of you ever forgotten where you live?"),
        jack("Only after an exceptionally good evening."),
        pants("Ha ha! Several, in my experience!"),
        mel("How comforting.")
      ],
      shoulder: [
        jack("Melvin, you've got something on your shoulder."),
        mel("Is it my shoulder?"),
        jack("No, a leaf."),
        mel("Oh, good.")
      ],
      company: [
        pants("There's something wonderful about a walk with good company."),
        mel("Particularly when nobody is chasing us."),
        jack("Give it a minute.")
      ],
      blue: [
        mel("I think my underwear might have been blue."),
        jack("That's progress!"),
        pants("Ho ho! The investigation advances!")
      ],
      diet: [pants("My doctor says to stop at one slice."), mel("How's that going?"), pants("I've stopped slicing.")],
      testament: [jack("And who gets your estate?"), pants("My nephews. Equal shares."), mel("How many nephews?"), pants("Depends who smells dinner.")],
      title: [pants("You may call me by my Christian name."), jack("What's that?"), pants("Mister.")],
      song: [jack("Anybody know a good marching song?"), pants("I know a splendid one for sitting down.")],
      silence: [pants("A penny for your thoughts, Melvin."), mel("I haven't had one for a bit."), pants("I'll leave it on account.")],
      keep: [mel("There are three of us in my shadow."), jack("Aye. We're walking close."), mel("I quite like it.")],
      pudding: [pants("There's always room for pudding."), mel("Is that why your waistcoat's undone?"), pants("That's the guest entrance.")]
    }
  },
  {
    lines: {
      funeral: [mel("Would you come to my funeral, Jim?"), jack("Have I time to change?"), mel("Oh, years. I just wondered."), jack("Aye. Of course I would.")],
      name: [jack("Melvin."), mel("Yes?"), jack("Nothing. Just trying it."), mel("Sounds familiar when you say it.")],
      glass: [mel("Is your glass half full or half empty?"), jack("Who's been at it?")],
      trick: [jack("I can make a pint disappear."), mel("Can you do it backwards?"), jack("Once. At a wedding.")],
      pace: [mel("Am I holding you up?"), jack("You are a bit."), mel("Sorry."), jack("No, keep doing it. The road's moving again.")],
      toast: [jack("To your health!"), mel("A little late."), jack("To your continued attendance, then."), mel("Much better.")]
    }
  }
];
