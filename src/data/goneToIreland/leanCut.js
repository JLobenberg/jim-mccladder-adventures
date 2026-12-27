// Test 7: first pacing pass. Exact text, not indices, so optional branches
// and existing voice/art cues retain their original source beat.
export const omissions = {
  ie_wake: ["Morning in Kilnabrack. Or close enough to morning that nobody can prove otherwise.","Right. Who put the sun there?"],
  ie_jar: ["That’s two years of not buying the second round. Don’t tell anyone I’ve been not buying it."],
  ie_tankard: ["I’ve drunk about nine thousand out of it while we waited."],
  ie_plan: ["She meant it as a warning about the draught. I took it as a business plan."],
  ie_constable: ["Dinny walking off with his pipes is the first good news I’ve had all week.","Jim.","...No. Sorry. Nora’s a grand woman."],
  ie_statement: ["I had you down for that already. I wrote it last week."],
  ie_keane: ["I’ve been told I’m most of that."],
  ie_deal: ["That’s the best day I’ve had since I was born, and I don’t remember that one."],
  ie_letting: ["Counter there. Snug there. Fintan barred there."],
  ie_hegarty: ["My word on you? You couldn’t keep your own laces shut.","At night? Whose fellas?","Never saw them before. Lovely knot."],
  ie_knot_done: ["Sure maybe they were in a hurry to get a drink."],
  meeting: ["Where did you say?","Ireland.","Well, that last one’s fair.","I’d always hoped that if I ever met one, I’d be wearing underwear.","You’re warm. The books all say damp.","That’ll be Galway you’re thinking of."],
  publican: ["We don’t say that one in here after dark.","It’s the middle of the day.","We’re not mad about it then, either."],
  gi_handwriting: ["A fella with lovely handwriting.","I followed the old road out of the Temporary House. Came out through the stone arch in Barstool Meadow.","My gran used to send us through that arch to ‘Ireland’. All we ever got was nettled.","But that’s real lead. Here, turn it over."],
  gi_address: ["Thank you. That’s a new one to me."],
  pies: ["I may have lost me appetite in the last two minutes.","I can’t smell a thing, Jim. Judging by your face, I’m rather glad.","Turn her round a quarter.","It’s the bloody floor!","Six inches this way and we’re on level ground. Melvin, sit there.","I can’t eat.","Does that affect your weight on a chair?","I’ll find out."],
  friends: ["Gutter over kitchen • postponed again.","Why?","She said to keep it somewhere dry."],
  gi_kindness: ["I’m not looking at you. I’m told you don’t like it.","Missus, is that for me?","Melvin. I’m FROM Ireland. I’d have heard.","Jim, we’ve been over this. It’s a story."],
  gi_slate: ["You’ve no tab here.","It’s not for what I owe.","That’s very neat. You’ve left room at the bottom.","There’ll be more."],
  gi_pipe: ["Did you read it first?","It came in the night with no hand on it. You don’t read those. You put iron round them."],
  gi_answer: ["Very considerate of them. It saves me writing it out each time."],
  gi_weigh: ["Mind the boards. What do you weigh?","It’s the floor. It’s rotten right through. I put every load in the book, so I’ll know which one did it."],
  gi_trudi: ["I’ve been sitting up straight since ten o’clock.","Did you knock?","You don’t knock on an empty. Who’d answer?"],
  gi_road: ["I’d like it noted that I never blamed you, Jim.","Thank you, Melvin.","I didn’t think you existed."],
  empty_stamp: ["He licks the pencil. He doesn’t write anything."],
  offer: ["What envelopes?","I’m only told what to ask for, sir."],
  gi_caps: ["Somebody’s hung them up for them.","That’s no comfort, Farty."],
  gi_casks: ["That’s quite thoughtful, really."],
  gi_book: ["There’s a pen, on a chain."],
  gi_song: ["Did she ever slow down?","Not on a round."],
  brew: ["They’ll be wondering what became of me."],
  north_road: ["At last. A position of trust."],
  outward: ["They’ve put the dinner in the freight book."],
};

export const townOmissions = {
  lotte_hello: ["…Right. Well, tell nobody I said thanks.","Jim sets the little lead hare on the bar."],
  roisin_seal: ["She looks him over, the way she’d look at a cask.","…You’ve held up very well."],
  ida_seal: ["Every Tuesday?","She’s very punctual."],
  lotte_room: ["Strays."],
  gert_seal: ["And you did it?"],
};

export function nextLeanBeat(id, scene, from) {
  let i=from;
  const skip=omissions[id];
  if(!skip)return i;
  while(i<scene.rows.length) {
    const row=scene.rows[i];
    // A silent animation or the final prompt carrying choices is structural.
    if(row.length!==2 || (scene.choices && i===scene.rows.length-1) || !skip.includes(row[1]))break;
    i++;
  }
  return i;
}

export function cutTownTopic(topic) {
  const skip=townOmissions[topic.id];
  if(!skip||!Array.isArray(topic.lines))return topic;
  const lines=topic.lines.filter((line,i)=>{
    // Do not orphan a textless prompt or discard any choice.
    if(line?.choices || (topic.lines[i+1]?.choices && !topic.lines[i+1].text))return true;
    return !skip.includes(typeof line==="string"?line:line.text);
  });
  return lines.length?{...topic,lines}:topic;
}

// The original actor's clip is shortened at the pause before “Here, lad”.
export const leanHareText = "Granny’s hare. In Ireland, you say?";
export function leanRow(id,row) {
  return id==="pies" && row[1]==="Granny’s hare. In Ireland, you say? Here, lad, mind the short leg." ? [row[0],leanHareText] : row;
}
