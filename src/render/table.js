import { hareSeal } from "./hareSeal.js";
// Inset illustrations only. Scene progression and the words in dialogue
// remain owned by the performance director. Missing sheets use the old art.
const sheets=new Map();
function sheet(name){
  if(!sheets.has(name)){
    const img=new Image();
    img.src="./assets/table/"+name+".png";
    sheets.set(name,img);
  }
  return sheets.get(name);
}
const records={
  inward:["№  27","№  27"], outward:["OUTWARD"], warrant:["GOODS ONLY"],
  appointment:["Inoperable","Tomorrow"], route:["Inoperable","Tomorrow"], finding:["Inoperable"],
  friends:["A.B.","Gutter"], ruling:["A.B.","Gutter"], plan:["A.B.","Gutter"],
  examine:["Folded slip"], signature:["Returning Hare"], deposit:["Counterfoil"],
  shelf:["Ireland"],letter:["Ireland"],address:["Ireland"],
  desk_menu:["Freight"],review_leaves:["Freight"],paired:["Freight"],
  pair:["Freight"],outgoing:["Freight"],compare:["Freight"],desk:["Freight"]
};
const pictures=new Set(["pies","provisions","publican","nest","offer","joint","fitting","trickle","lift",
  "brew","pour","present","challenge","supper","register","mend","verdict","dockets","foils"]);
