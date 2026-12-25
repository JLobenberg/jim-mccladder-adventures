import { readFileSync } from "node:fs";
import { indexDefs } from "../src/sim/props.js";
import test from "node:test";
import assert from "node:assert/strict";
import { createRangedAim, aimCandidates, cycleAim, stepVerticalAim } from "../src/input/rangedAim.js";
import { createActionInput } from "../src/input/actions.js";
import { createGamepad } from "../src/input/gamepad.js";
import { createState, step, snapshot, ATTACKS } from "../src/sim/index.js";
import { rangedAimRooms, RANGED_AIM_TEST } from "../src/data/world/rangedAimTest.js";
import { equipWeapon } from "../src/sim/loadout.js";

const p={x:0,y:0}, f={x:0,y:1};
const t=(id,x,y,hp=3)=>({id,x,y,hp});
test("fresh physical release commits once; threshold is inclusive; cancelled presses never fire",()=>{
  const a=createRangedAim();
  a.begin("keys",0);
  a.begin("keys",150);
  assert.equal(a.isAiming(199),false);
  assert.deepEqual(a.finish("keys",199),{aimed:false,selected:null});
  assert.equal(a.finish("keys",210),null);
  a.begin("pad",250);
  assert.equal(a.finish("touch",500),null);
  assert.equal(a.isAiming(450),true);
  a.select("right");
  assert.deepEqual(a.finish("pad",450),{aimed:true,selected:"right"});
  for (const s of ["keys","pad","touch"]) {
    a.begin(s,1000);
    a.cancel(s);
    assert.equal(a.finish(s,2000),null);
  }
});
test("tap and hold share a 120 degree forward fan, range and unobstructed line of sight",()=>{
  const ts=[t("ahead",0,5),t("closer-side",2,3),t("behind",0,-2),t("far",0,10),t("dead",0,2,0)];
  assert.equal(aimCandidates(p,f,ts,[],7,.3)[0].target.id,"ahead");
  assert.deepEqual(aimCandidates(p,f,[t("at",0,7.6),t("past",0,7.601)],[],7,.3,{muzzle:.6}).map(v=>v.target.id),["at"]);
  const wall={x:0,y:3,w:1,h:1};
  assert.deepEqual(aimCandidates(p,f,ts,[wall],7,.3).map(v=>v.target.id),["closer-side"]);
  const ring=[t("center",0,4),t("zz-left",-2.4,3.2),t("aa-right",2.4,3.2)];
  assert.equal(aimCandidates(p,f,ring,[],7,.3)[0].target.id,"center");
  const opts=aimCandidates(p,f,ring,[],7,.3);
  assert.equal(cycleAim(opts,"center",-1),"zz-left");
  assert.equal(cycleAim(opts,"center",1),"aa-right");
});
test("a clear aligned shot wins; the nearest similarly aligned target wins within a fixed 7 degree band",()=>{
  const polar=(id,d,deg)=>t(id,d*Math.sin(deg*Math.PI/180),d*Math.cos(deg*Math.PI/180));
  const centered=polar("center",6,0), nearOff=polar("near-off",2,18), nearAligned=polar("near-aligned",3,6);
  const pick=targets=>aimCandidates(p,f,targets,[],7,.3)[0]?.target.id;
  assert.equal(pick([nearOff,centered]),"center");
  assert.equal(pick([centered,nearOff,nearAligned]),"near-aligned");
  assert.equal(pick([polar("chained-off",1,12),nearAligned,centered]),"near-aligned");
  assert.equal(pick([polar("z",3,-6),polar("a",3,6)]),"a");
  assert.equal(pick([polar("behind",2,180),polar("side",2,90)]),undefined);
});
test("vertical aim picks the nearby aligned neighbor, rejects far sideways distractions, and never wraps",()=>{
  const current=t("current",4,5), up=t("up",4,3), higher=t("higher",4,1), below=t("below",4,7);
  const distract=t("side",6,4), sameLine=t("same-height",8,5), belowSide=t("below-side",7,6);
  const opts=[higher,below,belowSide,sameLine,current,up,distract].map(target=>({target}));
  assert.equal(stepVerticalAim(opts,"current",-1),"up");
  assert.equal(stepVerticalAim(opts,"current",1),"below");
  assert.equal(stepVerticalAim(opts,"up",-1),"higher");
  assert.equal(stepVerticalAim(opts,"higher",-1),"higher");
  assert.equal(stepVerticalAim(opts,"below",1),"below");
  assert.equal(stepVerticalAim(opts,"missing",-1),null);
});
test("pad D-pad emits one physical edge, not movement stick or held menu repeat",()=>{
  const pad={axes:[0,0],buttons:Array(16).fill(0)};
  const gp=createGamepad({getPads:()=>[pad]});
  pad.axes[0]=1;
  assert.equal(gp.poll().dpadStep,0);
  pad.buttons[15]=1;
  assert.equal(gp.poll().dpadStep,1);
  assert.equal(gp.poll(.5).dpadStep,0);
  pad.buttons[15]=0;
  assert.equal(gp.poll().dpadStep,0);
  pad.buttons[14]=1;
  assert.equal(gp.poll().dpadStep,-1);
  pad.buttons[14]=0;
  pad.axes=[0,-1];
  assert.equal(gp.poll().dpadVerticalStep,0);
  pad.buttons[12]=1;
  assert.equal(gp.poll().dpadVerticalStep,-1);
  assert.equal(gp.poll(.5).dpadVerticalStep,0);
  pad.buttons[12]=0;
  pad.buttons[13]=1;
  assert.equal(gp.poll().dpadVerticalStep,1);
});
test("4-Axis Combat stick snaps deliberate changes immediately and ignores octant boundary jitter",()=>{
  const pad={axes:[0,0],buttons:Array(16).fill(0)};
  const stock=createGamepad({getPads:()=>[pad]}), tuned=createGamepad({getPads:()=>[pad]});
  function sample(angle,r=.7){
    const a=angle*Math.PI/180;
    pad.axes=[Math.cos(a)*r,Math.sin(a)*r];
    return [stock.poll(),tuned.poll(1/60,true)].map(({intent:i})=>[i.moveX,i.moveY]);
  }
  assert.deepEqual(sample(0,.32),[[0,0],[0,0]]);
  assert.deepEqual(sample(0,.36),[[0,0],[1,0]]);
  assert.deepEqual(sample(19),[[1,0],[1,0]]);
  assert.deepEqual(sample(20),[[1,0],[1,1]]);
  assert.deepEqual(sample(16),[[1,0],[1,1]]);
  assert.deepEqual(sample(14),[[1,0],[1,0]]);
  assert.deepEqual(sample(180),[[-1,0],[-1,0]]);
  assert.deepEqual(sample(-161),[[-1,0],[-1,0]]);
  assert.deepEqual(sample(-160),[[-1,0],[-1,-1]]);
  assert.deepEqual(sample(-151),[[-1,-1],[-1,-1]]);
  assert.deepEqual(sample(0,.23),[[0,0],[0,0]]);
  pad.buttons[14]=1;
  const press=tuned.poll(1/60,true);
  assert.deepEqual([press.intent.moveX,press.intent.moveY,press.dpadStep],[-1,0,-1]);
  assert.equal(tuned.poll(.5,true).dpadStep,0);
});
test("the earlier diagonal threshold is symmetrical at all four cardinals and tilt strengths",()=>{
  const axes=[[1,0],[0,1],[-1,0],[0,-1]];
  for (const r of [.34,.7,1]) for (const side of [-1,1]) for (let i=0;i<4;i++) {
    const pad={axes:[0,0],buttons:Array(16).fill(0)};
    const gp=createGamepad({getPads:()=>[pad]});
    function point(offset){
      const a=(i*90+side*offset)*Math.PI/180;
      pad.axes=[r*Math.cos(a),r*Math.sin(a)];
      const {intent}=gp.poll(1/60,true);
      return [intent.moveX,intent.moveY];
    }
    const current=axes[i], neighbor=axes[(i+side+4)%4], diagonal=current.map((v,j)=>v+neighbor[j]);
    assert.deepEqual(point(17),current,"acquire cardinal from idle");
    assert.deepEqual(point(19),current,"hold cardinal before entry threshold");
    assert.deepEqual(point(20),diagonal,"instant diagonal at 20 degrees");
    assert.deepEqual(point(16),diagonal,"retain diagonal during small jitter");
    assert.deepEqual(point(14),current,"return inside 15 degree edge");
    pad.axes=[0,0]; gp.poll(1/60,true);
    assert.deepEqual(point(18.5),diagonal,"acquire diagonal from idle");
  }
});
test("nonattacking ring survives; buffered release starts exactly one nonhoming shot on next tick",()=>{
  const room=rangedAimRooms[RANGED_AIM_TEST];
  const s=createState(room,indexDefs(JSON.parse(readFileSync("assets/props/manifest.json")),"props"));
  s.player.loadout.ownedWeapons.push("hopglass_decanter");
  equipWeapon(s.player.loadout,"hopglass_decanter");
  const before=s.enemies.map(e=>[e.x,e.y,e.hp]);
  assert.equal(before.length,8);
  for(const e of s.enemies) assert.ok(Math.hypot(e.x-s.player.x,e.y-s.player.y)>3.5);
  const input=createActionInput(), clock={};
  const action=createRangedAim();
  action.begin("keys",0); step(s,input.consume(clock),1/60);
  assert.equal(s.projSeq,undefined);
  const f={x:Math.SQRT1_2,y:Math.SQRT1_2};
  assert.equal(action.finish("keys",90).aimed,false);
  input.press("ranged",{}, {shotDirection:f});
  // Release is accepted with no sim needed. Next single tick starts and launches exactly one shot.
  step(s,input.consume(clock),1/60);
  assert.equal(s.projSeq,1);
  assert.equal(s.projectiles[0].dx,f.x);
  assert.equal(s.projectiles[0].dy,f.y);
  for(let i=0;i<220;i++) step(s,input.consume({moveX:-1,moveY:0}),1/60);
  assert.equal(s.projSeq,1);
  assert.ok(s.player.x < room.playerStart.x);
  assert.deepEqual(s.enemies.map(e=>[e.x,e.y,e.hp]),before);
  assert.equal(s.player.hp,5);
  assert.ok(s.events.some(e=>e.type==="hit" && e.id==="aim_post_1"));
});

