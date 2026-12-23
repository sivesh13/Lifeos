const UI = (() => {
  const pages = {};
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
    view.replaceChildren(...pages[id].render());
    if (Store.error) view.prepend(el('p', { class: 'card warn', role: 'alert' }, Store.error));
  }
  return {
    el, card, render,
    page(id, label, fn) { pages[id] = { label, render: fn }; },
    start() {
      addEventListener('hashchange', render);
      addEventListener('storage', () => location.reload());
      render();
    }
  };
})();