export function tableau(layer,ctx,reduced,warmPub=false){
  // Request the Dry Tap plates on room entry, before the player reaches the counter.
  if(warmPub){sheet("rooms");sheet("props");}
  let last="";
  return beat=>{
    const key=beat?.key?.replace(/^read_/,""),i=beat?.index;
    const row=beat?.row||[],cue=row.length===1?row[0]:"";
    if(!(pictures.has(key)||records[key]||key?.startsWith("award_")||key?.startsWith("jake_"))||
       key==="publican"&&i>=6&&i!==8&&i!==9&&i!==15&&cue!=="address"){
      last="";return false;
    }
    const rooms=sheet("rooms"),props=sheet("props"),cast=key==="publican"?null:sheet("cast");
    const works=["joint","fitting","trickle","offer","mend"].includes(key)?sheet("works"):null;
    const lift=key==="lift"||key==="pour"?sheet("lift"):null;
    if([rooms,props,cast,works,lift].some(a=>a&&(!a.complete||a.naturalWidth!==1254)))return false;
    const animate=["publican","nest","provisions","signature","register","supper","pour"].includes(key);
    const u=reduced||!animate?1:Math.min(1,Math.floor((beat.age||0)*24)/17);
    const stamp=key+"/"+i+"/"+cue+"/"+u;
    if(last===stamp&&!layer.hidden)return true;
    last=stamp;
    if(layer.width!==1536){layer.width=1536;layer.height=864;}
    if(layer.hidden)layer.hidden=false;
    ctx.save();ctx.scale(4,4);ctx.clearRect(0,0,384,216);
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
    const final=key==="supper"||key==="register",office=key==="register"&&i>0;
    const room=office?2:key==="nest"?3:final||["pies","brew","provisions","verdict"].includes(key)||/^(award_|jake_)/.test(key)?1:0;
    ctx.fillStyle=final?"#130e13":"#10091666";ctx.fillRect(0,0,384,216);
    ctx.shadowBlur=22;ctx.shadowColor="#0c0305";
    ctx.strokeStyle="#e0ae60";ctx.lineWidth=2;ctx.strokeRect(37,27,310,98);ctx.shadowBlur=0;
    ctx.beginPath();ctx.rect(38,28,308,96);ctx.clip();
    ctx.drawImage(rooms,4,Math.round(room*313.5)+5,1246,303,38,28,308,96);
    function prop(n,x,y,w,h=w){
      ctx.drawImage(props,Math.round(n%4*313.5)+2,Math.round(Math.floor(n/4)*313.5)+2,309,309,x-w/2,y-h,w,h);
    }
    function actor(n,x,y,w,flip=false){
      const xs=[0,402,836,1254],ys=[0,410,829,1254],a=n%3,b=Math.floor(n/3);
      ctx.save();ctx.translate(x,y);if(flip)ctx.scale(-1,1);
      ctx.drawImage(cast,xs[a]+1,ys[b]+1,xs[a+1]-xs[a]-2,ys[b+1]-ys[b]-2,-w/2,-w,w,w);
      ctx.restore();
    }
    function tile(img,n,x=192,size=96){
      ctx.drawImage(img,627*(n%2)+6,627*Math.floor(n/2)+6,615,615,x-size/2,76-size/2,size,size);
    }
    function label(text,x,y,width=74,signature=false){
      ctx.fillStyle="#351d19";ctx.textAlign="center";
      ctx.font=signature?"italic bold 10px serif":"bold 10px serif";ctx.fillText(text,x,y,width);
    }
    function page(x,title,sign="",y=76,w=112){
      prop(0,x,y+47,w,94);label(title,x,y+(sign?-6:2),w*.66);
      if(sign)label(sign,x,y+10,w*.55,true);
      if(!sign&&w>=90)prop(1,x+w*.21,y+28,17);
      if(sign==="Melvin")prop(2,x+22,y+14,12);
    }
    if(key==="publican"&&(i===8||i===9)){
      ctx.shadowBlur=12;ctx.shadowOffsetY=8;ctx.drawImage(hareSeal(),156,34,72,81);
    }else if(key==="publican"&&i<6){
      const t=Math.min(1,(i+u)/4);
      prop(8,113,111-t*9,78);prop(10,191-t*12,109,70);prop(9,255+16*t,117,85);
      if(i===5)page(185,"GOODS ONLY");
    }else if(key==="pies"||key==="provisions"){
      actor(key==="pies"&&(i===3||i===4)?7:0,96,114,82);
      actor(1,191,111,80,true);
      if(key==="pies"){
        prop(7,i<5?265:271,i>=8?111:123,82);
        if(i>=8)actor(2,278,111+(cue==="nod"?4:0),75,true);
      }
      if(key!=="pies"||i<3||i>4)prop(5,139-(key==="provisions"?12*u:0),127,51);
      prop(5,217+(key==="provisions"?18*u:0),127,51);
    }else if(key==="nest"){
      actor(0,77,128,62);actor(2,128,127,60);actor(1,327,127,56,true);
      prop(15,171-(i===0?13:i===1?13*(1-u):0),119,54);
      prop(13,255,127,87);prop(3,255,111,51);
      prop(12,254,106-(i<3?0:i===3?u:1)*20,55);
      if(i>=5)page(198,"№  27","",76,90);else {prop(0,184,72,47,42);label("12",184,54); }
    }else if(key==="offer"){
      if(i>=2&&i<7)tile(works,2,192,91);
      for(let j=0;j<(i>=6?3:i>=4?1:0);j++){
        const x=[101,285,192][j];
        prop(10,x,i>=[16,13,14][j]?84:131,73);
      }
      if(cue==="departure")prop(3,193,116,86);
    }else if(works){
      tile(works,key==="mend"?3:key==="trickle"?1:0,192,key==="mend"?96:127);
      if(key==="joint"&&!i)prop(1,151,52,21);
    }else if(key==="lift"){
      if(cue==="inspector")page(192,"Inspection");
      else{tile(lift,Math.min(i,2));if(cue==="settle")prop(4,243,123,75);}
    }else if(key==="brew"){
      actor(1,94,120,86);prop(5,140,124,44);prop(4,281,119,83);
      if(i>=2)page(194,i<4?"Melvin":"Jim");
      if(cue==="seal")prop(1,221,110,31);
    }else if(key==="pour"){
      tile(lift,3,187,132);actor(2,282,119,77,true);
      prop(4,154+55*(i===0?0:i===1?u:1),116,65);
    }else if(key==="present"||key==="challenge"){
      prop(4,80,118,66);
      if(key==="challenge"&&i<9)page(162,"Returning Hare","Melvin");
      if(key==="challenge"?i>=1:i>=2)page(i>=9?180:261,"Received today","Dry Tap");
      else if(key==="present")prop(10,195,112,90);
      if(i>=9){prop(7,277,122,87);prop(5,251,128,50);}
    }else if(office){
      page(125,"Jim McCladder");
      if(i>=2)page(225,"Ireland","Jim McCladder");
      if(i>=3){prop(1,184,105,31);prop(1,176+(i===4&&!reduced?Math.sin(u*21):0),69,30);}
      if(i>=5){prop(7,288,117,77);actor(6,311,124,79,true);}
      if(i>=6)label("✓",142,102);
      if(cue==="close"){prop(3,188,123,96);ctx.fillStyle="rgba(8,6,16,"+u+")";ctx.fillRect(38,28,308,96);}
    }else if(final){
      const shift=key==="register"||i>4?1:i===4?u:0;
      for(let j=0;j<5;j++)prop(7,87+54*j-(j===1?13*shift:0),119,77);
      actor(1,94,109,75);actor(i===8&&key==="supper"?8:0,key==="register"||cue==="table"?162:175,110,71);actor(2,268,110,72,true);
      prop(4,216,122,48);prop(5,107,130,48);prop(5,280,129,49);
      prop(6,165,122-(cue==="drink"?Math.sin(u*Math.PI)*23:0),36);
    }else if(key==="verdict"||/^(award_|jake_)/.test(key)){
      actor(3,88,118,84);actor(4,300,118,84);prop(7,150,123,72);actor(5,209,114,77);
      prop(6,196,key==="verdict"||key.startsWith("award_")||key==="jake_quiet"?120:95,35);
      if(key==="verdict")page(147,"Notebook","",79,81);
      if(key.startsWith("award_"))prop(14,[278,100,220][+key.at(-1)],121,26);
    }else if(key==="desk"){
      prop(11,147,121,116,91);prop(9,261,122,94);
    }else if(key==="dockets"||key==="foils"){
      page(192,key==="foils"?"Counterfoil":"Freight",String(184+i));
    }else{
      const titles=key==="publican"?[cue==="address"?"Ireland":"Inspection"]:records[key];
      if(titles.length===2){
        page(140,titles[0]);page(244,titles[1]);
        if(key==="friends"&&i>=5)prop(12,96,126,60);
        if(key==="ruling"&&i===3){ctx.strokeStyle="#8a2520";ctx.beginPath();ctx.moveTo(117,74);ctx.lineTo(163,76);ctx.stroke();}
        if(key==="plan"&&i>2)page(144,"Receipt","Melvin",92);
      }else{
        const jug=key==="signature"||key==="examine";
        page(jug?162:192,titles[0],key==="signature"?"Melvin":key==="deposit"?"Melvin":key==="letter"?"Jim McCladder":"");
        if(jug)prop(4,256+(i===4?23*u:0),118,82);
      }
    }
    ctx.restore();return true;
  };
}
