const UI = (() => {
  let changed=null;
  const pages = Object.create(null);
  let current, day, submitting;
  const parked=new Map();
  function clearDrafts(){
    parked.clear();
    document.querySelectorAll('form,[data-field]').forEach(n=>n.dirty=false);
  }
  function preserve(view) {
    const drafts = new Map();
    for (const form of view.querySelectorAll('form[data-draft]')) {
      if (!form.dirty || (form === submitting && !Store.warning && !Store.error)) continue;
      drafts.set(form.dataset.draft, Array.from(form.querySelectorAll('input,select'), f =>
        [f.value, f.checked, f === document.activeElement, f.selectionStart, f.selectionEnd]));
    }
    const loose = [...view.querySelectorAll('[data-field]')].filter(n=>n.dirty)
      .map(n=>[n.dataset.field,n.value,n===document.activeElement,n.selectionStart,n.selectionEnd]);
    const offsets = [...view.querySelectorAll('.scroll')].map(n=>n.scrollLeft);
    const x = scrollX, y = scrollY;
    const viewTop = view.scrollTop;
    return () => {
      for (const form of view.querySelectorAll('form[data-draft]')) {
        const values = drafts.get(form.dataset.draft);
        if (!values) continue;
        form.dirty = true;
        form.querySelectorAll('input,select').forEach((f,i)=>{
          if (!values[i]) return;
          const [value,checked,focus,start,end] = values[i];
          if (f.type==='checkbox') f.checked=checked;
          else f.value=value;
          if (f.getAttribute('aria-label')==='Repeat') form.querySelector('fieldset').hidden=value!=='0';
          if (focus) {
            f.focus({preventScroll:true});
            if (start!=null) f.setSelectionRange(start,end);
          }
        });
      }
      for(const n of view.querySelectorAll('[data-field]')){
        const saved=loose.find(v=>v[0]===n.dataset.field);
        if(!saved || n.disabled) continue;
        n.value=saved[1];
        n.dirty=true;
        if(saved[2]){
          n.focus({preventScroll:true});
          if(saved[3]!=null) n.setSelectionRange(saved[3],saved[4]);
        }
      }
      view.querySelectorAll('.scroll').forEach((n,i)=>n.scrollLeft=offsets[i] || 0);
      scrollTo(x,y);
      view.scrollTop=viewTop;
    };
  }
  // el('div', {class:'x'}, child, 'text'). Text is never parsed as HTML.
  function el(tag, attrs = {}, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else if (v !== false) n.setAttribute(k, v === true ? '' : v);
    }
    n.append(...kids.flat());
    return n;
  }
  const card = (title, cls, ...kids) => el('section', { class: 'card ' + cls }, el('h2', {}, title), ...kids);
  function icon(key) {
    const paths = {
      brand:'M2 7l10-5 10 5-10 5z M2 12l10 5 10-5 M2 17l10 5 10-5',
      home:'M3 10l9-8 9 8v11h-6v-7H9v7H3z',
      calendar:'M3 6h18v15H3z M7 3v6M17 3v6M3 11h18 M9 16l2 2 4-4',
      tasks:'M3 3h18v18H3z M7 12l3 3 7-7',
      study:'M2 9l10-5 10 5-10 5z M6 12v5q6 5 12 0v-5 M22 9v7',
      health:'M12 21C-8 8 6 -1 12 7C18 -1 32 8 12 21Z',
      goals:'M21 12a9 9 0 1 1-9-9 M17 12a5 5 0 1 1-5-5 M12 12l9-9m-4 0v4h4',
      balance:'M12 2v19M7 21h10M3 6h18M5 6l-4 10h8zM19 6l-4 10h8z',
      analytics:'M3 21v-7h4v7z M10 21V9h4v12z M17 21V3h4v18z',
      settings:'M12 9a3 3 0 1 1 0 6 3 3 0 1 1 0-6 M9 5l1-3h4l1 3 3 1 3 1 1 4-3 2 1 4-3 3-4-1-3 3-4-2v-4l-4-2v-4l3-2V5z',
      more:'M4 12h.1M12 12h.1M20 12h.1',
      flame:'M11 2C13 8 5 9 5 15A7 7 0 1 0 19 15Q19 10 15 7L15 12Q14 5 11 2Z',
      sprout:'M12 22V12C12 5 6 5 2 5Q2 14 12 14M12 12Q12 3 22 3Q22 12 12 12',
      play:'M6 3l14 9-14 9z'
    };
    const ns='http://www.w3.org/2000/svg';
    const svg=document.createElementNS(ns,'svg'), path=document.createElementNS(ns,'path');
    svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('aria-hidden','true');
    svg.setAttribute('class','life-icon');
    path.setAttribute('d',paths[key==='habits'?'sprout':key]);
    path.setAttribute('stroke-width', key==='more'?4:1.7);
    path.setAttribute('fill',key==='play'?'currentColor':'none');
    svg.append(path);
    return svg;
  }
  function installTips(){
    const tip=el('div',{class:'icon-tip','aria-hidden':true,hidden:true});
    document.body.append(tip);
    const hide=()=>{tip.hidden=true;};
    const show=e=>{
      hide();
      if(!document.body.classList.contains('glass') || (e.pointerType==='touch' && e.type==='pointerover')) return;
      const link=e.target.closest('nav a,nav button,.summary,.focus-actions .primary');
      if(!link || !link.querySelector('svg')) return;
      tip.textContent=link.textContent.trim();
      tip.hidden=false;
      const r=link.getBoundingClientRect();
      const side=link.closest('nav') && innerWidth>640;
      const left=side?r.right+14:r.left+(r.width-tip.offsetWidth)/2;
      const top=side?r.top+(r.height-tip.offsetHeight)/2:r.top-tip.offsetHeight-8;
      tip.style.left=Math.max(4,Math.min(left,innerWidth-tip.offsetWidth-4))+'px';
      tip.style.top=Math.max(4,Math.min(top,innerHeight-tip.offsetHeight-4))+'px';
    };
    document.addEventListener('pointerover',show);
    document.addEventListener('pointerdown',e=>{
      if(e.pointerType==='touch') show(e);
    });
    for(const event of ['pointerup','pointercancel']) document.addEventListener(event,hide);
    document.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible'))show(e);});
    for(const event of ['pointerout','focusout','click','scroll'])document.addEventListener(event,hide,true);
    document.addEventListener('keydown',e=>{if(e.key==='Escape')hide();});
    addEventListener('hashchange',hide);
  }
  // A compact dusk illustration keeps the tools below it within reach.
  function pageHeading(header,id) {
    const title=header.querySelector('h1');
    title.prepend(icon(id));
    const ns='http://www.w3.org/2000/svg';
    const art=document.createElementNS(ns,'svg');
    art.setAttribute('aria-hidden','true');
    art.setAttribute('viewBox','0 0 380 110');
    art.setAttribute('class','ridge');
    const layer=(d,color,opacity)=>{
      const path=document.createElementNS(ns,'path');
      path.setAttribute('d',d);
      path.setAttribute('fill',color);
      path.setAttribute('opacity',opacity);
      art.append(path);
    };
    layer('M0 110L103 67 136 78 222 47 266 63 334 29 380 46V110Z','currentColor',.29);
    layer('M0 110L120 82 170 91 280 55 325 68 380 44V110Z','#685881',.72);
    layer('M60 110L167 98 248 77 298 81 380 59V110Z','#302c50',.77);
    layer('M235 110L380 80V110Z','#1f1d36',.83);
    layer('M279 14A16 16 0 1 0 299 35A18 18 0 0 1 279 14Z M178 30l2 6 5 1-5 1-2 6-1-6-5-1 5-1Z M326 9l1 4 4 1-4 1-1 4-1-4-4-1 4-1Z M221 20h2v2h-2Z M144 53h2v2h-2Z','#fff1d6',.96);
    header.prepend(art);
  }
  function render() {
    const id = pages[location.hash.slice(1)] ? location.hash.slice(1) : 'home';
    document.body.classList.add('glass');
    document.body.dataset.screen=id;
    document.documentElement.dataset.theme = Store.data.settings.theme === 'light' ? 'light' : 'dark';
    // On phones only the first four show; the rest sit under More.
    const nav = document.getElementById('nav'), keys = Object.keys(pages);
    nav.classList.remove('open');
    const links=keys.map((key,i)=>el('a',{id:'nav-'+key,href:'#'+key,
      class:i>3?'extra':'','aria-current':key===id && 'page'},pages[key].label));
    const extras=links.slice(4);
    function menu(open, focus=true){
      nav.classList.toggle('open',open);
      more.setAttribute('aria-expanded',String(open));
      if(focus) (open?extras[0]:more).focus({preventScroll:true});
    }
    const more = el('button', { class: 'more' + (keys.indexOf(id) > 3 ? ' active' : ''), 'aria-expanded': 'false',
      'aria-controls':extras.map(a=>a.id).join(' '),
      onclick:()=>menu(!nav.classList.contains('open')) }, 'More');
    nav.replaceChildren(...links.slice(0,4),more,...extras);
    nav.onkeydown=e=>{
      if(e.key==='Escape' && nav.classList.contains('open')){
        e.preventDefault();
        menu(false);
      }
    };
    nav.onclick=e=>{
      if(e.target.closest('a') && nav.classList.contains('open')) menu(false);
    };
    const view = document.getElementById('view');
    nav.querySelectorAll('a').forEach((a,i)=>a.prepend(icon(keys[i])));
    more.prepend(icon('more'));
    nav.prepend(el('div',{class:'wordmark'},icon('habits')));
    if(current && current!==id) parked.set(current,preserve(view));
    const restore = current===id ? preserve(view) : parked.get(id);
    parked.delete(id);
    current=id;
    day=Store.today();
    view.replaceChildren(...pages[id].render());
    if(id!=='home') pageHeading(view.querySelector('header'),id);
    if(!restore) { window.scrollTo(0,0); view.scrollTop=0; }
    if (Store.error) view.querySelectorAll('button,input,select').forEach(n=>{
      if (!n.hasAttribute('data-recovery')) n.disabled=true;
    });
    if (Store.error || Store.warning) view.prepend(el('p', { class: 'card warn', role: 'alert' }, Store.error || Store.warning));
    if (restore) restore();
    if (!restore && location.hash && view.querySelector('h1')) {
      const heading=view.querySelector('h1');
      heading.tabIndex=-1;
      heading.focus({preventScroll:true});
    }
    if (changed) {
      const target=[...view.querySelectorAll('[data-tick]')].find(n=>n.dataset.tick===changed);
      target?.focus({preventScroll:true});
    }
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches && view.animate) {
      if (!restore) {
        view.animate([{opacity:.65,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:200});
        view.querySelectorAll('progress').forEach(p=>p.animate(
          [{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:280,easing:'ease-out'}));
      }
      if (changed) {
        const box=[...view.querySelectorAll('[data-tick]')].find(n=>n.dataset.tick===changed);
        box?.animate([{transform:'scale(.78)'},{transform:'scale(1.12)'},{transform:'scale(1)'}],{duration:200});
      }
    }
    changed=null;
    if (Store.warning) alert(Store.warning);
  }
  return {
    el, card, render, icon, clearDrafts,
    shortDate(key) {
      return Habits.date(key).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
    },
    page(id, label, fn) { pages[id] = { label, render: fn }; },
    start() {
      installTips();
      function closeOutside(e){
        const open=document.querySelector('#nav.open');
        if(open && !open.contains(e.target)){
          open.classList.remove('open');
          open.querySelector('.more').setAttribute('aria-expanded','false');
        }
      }
      document.addEventListener('focusin',closeOutside);
      document.addEventListener('pointerdown',closeOutside);
      addEventListener('hashchange', render);
      const view = document.getElementById('view');
      view.addEventListener('change',e=>{
        changed=e.target.dataset.tick;
        queueMicrotask(()=>{changed=null;});
      },true);
      view.addEventListener('input', e=>{ if(e.target.form) e.target.form.dirty=true; else e.target.dirty=true; });
      view.addEventListener('submit', e=>{
        submitting=e.target;
        submitting.dirty=true;
        queueMicrotask(()=>{ submitting=null; });
      },true);
      addEventListener('storage', e=>{
        if(e.key!==null && e.key!==Store.key) return;
        if(e.storageArea && e.storageArea!==localStorage) return;
        if(e.key===Store.key && e.newValue===Store.original && e.newValue!==null) return;
        if(e.key===null || e.newValue===null) clearDrafts();
        Store.read();
        render();
      });
      function refreshDay(){ if(day!==Store.today()) render(); }
      document.addEventListener('visibilitychange', refreshDay);
      addEventListener('focus', refreshDay);
      setInterval(refreshDay, 15000);
      for(const event of ['click','submit','change']) view.addEventListener(event,e=>{
        if(day===Store.today()) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        render();
        alert('A new day has started. Please repeat that action.');
      },true);
      render();
    }
  };
})();