test("Decanter releases facing on the next tick, without redirecting the shot or skipping recovery",()=>{
  const room=rangedAimRooms[RANGED_AIM_TEST];
  const props=indexDefs(JSON.parse(readFileSync("assets/props/manifest.json")),"props");
  const setup=room=>{
    const s=createState(room,props);
    s.player.loadout.ownedWeapons.push("hopglass_decanter");
    equipWeapon(s.player.loadout,"hopglass_decanter");
    s.player.facing={x:1,y:0};
    return s;
  };
  const dt=1/60, right={x:1,y:0};
  const shot={press:{action:"ranged",shotDirection:right}};
  const s=setup(room);
  step(s,shot,dt);
  assert.equal(s.projectiles.length,1);
  assert.equal(snapshot(s).player.attack.freeTurn,undefined,"preserve first visible release pose");
  step(s,{moveX:0,moveY:-1,press:{action:"attack"}},dt);
  assert.deepEqual(s.player.facing,{x:0,y:-1});
  assert.equal(s.player.attack.kind,"spill","only motion is freed; recovery still blocks next attack");
  assert.equal(snapshot(s).player.attack.freeTurn,true);
  assert.equal(s.projectiles[0].dx,1);
  assert.equal(s.projectiles[0].dy,0);
  for(let i=0;i<35;i++)step(s,{},dt);
  assert.equal(s.projSeq,1);
  assert.deepEqual(s.player.facing,{x:0,y:-1},"impact must not alter facing");
  const still=setup(room); step(still,shot,dt);
  for(let i=0;i<35;i++)step(still,{},dt);
  assert.deepEqual(still.player.facing,right,"idle keeps the initial shot facing");
  // Even with a selected direction, a normal room retains its stock movement lock.
  const normal=setup({...room,decanterAim:false});
  step(normal,shot,dt);
  for(let i=0;i<=ATTACKS.spill.windup;i++)step(normal,{moveY:-1},dt);
  assert.equal(normal.projSeq,1);
  assert.deepEqual(normal.player.facing,right);
  assert.equal(snapshot(normal).player.attack.freeTurn,undefined);
});

