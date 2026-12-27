// Per-record three-way merge. Missing entries represent deletions only
// when the record existed at the last successful sync.
function mergeLife(base,local,remote,resolve){
  const same=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
  const keys=(...maps)=>[...new Set(maps.flatMap(m=>[...m.keys()]))];
  const choose=(path,b,l,r)=>{
    if(same(l,r)||same(b,r))return l;
    if(same(b,l))return r;
    return resolve(path,l,r);
  };
  function records(name,b,l,r,array){
    const map=x=>new Map(array?x.map(v=>[v.id,v]):Object.entries(x));
    const a=map(b),d=map(l),c=map(r), out=new Map();
    for(const k of keys(c,d,a)){
      const value=choose(name+' / '+k,a.get(k),d.get(k),c.get(k));
      if(value!==undefined)out.set(k,value);
    }
    return array?[...out.values()]:Object.fromEntries(out);
  }
  const result={};
  for(const k of new Set([...Object.keys(base),...Object.keys(local),...Object.keys(remote)])){
    let v;
    if(Array.isArray(base[k])) v=records(k,base[k],local[k],remote[k],true);
    else if(['settings','days','balance'].includes(k))v=records(k,base[k],local[k],remote[k],false);
    else v=choose(k,base[k],local[k],remote[k]);
    if(v!==undefined) Object.defineProperty(result,k,{value:v,enumerable:true});
  }
  return result;
}

