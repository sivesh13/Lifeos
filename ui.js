const UI = (() => {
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
  function render() {
    const id = pages[location.hash.slice(1)] ? location.hash.slice(1) : 'home';
    document.documentElement.dataset.theme = Store.data.settings.theme === 'light' ? 'light' : 'dark';
    // On phones only the first four show; the rest sit under More.
    const nav = document.getElementById('nav'), keys = Object.keys(pages);
    nav.classList.remove('open');
    const more = el('button', { class: 'more' + (keys.indexOf(id) > 3 ? ' active' : ''), 'aria-expanded': 'false',
      onclick: () => more.setAttribute('aria-expanded', String(nav.classList.toggle('open'))) }, 'More');
    nav.replaceChildren(...keys.map((key, i) =>
      el('a', { href: '#' + key, class: i > 3 ? 'extra' : '', 'aria-current': key === id && 'page' }, pages[key].label)), more);
    const view = document.getElementById('view');
    const restore = current===id ? preserve(view) : null;
    current=id;
    day=Store.today();
    view.replaceChildren(...pages[id].render());
    if (Store.error) view.querySelectorAll('button,input,select').forEach(n=>{
      if (!n.hasAttribute('data-recovery')) n.disabled=true;
    });
    if (Store.error || Store.warning) view.prepend(el('p', { class: 'card warn', role: 'alert' }, Store.error || Store.warning));
    if (restore) restore();
    if (Store.warning) alert(Store.warning);
  }
  return {
    el, card, render,
    page(id, label, fn) { pages[id] = { label, render: fn }; },
    start() {
      addEventListener('hashchange', render);
      const view = document.getElementById('view');
      view.addEventListener('input', e=>{ if(e.target.form) e.target.form.dirty=true; else e.target.dirty=true; });
      view.addEventListener('submit', e=>{
        submitting=e.target;
        submitting.dirty=true;
        queueMicrotask(()=>{ submitting=null; });
      },true);
      addEventListener('storage', e=>{
        if(e.key!==null && e.key!==Store.key) return;
        if(e.storageArea && e.storageArea!==localStorage) return;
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