test("tankard swing preserves all four diagonals in the two test rooms, without broadening reach", async () => {
  const {brewhandPilotRooms,BREWHAND_PILOT}=await import("../src/data/world/brewhandPilot.js");
  const props=indexDefs(JSON.parse(readFileSync("assets/props/manifest.json")),"props"), dt=1/60;
  for (const room of [rangedAimRooms[RANGED_AIM_TEST],brewhandPilotRooms[BREWHAND_PILOT]]) {
    for(const [x,y] of [[1,1],[1,-1],[-1,1],[-1,-1]]) {
      for(const activeDirection of [false,true]) {
        const s=createState(room,props), d={x:x*Math.SQRT1_2,y:y*Math.SQRT1_2};
        const p=s.player; p.facing=activeDirection ? {x:0,y:1} : {...d};
        if(p.loadout.mug!=="wooden_tankard") {
          p.loadout.ownedWeapons.push("wooden_tankard");
          equipWeapon(p.loadout,"wooden_tankard");
        }
        step(s,{press:{action:"attack",moveX:activeDirection?x:0,moveY:activeDirection?y:0}},dt);
        assert.deepEqual(p.attack.facing,d);
        assert.equal(p.attack.radius,ATTACKS.tankard.radius);
        const reach=p.attack.reach;
        for(let i=0;i<ATTACKS.tankard.windup;i++)step(s,{},dt);
        const h=snapshot(s).player.attack.hitbox;
        assert.ok(Math.abs(h.x-p.x-d.x*reach)<1e-8 && Math.abs(h.y-p.y-d.y*reach)<1e-8);
        for(let i=0;i<30;i++)step(s,{},dt);
        assert.deepEqual(p.facing,d);
        step(s,{moveY:-1},dt);
        assert.deepEqual(p.facing,{x:0,y:-1});
      }
    }
  }
  const stock=createState({...rangedAimRooms[RANGED_AIM_TEST],eightWayTankard:false},props);
  step(stock,{press:{action:"attack",moveX:1,moveY:-1}},dt);
  assert.deepEqual(stock.player.attack.facing,{x:0,y:-1});
});

