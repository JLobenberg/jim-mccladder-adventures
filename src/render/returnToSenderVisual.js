// Small presentation-only, pixel-native envelope for the existing shelf.
// Called only for the verified Test4 tap room. No collision, pickup, reward,
// new asset URL, lore or independent persistence. Use the actual private
// interior's shelf placement after a rendered geometry check.
export function createReturnToSenderEnvelope({THREE,scene,sortOrder,room,placement,document}){
  if(!room?.returnToSender||room.id!=="dry_tap")return null;
  if(!placement||![placement.x,placement.y,placement.height].every(Number.isFinite))throw new Error("Verified shelf placement required");
  const c=document.createElement("canvas");c.width=12;c.height=8;
  const g=c.getContext("2d");
  g.fillStyle="#523e2d";g.fillRect(0,1,12,7);
  g.fillStyle="#f2d7a1";g.fillRect(1,0,10,7);
  g.fillStyle="#a3764a";
  for(let i=0;i<5;i++){g.fillRect(1+i,1+i,1,1);g.fillRect(10-i,1+i,1,1)}
  g.fillStyle="#a34e36";g.fillRect(5,3,2,2);
  const map=new THREE.CanvasTexture(c);map.magFilter=THREE.NearestFilter;map.minFilter=THREE.NearestFilter;map.colorSpace=THREE.SRGBColorSpace;
  const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map,alphaTest:.5,depthTest:false}));
  sprite.scale.set(.76,.51,1);sprite.position.set(placement.x,placement.height,placement.y);
  sprite.renderOrder=sortOrder(placement.y)+1;sprite.visible=false;scene.add(sprite);
  return visible=>{sprite.visible=!!visible};
}

// Place the seal on the west table and the papers on the office's existing
// wooden desk. Coordinates are in the same 16 px grid as paintInterior.
export function createLetterProps(context) {
  const { THREE, scene, sortOrder, room, document } = context;
  const inn = room.id === "dry_tap";
  const envelope = inn && createReturnToSenderEnvelope({
    ...context, placement:{ x:7.2, y:6.45, height:.1 }
  });
  const canvas = document.createElement("canvas");
  canvas.width = 16;
  canvas.height = 12;
  const g = canvas.getContext("2d");
  function rect(x,y,w,h,color) {
    g.fillStyle=color;
    g.fillRect(x,y,w,h);
  }
  const ink="#542d1e", paper="#ffebae";
  if (inn) {
    rect(1,0,14,12,ink);
    rect(2,1,12,10,"#8a3221");
    rect(5,1,2,5,paper);
    rect(9,1,2,5,paper);
    rect(5,5,6,4,paper);
    rect(6,9,4,1,paper);
    rect(6,6,1,1,ink);
  } else {
    for (const x of [0,3,6]) {
      rect(x,2,10,10,ink);
      rect(x,1,9,10,paper);
      for (const y of [3,5,7]) rect(x+1,y,6,1,ink);
    }
  }
  const map=new THREE.CanvasTexture(canvas);
  map.magFilter=map.minFilter=THREE.NearestFilter;
  map.colorSpace=THREE.SRGBColorSpace;
  const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map,alphaTest:.5,depthTest:false}));
  sprite.position.set(inn?5.65:9.6,.05,inn?10:6.35);
  sprite.scale.set(1,.75,1);
  sprite.renderOrder=sortOrder(sprite.position.z)+1;
  scene.add(sprite);
  const station=inn?"tc4_rts_hare_mark":"tc4_rts_records";
  return snap=>{
    sprite.visible=!!snap.letterStations?.some(i=>i.id===station);
    if(inn) envelope(snap.returnToSenderLetterVisible);
  };
}
