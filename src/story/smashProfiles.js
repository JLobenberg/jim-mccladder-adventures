const activeKey="jim.smash.player";
export const playerName=value=>Array.from(String(value||"").normalize("NFC").replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g,"").trim().replace(/\s+/g," ")).slice(0,20).join("");
const registryKey="jim.smash.profiles";
const idOf=name=>playerName(name).toLowerCase();
const prefix=id=>"jim.smash.profile."+id+".";
const fallback=new WeakMap();

// Only enumerate keys. Values outside the two legacy tutorial fields are private
// to their owners, even when their prefix looks like a player's name.
function storesFor(browser){
  if(!fallback.has(browser))fallback.set(browser,new Map());
  const memory=fallback.get(browser);
  const stores=[];
  for(const type of ["localStorage","sessionStorage"]){
    try{
      const store=browser[type];
      if(store){store.getItem(activeKey);stores.push(store);}
    }catch{/* Storage disabled. */}
  }
  const get=(store,key)=>{try{return store?.getItem(key)??null;}catch{return null;}};
  const read=(key,tabFirst=false)=>{
    if(memory.has(key))return memory.get(key);
    if(tabFirst)return get(stores.at(-1),key)??get(stores[0],key);
    const value=get(stores[0],key);
    // Once migrated, a missing local field is authoritative. A second tab
    // can still have a session copy from before a reset or deletion.
    if(value!==null || get(stores[0],registryKey)!==null)return value;
    return get(stores[1],key);
  };
  function write(key,value){
    const primary=key===activeKey?stores.at(-1):stores[0];
    for(const store of stores){
      try{store.setItem(key,value);}catch{/* Keep a working copy below. */}
    }
    if(get(primary,key)===value)memory.delete(key);
    else memory.set(key,value);
  }
  function names(){
    const list=new Map();
    const add=name=>{
      if(typeof name==="string" && playerName(name)===name && name && !list.has(idOf(name)))list.set(idOf(name),name);
    };
    const registry=read(registryKey);
    if(registry!==null){
      try{
        const parsed=JSON.parse(registry);
        if(Array.isArray(parsed))parsed.forEach(add);
      }catch{/* Recover from recognized fields below. */}
    }
    const sources=get(stores[0],registryKey)===null?stores:stores.slice(0,1);
    for(const store of sources)add(playerName(get(store,activeKey)));
    add(memory.get(activeKey));
    function legacy(key){
      const match=/^jim\.smash\.profile\.(.+)\.(tutorials|learned)$/u.exec(key);
      if(match && idOf(match[1])===match[1])add(match[1]);
    }
    for(const store of sources){
      try{for(let i=0;i<store.length;i++)legacy(store.key(i));}catch{/* No enumeration. */}
    }
    for(const key of memory.keys())legacy(key);
    return list;
  }
  function register(list){
    // Import session-only legacy data before switching to authoritative reads.
    if(stores.length===2 && read(registryKey)===null){
      for(const id of list.keys())for(const suffix of ["tutorials","learned"]){
        const key=prefix(id)+suffix, value=read(key);
        if(value!==null && get(stores[0],key)===null)write(key,value);
      }
    }
    write(registryKey,JSON.stringify([...list.values()]));
  }
  function change(name,remove){
    const id=idOf(name), list=names();
    if(!list.has(id) || playerName(name)!==name)return false;
    if(remove)list.delete(id);
    const keys=[prefix(id)+"tutorials",prefix(id)+"learned"];
    const json=JSON.stringify([...list.values()]);
    const undo=[];
    let registered=false;
    // Never report a successful destructive action if a readable copy
    // could not be cleared. Restore the previous values on a partial failure.
    try{
      for(const store of stores){
        const clear=[...keys];
        if(remove && idOf(store.getItem(activeKey))===id)clear.push(activeKey);
        // A store that never accepted the registry may be read-only.
        // Still clear any legacy fields it holds, but don't require a new write.
        const known=store.getItem(registryKey)!=null;
        if(known){clear.push(registryKey);registered=true;}
        for(const key of clear){
          const old=store.getItem(key), value=key===registryKey?json:null;
          if((old??null)===value)continue;
          if(value===null)store.removeItem(key);
          else store.setItem(key,value);
          undo.push(()=>old==null?store.removeItem(key):store.setItem(key,old));
          if((store.getItem(key)??null)!==value)throw Error("Storage unavailable");
        }
      }
    }catch{
      for(const restore of undo.reverse())try{restore();}catch{/* Report failure. */}
      return false;
    }
    for(const key of keys)memory.delete(key);
    if(remove && idOf(memory.get(activeKey))===id)memory.delete(activeKey);
    if(registered)memory.delete(registryKey);
    else memory.set(registryKey,json);
    return true;
  }
  return {read,write,names,register,change};
}

export function tutorialPreference(browser){
  const {read,write,names,register,change}=storesFor(browser);
  const list=names(), active=idOf(read(activeKey,true));
  if(list.size && read(registryKey)===null)register(list);
  const name=list.get(active)||"";
  const base=name?prefix(active):"jim.smash.";
  const loadLessons=()=>new Set((read(base+"learned")||"").split(",").filter(Boolean));
  let learned=loadLessons(), choice=read(base+"tutorials");
  function update(target,remove){
    if(!change(target,remove))return false;
    if(idOf(target)===active){learned.clear();choice=null;}
    return true;
  }
  const current=()=>!name || names().has(active);
  return {
    name,
    profiles(){return [...names().values()];},
    reset(name){return update(name,false);},
    remove(name){return update(name,true);},
    get enabled(){
      return choice==="on"?true:choice==="off"?false:null;
    },
    set(value){if(current()){choice=value?"on":"off";write(base+"tutorials",choice);}},
    get count(){return learned.size;},
    has(id){return learned.has(id);},
    learn(id){
      if(!current())return;
      learned=loadLessons();
      learned.add(id);
      write(base+"learned",[...learned].join(","));
    },
    select(value){
      const next=playerName(value);
      if(!next)return false;
      const id=idOf(next), players=names();
      const inherit=!players.size && read(registryKey)===null && read("jim.smash.tutorials")==="off";
      if(!players.has(id))players.set(id,next);
      register(players);
      write(activeKey,players.get(id));
      if(inherit)write(prefix(id)+"tutorials","off");
      return true;
    }
  };
}
