window.LifeInstall=(()=>{
  let promptEvent,reg,section,applying=false,notice;
  const standalone=matchMedia('(display-mode: standalone)');
  const apple=/iP(ad|hone|od)/.test(navigator.userAgent)||
    (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  const refresh=()=>{if(section?.isConnected){const old=section;old.replaceWith(panel());}};
  function panel(){
    const installed=standalone.matches||navigator.standalone;
    const tips=installed?'Running as a standalone app.':apple?
      'In Safari, tap Share, then Add to Home Screen. Turn on Open as Web App if shown.':
      'Use the browser menu to install Life OS. On Android, choose Add to home screen, then Install.';
    const {card,el}=UI;
    section=card('Life OS app','full',el('p',{},tips),
      el('p',{class:'muted'},reg?.active?'Offline launch ready. Sign-in and sync need internet.':'Open online to prepare offline launch.'),
      !installed&&promptEvent?el('button',{class:'primary',onclick:async()=>{
        const event=promptEvent;
        if(!event)return;
        promptEvent=null;
        try{await event.prompt();await event.userChoice;}catch{}finally{refresh();}
      }},'Install Life OS'):[]);
    return section;
  }
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvent=e;refresh();});
  addEventListener('appinstalled',()=>{promptEvent=null;refresh();});
  function offer(){
    if(!reg.waiting||!navigator.serviceWorker.controller||notice?.isConnected)return;
    const {el}=UI;
    notice=el('aside',{class:'card',role:'status',style:'position:relative;z-index:3;margin:12px auto;padding:14px;max-width:540px'},
      el('p',{},'Life OS update ready. Save any unfinished entries before reloading.'),
      el('button',{class:'primary',onclick:()=>{
        if(!reg.waiting){location.reload();return;}
        applying=true;reg.waiting.postMessage('apply-update');
      }},'Update and reload'),
      el('button',{onclick:()=>notice.remove()},'Later'));
    document.body.insertBefore(notice,document.getElementById('view'));
  }
  if('serviceWorker' in navigator&&isSecureContext){
    const sw=navigator.serviceWorker;
    sw.addEventListener('controllerchange',()=>{
      if(applying)location.reload();
      else {notice?.remove();refresh();}
    });
    sw.register('./sw.js',{updateViaCache:'none'}).then(r=>{
      reg=r;
      function watch(){
        const worker=r.installing;
        worker?.addEventListener('statechange',()=>{if(worker.state==='installed')offer();});
      }
      watch();offer();refresh();
      r.addEventListener('updatefound',watch);
      sw.ready.then(refresh);
      let last=Date.now();
      function check(){
        if(!document.hidden&&navigator.onLine&&Date.now()-last>3600000){
          last=Date.now();r.update().catch(()=>{});
        }
      }
      document.addEventListener('visibilitychange',check);
      addEventListener('online',check);
      setInterval(check,3600000);
    }).catch(()=>console.warn('Offline launch unavailable.'));
  }
  return {panel};
})();