window.LifeSync=(()=>{
  const prefix=Store.key+':sync:';
  const get=k=>localStorage.getItem(prefix+k);
  const put=(k,v)=>localStorage.setItem(prefix+k,v);
  const json=JSON.stringify;
  let api,auth,db,busy=false,timer,output,button,logout,status='Local only. Sync is optional.';
  function show(message){
    status=message;
    if(output)output.textContent=status;
    if(button)button.textContent=!api?'Connect Firebase':!auth.currentUser?'Sign in with Google':
      get('enabled')==='yes'?'Sync now':'Enable sync';
    if(logout)logout.hidden=!auth?.currentUser;
  }
  function pause(){
    clearTimeout(timer);
    if(!api&&!get('config')) return;
    put('enabled','no');
    localStorage.removeItem(prefix+'base');
    show('Sync paused. Local data stays on this device.');
  }
  function schedule(ms=1500){
    if(!api||get('enabled')!=='yes')return;
    if(ms===1500)show('Saved locally. Waiting to sync.');
    clearTimeout(timer);
    timer=setTimeout(()=>run(false),ms);
  }
  function failure(e){
    show('Local only for now. '+(e.code||e.message||'Check your connection.')+' Retry in Settings.');
  }
  async function setup(config){
    const root='https://www.gstatic.com/firebasejs/11.10.0/firebase-';
    const [app,a,f]=await Promise.all(['app','auth','firestore-lite'].map(n=>import(root+n+'.js')));
    const instance=app.initializeApp(config);
    auth=a.getAuth(instance);
    db=f.getFirestore(instance);
    api={...a,...f};
    await auth.authStateReady();
    show(auth.currentUser?'Connected. Sync paused or waiting.':'Ready for Google sign-in.');
    schedule(50);
  }
  async function connect(){
    try{
      if(!api){
        const raw=prompt('Paste the Firebase web app config from your own project. Never paste a private key.');
        if(!raw)return;
        const pick=k=>raw.match(new RegExp('["\\x27]?'+k+'["\\x27]?\\s*:\\s*["\\x27]([\\w:-]+)["\\x27]'))?.[1];
        const projectId=pick('projectId'),apiKey=pick('apiKey'),appId=pick('appId');
        if(!/^[a-z][a-z0-9-]{4,29}$/.test(projectId||'')||!apiKey||!appId)throw Error('Missing projectId, apiKey or appId.');
        if(get('owner')&&!get('owner').startsWith(projectId+'/'))throw Error('Use the original project on this browser.');
        const config={projectId,apiKey,appId,authDomain:projectId+'.firebaseapp.com'};
        put('config',json(config));
        await setup(config);
        return;
      }
      if(!auth.currentUser)await api.signInWithPopup(auth,new api.GoogleAuthProvider());
      if(get('enabled')!=='yes'){
        const owner=auth.app.options.projectId+'/'+auth.currentUser.uid;
        if(get('owner')&&get('owner')!==owner)throw Error('Sign out and use the original Google account.');
        if(!confirm('Sync all local Life OS data, including health logs, with '+auth.currentUser.email+' in '+auth.app.options.projectId+'? Use only your own secured project. Export a backup first.'))return;
        put('owner',owner);
        put('enabled','yes');

      }
      await run(true);
    }catch(e){failure(e);}
  }
  function resolve(path,local,remote){
    const display=x=>x===undefined?'Deleted':json(x).slice(0,500);
    const pick=prompt('Two edits to '+path+'. Enter 1 for this device or 2 for cloud. Cancel pauses sync.\n1. '+display(local)+'\n2. '+display(remote));
    if(pick==='1')return local;
    if(pick==='2')return remote;
    throw Error('Conflict unresolved.');
  }
  async function run(manual){
    if(busy||!api||get('enabled')!=='yes'||(!manual&&document.hidden))return;
    if(!navigator.onLine)return show('Offline. Saved locally until reconnect.');
    const user=auth.currentUser;
    if(!user||get('owner')!==auth.app.options.projectId+'/'+user.uid)return show('Sign in with the original Google account.');
    if(Store.error||Store.warning)return show('Check local save warnings before syncing.');
    busy=true;
    try{
      const initial=Store.original, saved=get('base');
      if(!initial&&saved)throw Error('Local copy missing. Restore a backup first.');
      const current=()=>auth.currentUser===user&&get('enabled')==='yes'&&get('base')===saved&&
        Store.original===initial&&localStorage.getItem(Store.key)===initial;
      const ref=api.doc(db,'lifeos',user.uid);
      const snap=await api.getDoc(ref);
      if(!current())return schedule();
      if(!snap.exists()&&saved)throw Error('Cloud copy missing. Sync stopped.');
      const blob=snap.data()?.payload;
      function decode(raw){
        const report=Store.inspect(JSON.parse(raw));
        if(report.missing.length)throw Error('Incomplete data. Sync stopped.');
        return report.next;
      }
      const remote=snap.exists()?decode(blob):Store.blank();
      const base=saved?decode(saved):Store.blank();
      const local=initial?decode(initial):Store.blank();
      const merged=mergeLife(base,local,remote,(...args)=>{
        if(!manual)throw Error('Conflicting edits. Tap Sync now to review.');
        return resolve(...args);
      });
      const payload=json(Store.clean(merged,true));
      if(new Blob([payload]).size>900000)throw Error('Cloud size limit approached. Export a backup.');
      if(!current())return schedule();
      if(blob!==payload){
        await api.runTransaction(db,async tx=>{
          const fresh=await tx.get(ref);
          if(!current()||fresh.data()?.payload!==blob)throw Error('Changed during sync. Retry.');
          tx.set(ref,{payload});
        });
      }
      if(!current())return schedule();
      if(payload!==json(local)||!initial){
        if(!Store.replace(merged,'cloud')){UI.render();throw Error('Local write failed.');}
        UI.render();
      }
      put('base',payload);
      show('Synced at '+new Date().toLocaleTimeString()+' with '+user.email);
    }catch(e){failure(e);}
    finally{busy=false;}
  }
  addEventListener('life-saved',e=>{
    if(e.detail==='local')schedule();
    if(['restore','reset'].includes(e.detail)&&api)pause();
  });
  addEventListener('online',()=>{if(!api)boot();else schedule(100);});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule(200);});
  setInterval(()=>{if(!document.hidden)schedule(100);},60000);
  async function boot(){
    try{const config=get('config');if(config)await setup(JSON.parse(config));}
    catch(e){failure(e);}
  }
  boot();
  return {pause,panel(){
    const {el,card}=UI;
    output=el('p',{role:'status'});
    button=el('button',{class:'primary',onclick:connect});
    logout=el('button',{onclick:async()=>{try{put('enabled','no');clearTimeout(timer);await api.signOut(auth);show('Signed out. Local data remains.');}catch(e){failure(e);}}},'Sign out');
    show(status);
    return card('Device sync','full',output,el('div',{class:'row'},button,logout));
  }};
})();