test("a short axis release around a diagonal smack does not replace the swing or final facing",()=>{
  const room=rangedAimRooms[RANGED_AIM_TEST], dt=1/60;
  const props=indexDefs(JSON.parse(readFileSync("assets/props/manifest.json")),"props");
  const d={x:Math.SQRT1_2,y:-Math.SQRT1_2}, diagonal={moveX:1,moveY:-1}, cardinal={moveX:0,moveY:-1};
  function setup(){
    const s=createState(room,props);
    step(s,diagonal,dt);
    return s;
  }
  const before=setup();
  step(before,cardinal,dt);
  step(before,{...cardinal,press:{action:"attack",...cardinal}},dt);
  assert.deepEqual(before.player.attack.facing,d);

  const beforeNeutral=setup();
  step(beforeNeutral,cardinal,dt);
  step(beforeNeutral,{press:{action:"attack"}},dt);
  assert.deepEqual(beforeNeutral.player.attack.facing,d);

  const intentional=setup();
  for(let i=0;i<6;i++)step(intentional,cardinal,dt);
  step(intentional,{...cardinal,press:{action:"attack",...cardinal}},dt);
  assert.deepEqual(intentional.player.attack.facing,{x:0,y:-1});

  function playToRecovery(){
    const s=setup();
    step(s,{...diagonal,press:{action:"attack",...diagonal}},dt);
    while(s.player.attack)step(s,cardinal,dt);
    return s;
  }
  const after=playToRecovery();
  const oldY=after.player.y;
  for(let i=0;i<3;i++)step(after,cardinal,dt);
  step(after,{},dt);
  assert.ok(after.player.y<oldY,"translation still responds while the resting-facing grace runs");
  assert.deepEqual(after.player.facing,d);
  step(after,cardinal,dt);
  assert.deepEqual(after.player.facing,{x:0,y:-1},"new press after neutral turns immediately");

  const sustained=playToRecovery();
  for(let i=0;i<8;i++)step(sustained,cardinal,dt);
  assert.deepEqual(sustained.player.facing,{x:0,y:-1},"held adjacent turn is honored");
  const explicit=playToRecovery();
  step(explicit,{moveX:-1,moveY:0},dt);
  assert.deepEqual(explicit.player.facing,{x:-1,y:0},"different direction turns immediately");
});

