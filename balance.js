const Balance = {
  colors: ['#c7436f', '#8f88b8', '#d9722e', '#4f9a76', '#d0a84c', '#6b93b8'],
  latest() { const k = Object.keys(Store.data.balance).sort().pop(); return k ? [k, Store.data.balance[k]] : null; },
  wheel(ratings) {
    const svg = (tag, attrs, text) => {
      const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
      for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
      if (text) n.textContent = text;
      return n;
    };
    const root = svg('svg', { viewBox: '0 0 340 260', class: 'wheel', role: 'img', 'aria-label': Habits.categories.map(c => c + ' ' + (ratings[c] || 'not rated')).join(', ') });
    const point = (angle, r) => (170 + r * Math.cos(angle)) + ' ' + (130 + r * Math.sin(angle));
    root.append(svg('circle', { cx: 170, cy: 130, r: 90, fill: 'none', stroke: 'currentColor', opacity: .2 }));
    Habits.categories.forEach((c, i) => {
      const a = (i / 6) * 2 * Math.PI - Math.PI / 2, b = a + Math.PI / 3, r = 9 * (ratings[c] || 0), mid = a + Math.PI / 6;
      if (r) root.append(svg('path', { d: 'M170 130L' + point(a, r) + 'A' + r + ' ' + r + ' 0 0 1 ' + point(b, r) + 'Z', fill: this.colors[i] }));
      const [x,y] = point(mid,110).split(' ');
      root.append(svg('text',{x,y,fill:'currentColor','font-size':17,'font-weight':650,
        'text-anchor':'middle','dominant-baseline':'middle'},String(ratings[c] || '–')));
    });
    const {el}=UI;
    const key=el('ul',{class:'wheel-key'},Habits.categories.map((c,i)=>
      el('li',{style:'--sector:'+this.colors[i]},el('span',{},c),el('strong',{},ratings[c] || '–'))));
    return el('div',{class:'wheel-layout'},root,key);
  }
};
UI.page('balance', 'Balance', () => {
  const { el, card } = UI, today = Store.today(), latest = Balance.latest();
  const picks = Habits.categories.map(c => {
    const s = el('select', { 'data-field':'balance-'+today+c,'aria-label': c }, el('option', { value: 0 }, 'Not rated'), Array.from({ length: 10 }, (_, i) => el('option', {}, i + 1)));
    s.value = (latest && latest[1][c]) || 0;
    return s;
  });
  const save = el('button', { class: 'primary', onclick: () => {
    if (Store.error) return;
    const r = Object.fromEntries(Habits.categories.map((c, i) => [c, Number(picks[i].value)]));
    if (!Object.values(r).some(Boolean)) return alert('Rate at least one area.');
    Store.data.balance[today] = r; if (Store.save()) picks.forEach(n=>n.dirty=false); UI.render();
  } }, 'Save today’s ratings');
  const history = Object.keys(Store.data.balance).sort().reverse().slice(0, 8).map(k => {
    const v = Object.values(Store.data.balance[k]).filter(Boolean);
    const mean=v.reduce((a,b)=>a+b,0)/v.length;
    return el('li',{},el('time',{datetime:k},Habits.date(k).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})),
      el('progress',{max:10,value:mean,'aria-label':'Average rating on '+k}),el('strong',{},mean.toFixed(1)+' / 10'));
  });
  return [el('header', {}, el('h1', {}, 'Life balance')),
    el('div', { class: 'grid' },
      card('Rate each area from 1 to 10', 'rating-fields', Habits.categories.map((c, i) => el('label', { class: 'rate' }, el('span',{style:'--sector:'+Balance.colors[i]},c), picks[i])), save),
      card(latest ? 'Ratings from ' + UI.shortDate(latest[0]) : 'Your wheel', 'wide rating-wheel', latest ? Balance.wheel(latest[1]) : el('p', { class: 'muted' }, 'Save ratings to see the wheel.')),
      card('Average over time', 'full rating-history', history.length ? el('ul', {}, history) : el('p', { class: 'muted' }, 'No history yet.')))];
});