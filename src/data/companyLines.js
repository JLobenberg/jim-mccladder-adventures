// Act I, Part 1. Each tuple is a speaker and a complete line before pagination. Jim’s laugh can specify a delay in seconds.
export const DROP_SECONDS = 3.4;
export const wakeBanter = [
  ["Jim", "OHOHOHO! You're dead!", { laughAt: 0 }],
  ["Melvin", "Yes. I was rather upset about it at the time."],
  ["Jim", "Ah, forgive me. I've a few pints in me. Did you have a good wake?"],
  ["Melvin", "Apparently. I was the last to leave."],
  ["Jim", "Ha! Here, I'll buy the pair of you a drink."],
  ["Melvin", "There's only one of me."],
  ["Jim", "Oh, thank God. I thought the other poor devil was dead as well."],
  ["Jim", "OHOHOHOHO! Ah, here. What'll you have?", { laughAt: 0 }],
  ["Melvin", "Nothing, thank you. I haven't had a drop since I died."],
  ["Jim", "So you're... you're..."],
  ["Melvin", "Don't."],
  ["Jim", "DEAD SOBER! OHOHOHOHOHO!", { laughAt: 0.26 }],
  ["Melvin", "I knew I should've stayed in bed."],
  ["Jim", "Aye, but who'd have been there to WAKE you?"],
  ["Jim", "OHOHOHOHO! A WAKE! D'you get it? A WAKE!", { laughAt: 0 }],
  ["Melvin", "I was at it."],
  ["Jim", "BAHAHAHAHA! Oh, sweet merciful Jaysus...", { laughAt: 0 }],
  ["Melvin", "If you've quite finished, I was looking for something."]
];

export const pieBanter = [
  ["Mr. Farty Pants", "And here I was about to offer you a stiff drink."],
  ["Mr. Farty Pants", "HO HO HO HO! A STIFF drink!"],
  ["Melvin", "Oh, good. There are two of you."],
  ["Jim", "That's what I said to him!"],
  ["Melvin", "Yes, Jim. I remember."]
];

export const lastPint = [
  "Oh, I do love the Shamrock Brew at the Dry Tap!",
  "I've never been so happy in all my li—"
];