test("only the Decanter gets 20% extra travel, and aim uses the same limit",async()=>{
  const {blastTuning,mugDef}=await import("../src/sim/loadout.js");
  const room=rangedAimRooms[RANGED_AIM_TEST], vessel=mugDef("hopglass_decanter"), d=ATTACKS.spill.projectile;
  const {range,exactRange}=blastTuning(room,vessel);
  assert.equal(range,10.5);assert.equal(exactRange,true);
  const base={...room,decanterRangeScale:undefined};
  assert.deepEqual(blastTuning(base,vessel),{range:8.75,exactRange:false});
  assert.deepEqual(blastTuning(room,mugDef("wooden_tankard")),{range:7,exactRange:false});
  const at={x:2,y:7}, f={x:1,y:0};
  const extra=t("extra",at.x+10.6,at.y), outside=t("outside",at.x+range+d.muzzle+.01,at.y);
  const wall={x:8,y:7,w:.7,h:2};
  const aim=(r,targets,walls=[])=>aimCandidates(at,f,targets,walls,r,d.radius,{muzzle:d.muzzle});
  assert.equal(aim(8.75,[extra]).length,0);
  assert.equal(aim(range,[extra,outside])[0].target.id,"extra");
  assert.equal(aim(range,[outside]).length,0);
  assert.equal(aim(range,[extra],[wall]).length,0);
  const props=indexDefs(JSON.parse(readFileSync("assets/props/manifest.json")),"props");
  function shoot(r,targets,obstacle){
    const s=createState({...r,enemies:[],playerStart:at},props);
    if(obstacle)s.colliders.push(obstacle);
    s.targets=targets.map(t=>({...t,radius:.2}));
    s.player.loadout.ownedWeapons.push(vessel.id);
    equipWeapon(s.player.loadout,vessel.id);
    s.player.facing=f;
    step(s,{press:{action:"ranged",shotDirection:f}},1/60);
    const shot=s.projectiles[0];
    for(let i=0;i<85;i++)step(s,{},1/60);
    return {s,shot};
  }
  const ordinary=shoot(base,[extra]), extended=shoot(room,[extra]), blocked=shoot(room,[extra],wall);
  assert.equal(ordinary.s.targets[0].hp,3);
  assert.equal(extended.s.targets[0].hp,1.5);
  assert.equal(blocked.s.targets[0].hp,3);
  assert.ok(extended.shot.travelled>ordinary.shot.range);
  assert.equal(extended.shot.speed,ordinary.shot.speed);
  assert.equal(extended.shot.damage,ordinary.shot.damage);
  const empty=shoot(room,[]);
  assert.equal(empty.shot.travelled,range);
  assert.equal(empty.s.projectiles.length,0);
});

test("Foam Splash expands evenly to a 2.4-radius ring",()=>{
  const room=rangedAimRooms[RANGED_AIM_TEST], props=indexDefs(JSON.parse(readFileSync("assets/props/manifest.json")),"props");
  const dt=1/60, at=room.playerStart, splash=ATTACKS.splash;
  const cases=[[1,0],[-1,0],[0,1],[0,-1],[Math.SQRT1_2,Math.SQRT1_2],[-Math.SQRT1_2,-Math.SQRT1_2]];
  function testRoom(test){
    const s=createState({...room,enemies:[],foamSplashRadiusScale:test ? room.foamSplashRadiusScale : undefined},props);
    s.targets=[...cases.map(([x,y],i)=>({...t("edge_"+i,at.x+x*2.25,at.y+y*2.25),radius:.1})),
      {...t("outside",at.x+2.52,at.y),radius:.1}, {...t("inside",at.x+.9,at.y),radius:.1}];
    const fill=s.player.loadout.fill;
    step(s,{press:{action:"splash"}},dt);
    const cost=fill-s.player.loadout.fill, cooldown=s.player.cooldowns.splash, power=s.player.attack.damage;
    for(let i=0;i<splash.windup;i++)step(s,{},dt);
    const attack=snapshot(s).player.attack;
    return {s,attack,cost,cooldown,power};
  }
  const current=testRoom(true), base=testRoom(false);
  assert.deepEqual([current.cost,current.cooldown,current.power],[base.cost,base.cooldown,base.power]);
  assert.equal(current.cost,splash.cost);
  assert.equal(current.attack.hitbox.r,2.4);
  assert.equal(current.attack.radius,2.4);
  assert.equal(base.attack.hitbox.r,2);
  const n=cases.length;
  assert.ok(current.s.targets.slice(0,n).every(t=>t.hp===3-current.power));
  assert.ok(base.s.targets.slice(0,n).every(t=>t.hp===3));
  assert.equal(current.s.targets[n].hp,3);
  assert.equal(current.s.targets[n+1].hp,base.s.targets[n+1].hp);
  assert.equal(current.s.projectiles.length,0);
});

