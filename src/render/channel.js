// Both states use the same stone coping and drain grates. Paint only when
// the ripple frame changes, at the world's native sixteen pixels per tile.
export function paintChannel(ctx, dry, frame, fitting = false) {
  const {width:w,height:h} = ctx.canvas;
  function box(x,y,width,height,color) {
    ctx.fillStyle = color;
    ctx.fillRect(x,y,width,height);
  }
  box(0,0,w,h,"#1e2127");
  for (let x=0; x<w; x+=16) {
    for (const y of [0,h-5]) {
      box(x+1,y,15,5,"#625143");
      box(x+1,y,15,2,"#b9a074");
      box(x+2,y+2,1,1,"#dbbe78");
    }
  }
  box(0,6,w,h-12,dry ? "#635545" : "#164355");
  if (dry) {
    for (let x=4;x<w;x+=16) {
      box(x,8,1,h-16,"#392f2b");
      box(x+1,8,1,h-16,"#837059");
      for (let y=11;y<h-9;y+=14) box(x+4,y,7,2,"#493f36");
    }
    for (const y of [7,h-12]) box(0,y,w,4,"#345256");
    for (let x=w-26;x<w-6;x+=4) {
      box(x,18,3,h-36,"#252329");
      box(x+3,18,1,h-36,"#b1874a");
    }
    return;
  }
  for (let row=0; 9 + row*6 + 5 <= h-6; row++) {
    const y=9+row*6;
    box(0,y,w,5,row%3 ? "#236078" : "#275571");
    for (let j=0;j<5;j++) {
      const x=(j*37+row*19+frame*(1+row%2))%w;
      box(x,y,8,1,"#42959e");
      box(x+3,y+1,9,1,"#42959e");
      if ((row+j)%3===0) box(x+2,y,4,1,"#a0e3cf");
    }
  }
  if (fitting) {
    // The same gold stopper that seats in the Vessel Seal.
    const x = w - 52 + Math.round(9 * Math.cos(frame * Math.PI / 12));
    const y = h / 2 + Math.round(6 * Math.sin(frame * Math.PI / 12));
    box(x - 1, y - 1, 16, 7, "#523819");
    box(x, y, 14, 5, "#e19936");
    box(x, y, 14, 2, "#fff19b");
    box(x + 3, y + 5, 8, 4, "#ac6526");
  }
}

// Eight hand-timed puffs over the Guardian's 24 active ticks. Leave gaps
// between jets so the floor warning stays visible all the way to cutoff.
export function steamStrip() {
  const canvas = document.createElement("canvas");
  canvas.width = 40 * 8;
  canvas.height = 32;
  const ctx = canvas.getContext("2d");
  for (let frame=0; frame<8; frame++) {
    for (let i=-1; i<=1; i++) {
      const age = frame - Math.abs(i);
      if (age < 0) continue;
      const x = frame*40 + 20 + i*10;
      const y = 28 - age*3 - (i===0 ? 3 : 0);
      if (age < 5) {
        ctx.fillStyle = "#72bac9";
        ctx.fillRect(x-2,y,4,31-y);
        ctx.fillStyle = "#dbfffa";
        ctx.fillRect(x,y,1,31-y);
      }
      const r = [2,4,5,5,6,5,3,1][age];
      ctx.fillStyle = "#81b8c3";
      ctx.fillRect(x-r,y-1,r*2,4);
      ctx.fillRect(x-r+1,y-3,r*2-2,7);
      ctx.fillStyle = "#d5f5ea";
      ctx.fillRect(x-r,y-2,r*2,3);
      ctx.fillRect(x-1,y-4,3,5);
      ctx.fillStyle = "#ffffef";
      ctx.fillRect(x-2,y-3,3,2);
      ctx.fillRect(x+4,y-5,1,2);
    }
  }
  return canvas.toDataURL();
}
