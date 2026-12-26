// Keep choreography on the original clock, letting the lightning run in real time.
module.exports=p=>require('./embedded.cjs')({route:(url,handle)=>p.route(url,route=>handle({
 fulfill:r=>route.fulfill({...r,body:r.body
  .replace('const wall=elapsed;',`const seconds=elapsed;
    const wall=seconds<5 ? seconds*.68 : Math.round(seconds*30-48)/30;`)
  .replace('8.53,9.15]', '8.53,9.15,2.95,3.51]')
  .replace('if(pass>=6&&rank<4)continue;',`if(pass>=6&&pass<11&&rank<4)continue;
        const onset=pass===11?2.95:pass===12?3.51:start+(pass>=2?1.6:0);`)
  .replace('wall-start-(pass<6?', 'seconds-onset-(pass<6||pass>=11?')
  .replace('round(wall*30)*73856093','round((seconds<5?seconds:wall)*30)*73856093')
  .replace('const retreat=ease((clock-.34)/3.23);',`const retreat=.58*ease((clock-.34)/1.7)+.42*ease((clock-2.10-i*.14)/1.1);`)
  .replace('clock<3.46?(1+Math.floor(t*10)', 'clock<3.22?(1+Math.floor(seconds*8)')
 })
}))})