test("Adventure and Development share battle rules on entry, restore and retry without changing room definitions",async()=>{
  const {roomForCombatProfile}=await import("../src/sim/combatProfile.js");
  const {companyRooms}=await import("../src/data/company.js");
  const {sandboxRooms}=await import("../src/data/world/sandbox.js");
  const {templateRegistry,DUNGEON_TEMPLATES}=await import("../src/data/world/dungeonTemplates.js");
  const {makeTransitionSave,sanitizeSave}=await import("../src/save/save.js");
  const {restoreState,respawn}=await import("../src/sim/index.js");
  const {createStory}=await import("../src/story/story.js");
  const {mugDef,blastTuning}=await import("../src/sim/loadout.js");
  const {createSession}=await import("../src/save/session.js");
  const {buildEnemies}=await import("../src/sim/enemies.js");
  const props=indexDefs(JSON.parse(readFileSync("assets/props/manifest.json")),"props");
  const shared=companyRooms.wild_fork;
  const original=JSON.stringify(shared);
  const make=roomForCombatProfile;
  const normal=make(shared), preview=make(shared);
  assert.notEqual(normal,shared);
  assert.notEqual(normal.enemies,preview.enemies);
  assert.deepEqual(normal,preview);
  assert.equal(normal.decanterAim,true);
  assert.equal(preview.eightWayTankard,true);
  assert.equal(preview.foamSplashRadiusScale,1.2);
  assert.equal(normal.enemies.find(e=>e.id==="wild_hand").duel,true);
  assert.equal(preview.enemies.find(e=>e.id==="wild_hand").duel,true);
  assert.equal(preview.enemies.find(e=>e.id==="wild_hand").tankardReceiverPad,.125);
  assert.ok(preview.enemies.every(e=>e.kind==="brewhand"||(!e.duel&&!e.tankardReceiverPad)));
  const s=createState(preview,props), a=createState(normal,props), f={x:Math.SQRT1_2,y:-Math.SQRT1_2}, dt=1/60;
  step(s,{press:{action:"attack",moveX:1,moveY:-1}},dt);
  step(a,{press:{action:"attack",moveX:1,moveY:-1}},dt);
  assert.deepEqual(s.player.attack.facing,f);
  assert.deepEqual(a.player.attack.facing,f);
  const store=new Map(), kv={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
  const devSession=createSession("labyrinth.0",undefined,kv), advSession=createSession("adventure.2","test-owner",kv);
  const story=createStory();
  const transition=makeTransitionSave(s,story,{room:shared.id,...shared.playerStart});
  assert.equal(devSession.write(transition,null),true);
  assert.equal(advSession.read(),null);
  assert.equal(JSON.stringify(transition).includes("decanterRangeScale"),false);
  assert.equal(advSession.write(transition,null),true);
  for (const session of [devSession,advSession]) {
    const reopened=make(shared), state=createState(reopened,props);
    restoreState(state,sanitizeSave(session.read().save,reopened,5));
    assert.equal(state.enemies.find(e=>e.id==="wild_hand").duel,true);
    respawn(state);
    assert.equal(state.enemies.find(e=>e.id==="wild_hand").duel,true);
  }
  assert.equal(JSON.stringify(shared),original);
  const stretch=room=>blastTuning(make(room),mugDef("hopglass_decanter")).range;
  assert.equal(stretch(shared),10.5);

  for (const typed of [...Object.values(companyRooms), ...Object.values(sandboxRooms),
    ...DUNGEON_TEMPLATES.flatMap(t=>t.rooms)]) {
    assert.equal(make(typed).eightWayTankard,true,typed.id);
  }
  for (const id of ["wild_halls","wild_depths"]) {
    const floor=companyRooms[id];
    for (const x of [-1,1]) for (const y of [-1,1]) {
      const state=createState(make(floor),props);
      step(state,{press:{action:"attack",moveX:x,moveY:y}},dt);
      assert.deepEqual(state.player.attack.facing,{x:x*Math.SQRT1_2,y:y*Math.SQRT1_2});
    }
  }

  for (const source of [companyRooms,sandboxRooms,templateRegistry("dungeon-crawl")]) {
    let brewhands=0;
    for(const typed of Object.values(source)){
      const r=make(typed);
      assert.equal(r.eightWayTankard,true);
      assert.equal(r.foamSplashRadiusScale,1.2);
      assert.equal(stretch(typed),10.5);
      for (const group of [r,...r.waves||[]]) for(const e of buildEnemies(group)) {
        if(e.kind==="brewhand"){brewhands++;assert.equal(e.duel,true);assert.equal(e.tankardReceiverPad,.125);}
        else{assert.equal(e.duel,undefined);assert.equal(e.tankardReceiverPad,undefined);}
      }
    }
    assert.ok(brewhands>0);
  }
  const aim=make(rangedAimRooms[RANGED_AIM_TEST]);
  assert.equal(aim.foamSplashRadiusScale,1.2);
  assert.ok(aim.enemies.every(e=>!e.duel&&!e.tankardReceiverPad),"stationary aim dummies stay inert");
  const wooden=createState(preview,props);
  wooden.player.facing={x:0,y:-1};
  step(wooden,{press:{action:"ranged",shotDirection:{x:1,y:0}}},dt);
  assert.equal(wooden.projectiles.length,0,"aiming preserves normal windup");
  assert.equal(wooden.player.attack.range,7);
  assert.deepEqual(wooden.player.attack.facing,{x:1,y:0});
  for (let i=0;i<ATTACKS.spill.windup;i++) step(wooden,{},dt);
  assert.equal(wooden.projectiles[0].dx,1);
});

test("journal guides Development puzzles and notices only changed goals rather than arbitrary story edits",async()=>{
  const {journalStepKey,testJournalGoal}=await import("../src/story/journalGuidance.js");
  const {createStory}=await import("../src/story/story.js");
  const {companyObjective}=await import("../src/story/company.js");
  const {dryObjective}=await import("../src/story/dryValley.js");
  const {templateRegistry}=await import("../src/data/world/dungeonTemplates.js");
  const story=createStory(), sluice=templateRegistry("dungeon-crawl").dev_crawl_sluice;
  const guidance=()=>testJournalGoal({room:sluice,story,kind:"dungeon"});
  assert.match(guidance().text,/vent the west pipe|Vent west/);
  const before=journalStepKey(guidance());
  story.apply({unrelated_flavor:true});
  assert.equal(journalStepKey(guidance()),before);
  story.apply({crawl_vent:true});
  assert.match(guidance().text,/east crank/);
  assert.notEqual(journalStepKey(guidance()),before);
  story.apply({crawl_drain:true});
  assert.match(guidance().text,/North tunnel open/);
  const legacyBefore=journalStepKey(dryObjective(story,"dry_meadow"));
  story.apply({dry_hens:true});
  assert.notEqual(journalStepKey(dryObjective(story,"dry_meadow")),legacyBefore);
  const first=companyObjective(story,"wild_fork");
  story.apply({wild_fork_clear:true});
  assert.notEqual(journalStepKey(companyObjective(story,"wild_fork")),journalStepKey(first));
  const aim=testJournalGoal({room:rangedAimRooms[RANGED_AIM_TEST],story,kind:"aim",padMode:true});
  assert.match(aim.text,/Tap RB/);
  assert.match(aim.text,/D-pad/);
});

test("the wider splash reaches across open thresholds but stops at closed gates and scenery", async () => {
  const {roomForCombatProfile}=await import("../src/sim/combatProfile.js");
  const room=roomForCombatProfile({
    id:"test", bounds:{minX:0,minY:0,maxX:12,maxY:12}, playerStart:{x:6,y:6},
    gates:[{id:"door",x:7,y:6,w:.25,h:2}],
    obstacles:[{kind:"pillar",x:5,y:5,w:.5,h:.5}],
    targets:[t("pastDoor",8.6,6),t("behindPillar",4.3,4.3),t("clear",6,8.6)]
  });
  for (const open of [true,false]) {
    const state=createState(room);
    state.gates[0].open=open;
    step(state,{press:{action:"splash"}},1/60);
    for (let i=0;i<ATTACKS.splash.windup;i++) step(state,{},1/60);
    const [door,wall,clear]=state.targets;
    assert.equal(snapshot(state).player.attack.hitbox.r,2.4);
    assert.equal(door.hp<3,open);
    assert.equal(wall.hp,3);
    assert.ok(clear.hp<3);
  }
});
