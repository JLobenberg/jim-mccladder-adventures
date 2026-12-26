// Render-only clock. Keep the opening volleys in real time.
module.exports=p=>require('./storm.cjs')({route:(url,handle)=>p.route(url,route=>handle({
  fulfill:r=>route.fulfill({...r,body:pressure(r.body)})
}))})
function pressure(s){
 return s.replace('const clock=elapsed;',`
    const wall=elapsed;
    const clock=wall<8.6?wall:wall<11.6?8.6+(wall-8.6)*1.6/3:
      wall<12.6?10.2+.72*((wall-11.6)**1.55):
      wall<13.55?10.92+.68*((wall-12.6)/.95)**1.45:
      wall<14.25?11.6+(wall-13.55)*.6/.65:
      wall<14.9?12.2:wall<15.4?12.2+wall-14.9:
      wall<17.75?12.7+(wall-15.4)*1.4/2.35:14.1+wall-17.75;
    const effort=wall>14.9&&wall<17.85?sin(PI*(wall-14.9)/2.95):0;`)
 .replace('const age=clock-start','const age=wall-start')
 .replace('const e=attacker(i%24,t-hit+original.hit);',`
      const lag=t-hit, duration=original.landed-original.hit;
      const pressure=sat(lag/duration);
      const e=attacker(i%24,original.hit+(lag>0&&lag<duration?duration*pressure**2.25:lag));
      e.angle+=.27*sin(PI*sat(pressure*2))*Math.sign(lane-2.5);`)
 .replace('const y=round(mix(ground,rest,travel))','const y=round(mix(ground,rest,travel)-3*sin(PI*sat(pressure*3)))')
 .replace('doors(c,t);','doors(c,wall<14.9?Math.min(t,13.4):wall<15.4?13.42+(wall-14.9)*1.06:t-.55);')
 .replace('if(t>14)box','if(t>14.55)box')
 .replace('t>13.4&&t<15.4?.07*sin(t*18):0','effort*(.18+.09*sin(wall*17))')
 .replace('5*brace-6*thrust','5*brace-6*thrust+effort*(6+2*sin(wall*14))')
 .replace('11*brace+5*thrust','11*brace+5*thrust+effort*11')
 .replaceAll('9*brace-16*thrust','9*brace-16*thrust-13*effort')
 .replace('else if(t<16){','else if(t<16.55){')
 .replace('ease((t-16)/.7)','ease((t-16.55)/.7)')
 .replace('if(t>10&&t<12.3)',`
    if(wall>6.8&&wall<11.85){
      const f=sat((wall-6.8)/4.8),spin=3*f+28*f**3;
      c.save();c.globalAlpha=ease(f*3)*(1-ease((wall-11.55)/.30));
      for(let j=0;j<4;j++){
        const points=[];
        for(let n=0;n<=32;n++){
          const a=spin+j*PI/2+n*.04,r=(21+42*f)*(.6+n/80);
          points.push([256+r*cos(a),y-21+.45*r*sin(a)-n*.45]);
        }
        path(c,'#6ecfdb77',3+f*4,points);path(c,'#eaffef',1+f,points);
        glow(c,...points[32],9,'#bcfff8');
      }
      c.restore();
    }
    if(t>10&&t<12.3)`)
}
