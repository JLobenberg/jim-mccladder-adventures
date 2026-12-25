// Surface the sim's actual targets, including the fixed end of a rush.
export function paintTrials(room,snap,near,{box,line,ring,label}){
  const mint="#75ffd4",gold="#ffcf62",red="#ff6049",ink="#211523";
  // Brass chevrons lead north. Inlaid corners distinguish each fighting floor.
  for(const [i,{retry}] of room.bouts.entries()){
    const y=retry.y;
    if(!near(11.5,y) && !near(11.5,y-10)) continue;
    const trim=["#b77839","#988778","#8e5680","#679487","#cc9739"][i];
    for(const sign of [-1,1]){
      for(const h of [0,6]) line(184,16*y+h,184+8*sign,16*y+5+h,trim);
      const x=184+sign*96;
      for(const side of [-1,1]){
        const Y=(y-8)*16+side*72;
        line(x,Y,x-sign*25,Y,trim);
        line(x,Y,x,Y-side*25,trim);
        ring(x-sign*6,Y-side*6,4,trim,1);
      }
    }
  }
  for(const e of snap.enemies){
    if(!e.hp || !near(e.x,e.y)) continue;
    const x=e.x*16,y=e.y*16,m=e.mark,dx=e.facing.x,dy=e.facing.y;
    if(e.open){
      ring(x,y,e.radius*16+5,mint);
      if(e.trialRole!=="witch") label("OPEN",x,y+23);
    } else if(e.trialRole==="shield"){
      for(let a=-1;a<=1;a+=.07){
        const u=x+13*(dx*Math.cos(a)-dy*Math.sin(a)),v=y+13*(dy*Math.cos(a)+dx*Math.sin(a));
        box(u,v,3,3,gold);
      }
    }
    if(!m || !e.attack || e.open) continue;
    const live=e.attack.phase==="active", color=live?red:gold;
    if(e.move==="brew"){
      const target=snap.enemies.find(a=>a.id===m.id && a.hp>0);
      if(!target) continue;
      const X=target.x*16,Y=target.y*16;
      line(x,y,X,Y,ink,5); line(x,y,X,Y,mint,2);
      for(let i=0;i<3;i++){
        const t=((snap.tick/45+i/3)%1),u=x+t*(X-x),v=y+t*(Y-y);
        box(u-4,v-1,9,3,mint); box(u-1,v-4,3,9,mint);
      }
      label("HEAL",x,y+20);
    } else if(e.move==="charge"){
      const X=m.x*16,Y=m.y*16;
      line(x,y,X,Y,"#e0392860",16);
      for(const s of [-1,1]){
        const u=-dy*10*s,v=dx*10*s;
        line(x+u,y+v,X+u,Y+v,color);
        line(X+u-dx*12,Y+v-dy*12,X,Y,color,3);
      }
    } else {
      const u=m.x*16,v=m.y*16,r=m.r*16;
      ring(u,v,r,ink,4);ring(u,v,r,e.move==="boil"?red:color);
      ring(u,v,r*(live?1:e.attack.progress),color,1);
    }
  }
}
