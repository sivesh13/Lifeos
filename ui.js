const UI = (() => {
  let changed=null;
  const pages = Object.create(null);
  let current, day, submitting;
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
      habits:'M3 6h18v15H3z M7 3v6M17 3v6M3 11h18 M9 16l2 2 4-4',
      tasks:'M3 3h18v18H3z M7 12l3 3 7-7',
      study:'M2 9l10-5 10 5-10 5z M6 12v5q6 5 12 0v-5 M22 9v7',
      health:'M12 21C-8 8 6 -1 12 7C18 -1 32 8 12 21Z',
      goals:'M21 12a9 9 0 1 1-9-9 M17 12a5 5 0 1 1-5-5 M12 12l9-9m-4 0v4h4',
      balance:'M12 2v19M7 21h10M3 6h18M5 6l-4 10h8zM19 6l-4 10h8z',
      analytics:'M3 21v-7h4v7z M10 21V9h4v12z M17 21V3h4v18z',
      settings:'M12 9a3 3 0 1 1 0 6 3 3 0 1 1 0-6 M9 5l1-3h4l1 3 3 1 3 1 1 4-3 2 1 4-3 3-4-1-3 3-4-2v-4l-4-2v-4l3-2V5z',
      more:'M4 12h.1M12 12h.1M20 12h.1',
      play:'M6 3l14 9-14 9z'
    };
    const ns='http://www.w3.org/2000/svg';
    const svg=document.createElementNS(ns,'svg'), path=document.createElementNS(ns,'path');
    svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('aria-hidden','true');
    svg.setAttribute('class','life-icon');
    path.setAttribute('d',paths[key]);
    path.setAttribute('stroke-width', key==='more'?4:1.7);
    path.setAttribute('fill',key==='play'?'currentColor':'none');
    svg.append(path);
    return svg;
  }
  function render() {
    const id = pages[location.hash.slice(1)] ? location.hash.slice(1) : 'home';
    document.body.classList.toggle('glass',id==='home');
    document.documentElement.dataset.theme = Store.data.settings.theme === 'light' ? 'light' : 'dark';
    // On phones only the first four show; the rest sit under More.
    const nav = document.getElementById('nav'), keys = Object.keys(pages);
    nav.classList.remove('open');
    const more = el('button', { class: 'more' + (keys.indexOf(id) > 3 ? ' active' : ''), 'aria-expanded': 'false',
      onclick: () => more.setAttribute('aria-expanded', String(nav.classList.toggle('open'))) }, 'More');
    nav.replaceChildren(...keys.map((key, i) =>
      el('a', { href: '#' + key, class: i > 3 ? 'extra' : '', 'aria-current': key === id && 'page' }, pages[key].label)), more);
    const view = document.getElementById('view');
    if (id==='home') {
      nav.querySelectorAll('a').forEach((a,i)=>a.prepend(icon(keys[i])));
      more.prepend(icon('more'));
      nav.prepend(el('div',{class:'wordmark'},icon('brand'),'Life OS'));
    }
    const restore = current===id ? preserve(view) : null;
    current=id;
    day=Store.today();
    view.replaceChildren(...pages[id].render());
    if (Store.error) view.querySelectorAll('button,input,select').forEach(n=>{
      if (!n.hasAttribute('data-recovery')) n.disabled=true;
    });
    if (Store.error || Store.warning) view.prepend(el('p', { class: 'card warn', role: 'alert' }, Store.error || Store.warning));
    if (restore) restore();
    if (changed) {
      const target=[...view.querySelectorAll('[data-tick]')].find(n=>n.dataset.tick===changed);
      target?.focus({preventScroll:true});
    }
    if (id==='home' && !matchMedia('(prefers-reduced-motion: reduce)').matches && view.animate) {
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
    el, card, render, icon,
    page(id, label, fn) { pages[id] = { label, render: fn }; },
    start() {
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
