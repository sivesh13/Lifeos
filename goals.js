UI.page('goals', 'Goals', () => {
  const { el, card } = UI, { goals } = Store.data;
  const commit = () => { if (!Store.error) Store.save(); UI.render(); };
  const input = label => el('input', { type: 'text', 'aria-label': label, placeholder: label, required: true, maxlength: 100 });
  const select = (label, list) => el('select', { 'aria-label': label }, list.map(v => el('option', {}, v)));
  const title = input('Goal'), term = select('Term', ['Short-term', 'Long-term']), category = select('Category', Habits.categories);
  const form = el('form', { 'data-draft': 'goal', onsubmit: e => {
    e.preventDefault();
    if (!title.value.trim()) return;
    goals.push({ id: Store.id(), title: title.value.trim(), term: term.value, category: category.value, milestones: [] });
    commit();
  } }, title, term, category, el('button', { class: 'primary' }, 'Add goal'));

  const cards = goals.map(g => {
    const done = g.milestones.filter(m => m.done).length, total = g.milestones.length;
    const step = input('New milestone');
    const percent=total?Math.round(done*100/total):0;
    return card(g.title, 'goal-tile'+(total&&done===total?' reached':''),
      el('div',{class:'goal-labels'},[g.term,g.category].filter(Boolean).map(v=>el('small',{},v))),
      el('div',{class:'goal-meter'},el('span',{},total?done+' of '+total+' milestones':'Add a milestone to track progress'),
        total?el('strong',{},percent+'%'):[]),
      el('progress', { 'aria-label':'Milestones completed for '+g.title, max: total || 1, value: done }),
      el('ul', {}, g.milestones.map((m,i) => el('li', { class: m.done ? 'done' : '' },
        el('input', { type: 'checkbox', 'data-tick':'milestone:'+g.id+':'+i, checked: m.done, 'aria-label': m.name, onchange: () => { m.done = !m.done; commit(); } }), el('span', {}, m.name),
        el('button', { 'aria-label': 'Delete milestone', onclick: () => { if (!confirm('Delete this milestone?')) return; g.milestones.splice(g.milestones.indexOf(m), 1); commit(); } }, '✕')))),
      el('form', { 'data-draft': 'step:'+g.id, onsubmit: e => { e.preventDefault(); if (step.value.trim()) { g.milestones.push({ name: step.value.trim(), done: false }); commit(); } } }, step, el('button', {}, 'Add')),
      el('div', { class: 'row goal-controls' },
        el('button', { onclick: () => { const t = (prompt('Rename goal', g.title) || '').trim(); if (t) { g.title = t.slice(0, 100); commit(); } } }, 'Rename'),
        el('button', { onclick: () => { if (confirm('Delete this goal?')) { goals.splice(goals.indexOf(g), 1); commit(); } } }, 'Delete')));
  });
  return [el('header', {}, el('h1', {}, 'Goals')),
    el('div', { class: 'grid' }, card('New goal', 'full goal-entry', form), cards.length ? cards : el('p', { class: 'muted full' }, 'No goals yet.'))];
});