export const lines = {
  orchard_hint: [
    ["Melvin", "Village is north. West is the old orchard. We kept provisions there."],
    ["Jim", "We?"],
    ["Melvin", "Apparently. I remember hiding the key. Fortunately the gate's only jammed."]
  ],
  delivery: [
    ["Jim", "Found Nell's cart tipped over by the bridge. She left this."],
    ["Publican", "‘Keep my glass out.’ She writes that on every docket."],
    ["Jim", "Where's her glass?"],
    ["Publican", "You're leaning on it."]
  ],
  wild_pint: [
    ["Jim", "Three men it took to get that horse out of the snug. And who got him in there in the first place?"],
    ["Jim", "Jim McCladder. Single-handed."],
    ["Stranger", "For the gentleman with the horse. Something a little different."],
    ["Jim", "Now THAT is a pint worthy of a respectable gentleman!"],
    ["Stranger", "I trust you’ll enjoy the journey."],
    ["Jim", "The journey? OHOHO! There’s not a man alive could drink Jim McCladder under the—"]
  ],
  wild_inscription: [
    ["Jim", "‘Three seals bind the passage. Three paths conceal the truth. Return what was taken.’"],
    ["Jim", "Right. And would it have killed somebody to leave a map?"]
  ],
  wild_wake: [
    ["Jim", "Well. This isn’t the pub."],
    ["Jim", "Still got me tankard. That’s the expensive bit."]
  ],
  pint: [
    ["Jim", "Now THAT is a pint worthy of a respectable gentleman!"],
    ["Jim", "Another evening of glorious accomplishments."],
    ["Jim", "What's that, then?"],
    ["Jim", "AH, FOR THE LOVE OF—"]
  ],
  chicken: [
    ["Jim", "Morning to you, poultry."],
    ["Jim", "Don't give me that look."]
  ],
  leaf: [
    ["Melvin", "No. That's a leaf."],
    ["Jim", "Excuse me, friend. Are you—"],
    ["Jim", "GOOD LORD!"],
    ["Melvin", "Good morning."],
    ["Jim", "You're dead!"],
    ...wakeBanter,
    ["Jim", "What are you looking for?"],
    ["Melvin", "My underwear."],
    ["Jim", "Your underwear?"],
    ["Melvin", "Yes. A rather comfortable pair. I remember having them at some point."],
    ["Jim", "How long ago was that?"],
    ["Melvin", "Difficult to establish."],
    ["Melvin", "What year is it?"],
    ["Jim", "Never mind. Is there a pub around here?"],
    ["Melvin", "There's one in the village. Although I don't believe they've had any beer lately."],
    ["Jim", "Explain yourself."]
  ],
  affliction: [
    ["Melvin", "Something peculiar has happened to the valley. The dead have been getting up, the chickens have become quite unpleasant, and the breweries have stopped working."],
    ["Jim", "All the breweries?"],
    ["Melvin", "As far as I'm aware."],
    ["Jim", "This is an outrage of historical proportions!"],
    ["Melvin", "Yes. People have been rather upset."],
    ["Jim", "Upset? This calls for immediate action!"],
    ["Melvin", "The village is the other way."],
    ["Jim", "I knew that."],
    ["Melvin", "Of course."],
    ["Jim", "Here, before I follow you into the wilderness. Jim McCladder."],
    ["Melvin", "Melvin the Zombie."],
    ["Jim", "And your surname?"],
    ["Melvin", "I'd rather hoped you might know."],
    ["Jim", "Well, Melvin will do nicely. Come on. I'll buy you that drink."],
    ["Melvin", "Just the one of me, then?"],
    ["Jim", "Whichever of you knows the way."]
  ],
  walk: [
    ["Jim", "So, Melvin. What did you do before you were dead?"],
    ["Melvin", "I'm not entirely certain."],
    ["Jim", "Anything come to mind?"],
    ["Melvin", "I remember being rather good at something."],
    ["Jim", "Splendid. We'll narrow it down eventually."],
    ["Melvin", "Thank you, Jim."],
    ["Jim", "How did you die, anyway?", { memory: true }],
    ["Melvin", "A keg fell on me. I'd rather not elaborate."],
    ["Jim", "A keg, was it? Maybe you don't want a beer, so."],
    ["Melvin", "Thank you for understanding."],
    ["Jim", "Half a pint?", { offer: true }],
    ["Melvin", "No."],
    ["Jim", "Go on. Have a sup of mine.", { offer: true }],
    ["Melvin", "Jim. How many times must I say no?"],
    ["Jim", "Three, usually. Then I leave you in peace."],
    ["Melvin", "No. No. No."],
    ["Jim", "Grand. What'll you have?", { offer: true }]
  ],
  tap: [
    ["Jim", "Civilization at last!"],
    ["Melvin", "How can you tell?"],
    ["Jim", "See that patch of bare earth outside the door?"],
    ["Melvin", "Yes."],
    ["Jim", "That's where a man stands while he decides whether he's going home."],
    ["Melvin", "It's quite a large patch."]
  ],
  pies: [
    ["Mr. Farty Pants", "Ah! Visitors! Come, come, gentlemen! The afternoon is young!"],
    ["Jim", "What have you got there?"],
    ["Mr. Farty Pants", "A magnificent assortment of pies! Unfortunately, I've made considerable progress through them."],
    ["Melvin", "How unfortunate."],
    ["Mr. Farty Pants", "Ho ho ho! I wouldn't go that far!"],
    ["Mr. Farty Pants", "Mr. Farty Pants, at your service!"],
    ["Jim", "Jim McCladder!"],
    ["Melvin", "Melvin."],
    ["Mr. Farty Pants", "Good heavens, you're a little pale, my friend!"],
    ["Melvin", "I'm dead."],
    ["Mr. Farty Pants", "Ah! That would explain it!"],
    ...pieBanter,
    ["Jim", "We're investigating the disappearance of beer from this valley."],
    ["Mr. Farty Pants", "A dreadful business, Jim. Simply dreadful."],
    ["Jim", "We're going to put an end to it."],
    ["Mr. Farty Pants", "Then I wholeheartedly approve!"],
    ["Melvin", "Have you happened to see any underwear?"],
    ["Mr. Farty Pants", "Not recently, my dear fellow, although I'll keep my eyes open!"],
    ["Jim", "Well, the name checks out."],
    ["Mr. Farty Pants", "Ho ho! Do you shmell the farties? Dey shmell so schtinky! OHOHOHOHOH!"]
  ],
  friends: [
    ["Mr. Farty Pants", "Gentlemen, what do you say to a little adventure? I haven't had a proper outing in ages!"],
    ["Jim", "Can you handle yourself in a fight?"],
    ["Mr. Farty Pants", "Splendidly! Though I prefer a feast to a fistfight."],
    ["Melvin", "That's quite understandable."],
    ["Jim", "Then come along! We'll restore the beer, solve this blasted mystery, and have ourselves a celebration worthy of kings!"],
    ["Mr. Farty Pants", "Ho ho ho! Now there's a man who speaks my language!"],
    ["Melvin", "And perhaps we'll find my underwear."],
    ["Jim", "Aye, Melvin. And your underwear."],
    ["Mr. Farty Pants", "A moment, gentlemen. One pie stays here."],
    ["Jim", "Saving it for later?"],
    ["Mr. Farty Pants", "For Nell. Drives the brewery cart. She'll come by hungry."],
    ["Melvin", "How long have you been leaving one out?"],
    ["Mr. Farty Pants", "This is the nineteenth."],
    ["Jim", "Right. We'll find Nell. Let's ask the mayor who went after her."]
  ],
  business: [
    ["Mayor McWuzzle", "And what qualifications do you gentlemen possess?"],
    ["Jim", "Courage, ambition, and an exceptionally strong right arm."],
    ["Melvin", "I have considerable experience with the deceased."],
    ["Mr. Farty Pants", "And I am thoroughly familiar with the brewing industry's finest products!"],
    ["Mayor McWuzzle", "You're the first volunteers we've had."],
    ["Jim", "Naturally!"],
    ["Mayor McWuzzle", "You're also the only volunteers we've had."],
    ["Melvin", "Ah."],
    ["Mr. Farty Pants", "Splendid! No competition!"],
    ["Mayor McWuzzle", "The livestock have gone berserk. The dead are wandering the countryside, and nobody who's gone near the brewery has been able to tell me what's happening."],
    ["Jim", "Sounds like the place needs a bit of McCladder ingenuity."],
    ["Mayor McWuzzle", "If you can help restore order, we'll be in your debt."],
    ["Jim", "And if we get the brewery running?"],
    ["Mayor McWuzzle", "Drinks on the village."],
    ["Jim", "GENTLEMEN! WE HAVE OURSELVES A MISSION!"],
    ["Mr. Farty Pants", "HO HO HO! MAGNIFICENT!"],
    ["Melvin", "Should we ask for directions first?"],
    ["Jim", "Aye. Good thinking."],
    ["Mayor McWuzzle", "East. Start at the farms. That’s where we lost Nell’s trail."],
    ["Mr. Farty Pants", "Who went after her?"],
    ["Mayor McWuzzle", "I sent six of my staff to look for her. I've been setting seven places at supper."],
    ["Jim", "We'll bring them home."],
    ["Mayor McWuzzle", "Would you put that in writing?"],
    ["Jim", "Aye. Where do I sign?"],
    ["Mayor McWuzzle", "Anywhere. It's a letter to her mum. I've been staring at it since Tuesday."]
  ],
  knocking: [
    ["Jim", "That's the last of them. Everybody in one piece?"],
    ["Melvin", "Near enough."],
    ["Mr. Farty Pants", "Hush."],
    ["", "Knock. Knock.     Knock."],
    ["Mr. Farty Pants", "That's Nell! Two for the barrels, one for the pie!"],
    ["Jim", "Where's it coming from?"],
    ["Melvin", "Under your feet."],
    ["Jim", "How in God's name do you know that?"],
    ["Melvin", "I spent quite a long time knocking from that side."],
    ["Jim", "Did anyone knock back?"],
    ["Melvin", "No."],
    ["", "Jim kneels and taps the earth twice with his tankard. Then once more."],
    ["", "Knock. Knock.     Knock."],
    ["Jim", "Right. Whoever you are, we're here."],
    ["Mr. Farty Pants", "Jim?"],
    ["Jim", "Aye?"],
    ["Mr. Farty Pants", "Would you mind terribly if I went and got the pie?"],
    ["Melvin", "There’s a search party mark on that fence. It points north, to Timber Road."],
    ["Jim", "Bring the pie. We’ll check the sign at the fork in the woods."]
  ],
  wake: [
    ["Jim", "Well, at least I've got the important thing."],
    ["Jim", "Now where in God's name have I landed?"]
  ],
  gravy: [
    ["Jim", "Ohoho! Me trusty tankard! Best weapon in Ireland! Try asking a barman to refill a sword."],
    ["Jim", "Mind you, that chicken would've gone nicely with a bit of gravy."]
  ],
  assist: [
    ["Jim", "Ha! You've still got a bit of fight in you!"],
    ["Melvin", "Apparently so."],
    ["Jim", "Not bad for a dead man!"],
    ["Melvin", "That's very kind of you."],
    ["Jim", "Where'd you learn that trick with the elbow?"],
    ["Melvin", "I think I was trying to wave."],
    ["Jim", "Well, if you see any more of them, be friendly."]
  ],
  publican: [
    ["Jim", "Your finest pint, my good man!"],
    ["Publican", "Haven't got any."],
    ["Jim", "Your second-finest pint, then."],
    ["Publican", "Haven't got that either."],
    ["Jim", "Your WORST pint!"],
    ["Publican", "Sir, we haven't had a delivery in weeks."],
    ["Jim", "I have fallen through the floor of a perfectly good pub, been assaulted by poultry, and befriended a dead man.",
      { crossed: "One pint back home. I woke in a labyrinth, got out into this valley and made a friend." }],
    ["Melvin", "Hello."],
    ["Jim", "And now you're telling me there's not a drop of beer in the entire establishment?"],
    ["Publican", "That's correct.", { crossed: "Afraid so. What was in that pint of yours?" }],
    ["Jim", "Right. Who's responsible?", { crossed: "No idea. Who brings the beer here?" }],
    ["Publican", "If you hear two knocks and then a third, come and get me."],
    ["Jim", "Why?"],
    ["Publican", "Nell. She drives the brewery cart. She went missing on her last round."],
    ["Melvin", "You still have her glass out."],
    ["Publican", "I set it out every morning. Her friend on Eastern Lane still bakes her a pie. Ask him."],
    ["Publican", "Mind the step on your way out.", { crossed: "And the way out’s straight behind you." }],
    ["Jim", "Is it attached?", { crossed: "Lovely. Last time I needed a way out, I had to fight for it." }]
  ]
};
