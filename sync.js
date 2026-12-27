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
    const root='./firebase-';
    const [app,a,f]=await Promise.all(['app','auth','firestore-lite'].map(n=>import(root+n+'.js?v=11.10.0')));
    const instance=app.initializeApp(config);
    auth=a.getAuth(instance);
    db=f.getFirestore(instance);
    api={...a,...f};
    await auth.authStateReady();
    show(auth.currentUser?'Connected. Sync paused or waiting.':'Ready for Google sign-in.');
    schedule(50);
  }
  // Public web app identifiers. Firestore rules enforce access.
  const web={projectId:'life-os-a624d',authDomain:'life-os-a624d.firebaseapp.com',
    appId:'1:1063947846848:web:418c8ea79ccad1444a5925',
    apiKey:'AIzaSyBfbtQvZv2HThcxRYEUXLllpoCbBdbQsno'};
  function choose(title,details,labels){
    return new Promise(done=>{
      const {el}=UI;
      const box=el('dialog',{'aria-label':title,style:'padding:22px;background:#26253a;color:#fff;border:1px solid #817898;border-radius:22px;width:min(90vw,450px);max-height:80vh;overflow:auto;overflow-wrap:anywhere'},
        el('h2',{style:'color:white'},title),
        el('p',{style:'white-space:pre-wrap;color:white'},details),
        el('div',{class:'row'},[...labels,'Cancel'].map((label,i)=>el('button',{class:'primary',onclick:()=>box.close(String(i))},label))));
      document.body.append(box);
      box.onclose=()=>{const v=box.returnValue;box.remove();done(v);};
      box.showModal();
    });
  }
  async function connect(){
    try{
      if(!api){
        if(get('owner')&&!get('owner').startsWith(web.projectId+'/'))throw Error('This browser belongs to a different project.');
        show('Connecting to Firebase...');
        put('config',json(web));
        await setup(web);
        return;
      }
      if(!auth.currentUser){
        await api.signInWithPopup(auth,new api.GoogleAuthProvider());
        show('Signed in as '+auth.currentUser.email+'. Review before syncing.');
        return;
      }
      if(get('enabled')!=='yes'){
        const owner=auth.app.options.projectId+'/'+auth.currentUser.uid;
        if(get('owner')&&get('owner')!==owner)throw Error('Sign out and use the original Google account.');
        const account=auth.currentUser;
        const answer=await choose('Enable device sync?', 'Sync this browser’s Life OS records, including health logs, with '+account.email+' in '+web.projectId+'? Export a backup first.',['Enable sync']);
        if(answer!=='0'||account!==auth.currentUser)return;
        put('owner',owner);
        put('enabled','yes');

      }
      await run(true);
    }catch(e){failure(e);}
  }
  async function resolve(path,local,remote){
    const display=x=>x===undefined?'Deleted':json(x);
    const pick=await choose('Choose which edit to keep',path+'\n\nThis device: '+display(local)+'\n\nCloud: '+display(remote),['Keep device','Keep cloud']);
    if(pick==='0')return local;
    if(pick==='1')return remote;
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
      const conflicts=[];
      let merged=mergeLife(base,local,remote,(...args)=>{
        if(!manual)throw Error('Conflicting edits. Tap Sync now to review.');
        conflicts.push(args);
        return args[1];
      });
      if(conflicts.length){
        const decisions=[];
        for(const args of conflicts)decisions.push(await resolve(...args));
        merged=mergeLife(base,local,remote,()=>decisions.shift());
      }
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
    try{const config=get('config');if(config&&JSON.parse(config).projectId===web.projectId)await setup(web);}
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
