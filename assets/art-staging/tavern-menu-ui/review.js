import {createTitleView} from '../../../src/ui/titleView.js';
import {createTitleMenu} from '../../../src/ui/titleMenu.js';
import {createPauseMenu} from '../../../src/ui/pauseMenu.js';
import {createSlotMenu} from '../../../src/ui/slotMenu.js';
import {createInventoryView} from '../../../src/ui/inventoryView.js';
import {createInventoryMenu} from '../../../src/ui/inventoryMenu.js';
import {createJournal} from '../../../src/ui/journal.js';
import {createTutorialView} from '../../../src/ui/tutorialView.js';
import {skinVars} from '../../../src/ui/skin.js';
import {addItem,createInventory} from '../../../src/sim/inventory.js';
import {ICON_FOR,iconCell,MUG_ICON_FOR,DRINK_ICON_FOR} from '../../../src/data/inventory_icons.js';
import {setControlsMode} from '../../../src/ui/controls.js';
import {tutorials} from '../../../src/data/tutorials.js';
import {companyRooms} from '../../../src/data/company.js';
const q=new URLSearchParams(location.search);
// Reuse the current inline base rules and tutorial CSS without changing game.html.
const gamePage=new DOMParser().parseFromString(await fetch('game.html').then(r=>r.text()),'text/html');
for(const el of gamePage.querySelectorAll('style, link[rel=stylesheet]'))document.head.append(el.cloneNode(true));
const stylesheet=document.createElement('link');
stylesheet.rel='stylesheet';
stylesheet.href='assets/art-staging/tavern-menu-ui/tavern-menu.css';
await new Promise((resolve,reject)=>{stylesheet.onload=resolve;stylesheet.onerror=reject;document.head.append(stylesheet);});
const fixtureStorage={getItem:()=>null,setItem:()=>{},removeItem:()=>{}};
const stage=document.querySelector('#stage'), s=Number(q.get('scale')||Math.max(1,Math.floor(Math.min(innerWidth/384,innerHeight/216))));
stage.style.setProperty('--s',s);stage.style.width=384*s+'px';stage.style.height=216*s+'px';
if(q.has('before'))stage.classList.remove('tavern-ui');
const ui=await fetch('./assets/ui/dialogue-ui.json').then(r=>r.json());for(const [k,v] of Object.entries(skinVars(ui,f=>'./assets/ui/'+f)))stage.style.setProperty(k,v);
const bg=new Image();bg.src='assets/art-staging/tavern-menu-ui/previews/world-sample.png';await bg.decode();const c=document.querySelector('#game');c.width=384;c.height=216;c.getContext('2d').drawImage(bg,0,0);
await document.fonts.ready;
let mode=q.get('screen')||'pause';setControlsMode(q.has('pad')?'pad':'keys');
const opts={music:true,fullscreen:false,display:'auto',vibration:true};
const titleMenu=createTitleMenu({campaigns:[{id:'adventure',label:'Start the Adventure',hasSave:false},{id:'test',label:'Test Campaign',hasSave:true},{id:'combat',label:'Combat Test',hasSave:false}],lastId:'test',slotCampaign:'adventure',getOptions:()=>opts});
const pauseMenu=createPauseMenu({getOptions:()=>opts});
const title=createTitleView(stage,{id:'title',onPick:i=>{titleMenu.pick(i);title.show(titleMenu.view())},onHover:i=>{titleMenu.select(i);title.show(titleMenu.view())}});
const pview=()=>{const v=pauseMenu.view();if(v.screen!=='controls')v.footer=q.has('pad')?'D-pad Navigate\nA Select\nB Back':'Up / Down   Navigate\nEnter   Select\nEsc   Back';pause.show(v)};
const pause=createTitleView(stage,{id:'pause',onPick:i=>{pauseMenu.pick(i);pview()},onHover:i=>{pauseMenu.select(i);pview()}});
const inventory=createInventory();for(const [id,n] of [['hops',4],['water',3],['pub_pretzel',2],['iron_band',1],['oak_stave',1],['fresh_foam_refill',2],['yeast_clump',1],['master_tap_key',1]])addItem(inventory,id,n);
const im=createInventoryMenu(inventory,{flagOn:()=>true,level:()=>5,mugFull:()=>false,equippedMug:()=> 'wooden_tankard'});
const invHeader={weapon:'Wooden Tankard',drink:'Lager',fill:'4 / 6',weaponIcon:iconCell(MUG_ICON_FOR,'wooden_tankard'),drinkIcon:iconCell(DRINK_ICON_FOR,'lager')};
const showInv=()=>inv.show(im.view(),invHeader,'Arrows / Enter · Esc Back','keys');
const inv=createInventoryView(stage,{onClickSlot:i=>{im.clickSlot(i);showInv()},onClickChoice:i=>{im.clickChoice(i);showInv()},onClose:()=>inv.hide(),onHelp:()=>{},onCancel:()=>{im.cancel();showInv()}});
const story={version:1,get:k=>['co_friends','visited_dry_arrival','visited_dry_crossing','visited_dry_village','visited_dry_orchard'].includes(k),matches:()=>true};
const guide={pages:()=>tutorials.map(t=>({category:t.category,title:t.title,item:t.item,status:'Learned',lines:t.steps.map(s=>s.keys)}))};
const objective=()=>({title:'The Dry Tap Affliction',text:'The last functioning pub has run dry.',task:'Speak to the villagers and find out what happened to the beer.',company:true,location:'Schnitzelfritz Village'});
const journal=createJournal(stage,[],story,()=>({hops:4,water:3}),objective,guide,()=>q.has('pad')?'pad':'keys',{room:companyRooms.dry_village,player:{x:15,y:17}});
const tut=createTutorialView(stage,{skip:()=>{},practice:()=>{},openPack:()=>{},openJournal:()=>{},openMenu:()=>{},brew:()=>{},drink:()=>{}});
if(mode==='title'){title.show(titleMenu.view());}
else if(mode==='options'){titleMenu.pick(titleMenu.view().items.indexOf('Options'));title.show(titleMenu.view());}
else if(mode==='save'){const slots=createSlotMenu({freshSave:()=>({}),input:()=>'',defaultName:()=> 'Jim',storage:fixtureStorage});title.show(slots.view());}
else if(mode==='name'){const slots=createSlotMenu({freshSave:()=>({}),input:()=>'',defaultName:()=> 'Jim',storage:fixtureStorage});slots.pick(0);title.show(slots.view());}
else if(mode==='pack'||mode==='lesson'){im.confirm();im.move(1,0);showInv();if(mode==='lesson')tut.draw({id:'heal',title:'Recover hearts',position:2,total:3,target:'item',text:'Move to the Pub Pretzel with the arrows. Press Enter to pick it.',item:'pub_pretzel'},'keys',true,true,2,false,true);}
else if(mode==='lesson-below'){tut.draw({id:'combat',title:'Block',position:3,total:5,target:null,below:true,text:'Hold Shift and face the attacker to block.',item:null,move:true},'keys',false,true,0,false,true);}
else if(mode==='journal'||mode==='library'||mode==='map'){journal.toggle();if(mode==='library')journal.input('ArrowRight');if(mode==='map'){journal.input('ArrowRight');journal.input('ArrowRight');journal.input('ArrowRight');}}
else {pauseMenu.open();if(mode==='controls')pauseMenu.pick(7);if(mode==='confirm')pauseMenu.pick(9);if(mode==='defeat')pauseMenu.openDefeat();if(mode==='summary')pauseMenu.openSummary(['The road north is open.','Hops gathered: 4','Water gathered: 3']);pview();}
window.ready=true;
