// One cast impression, shared by the pub, belt and Dry Tap close-up.
let impression;
export function hareSeal(){
  if(impression)return impression;
  const canvas=document.createElement("canvas");
  canvas.width=256;canvas.height=288;
  const g=canvas.getContext("2d");
  g.scale(4,4);
  const metal=g.createLinearGradient(11,9,52,64);
  ["#938e84","#fff2d1","#bab6ac","#746f70","#47444b","#aaa198"].forEach((c,i)=>metal.addColorStop(i/5,c));
  function disc(x,y,r,color){
    g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
  }
  for(const [width,color] of [[7,"#241715"],[4,"#976038"],[1,"#ebba77"]]){
    g.strokeStyle=color;g.lineWidth=width;g.stroke(new Path2D("M26 14Q22 3 32 4Q42 3 38 14"));
  }
  for(const [r,c] of [[32,"#201a1d"],[30,metal],[27,"#39363b"],[26,"#666266"],[22,"#d6c9ad"],[21,"#44434a"]])disc(32,40,r,c);
  for(let i=0;i<32;i++){
    const a=i*Math.PI/16,x=32+24*Math.cos(a),y=40+24*Math.sin(a);
    disc(x,y+.6,1.3,"#322c30");disc(x,y,1,metal);
  }
  const hare=new Path2D("M16 42Q15 30 30 35L37 34Q31 31 26 24Q34 25 39 31L34 23Q41 25 42 30Q48 29 51 36L45 37L41 40L50 45L49 47L37 43L28 45L21 52L14 51L22 47L24 43L18 45L12 49L11 47Z");
  for(const [y,c] of [[2,"#201d21"],[-.7,"#fff0cb"],[0,metal]]){
    g.save();g.translate(0,y);g.fillStyle=c;g.fill(hare);g.restore();
  }
  disc(15,39,3,metal);disc(45,33,1.2,"#26222a");
  g.strokeStyle="#615c60";g.stroke(new Path2D("M24 44Q32 39 24 38M37 43L35 40M32 27L39 32"));
  return impression=canvas;
}
