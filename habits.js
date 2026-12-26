(() => {
  let week = 0, month = 0, selected = '', editing = '';
  UI.page('habits', 'Habits', () => {
    const { el, card } = UI, { habits } = Store.data, today = Store.today();
    const old = habits.find(h => h.id === editing);
    const name = el('input', { type: 'text', placeholder: 'Habit name', 'aria-label': 'Habit name', required: true, maxlength: 60, value: old ? old.name : '' });
    const cat = el('select', { 'aria-label': 'Category' }, Habits.categories.map(c => el('option', {}, c)));
    if (old) cat.value = old.category;
    const boxes = [1, 2, 3, 4, 5, 6, 0].map(n => el('input', { type: 'checkbox', value: n, checked: !old || !old.days || old.days.includes(n) }));
    const weekdays = el('fieldset', {}, el('legend', {}, 'Repeat on'),
      boxes.map(b => el('label', {}, b, ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][b.value])));
    const repeat = el('select', { 'aria-label': 'Repeat', onchange: () => { weekdays.hidden = repeat.value !== '0'; } },
      el('option', { value: 0 }, 'On chosen days'), [1, 2, 3, 4, 5, 6].map(n => el('option', { value: n }, 'Any ' + n + (n > 1 ? ' days' : ' day') + ' a week')));
    repeat.value = (old && old.target) || 0;
    weekdays.hidden = repeat.value !== '0';
    const form = el('form', { 'data-draft': 'habit:'+ (old ? old.id : ''), onsubmit: e => {
      e.preventDefault();
      const value = name.value.trim();
      if (!value || Store.error) return;
      if (habits.some(h => h !== old && h.name.toLowerCase() === value.toLowerCase())) return alert('You already have a habit with that name.');
      const chosen = boxes.filter(b => b.checked).map(b => Number(b.value));
      const target = Number(repeat.value);
      if (!target && !chosen.length) return alert('Choose at least one day.');
      if (old) Object.assign(old, { name: value, category: cat.value, days: target ? undefined : chosen, target });
      else habits.push({ id: Store.id(), name: value, category: cat.value, days: target ? undefined : chosen, target, created: today, log: {} });
      if (Store.save()) editing = ''; UI.render();
    } }, name, cat, repeat, weekdays, el('button', { class: 'primary' }, old ? 'Save changes' : 'Add habit'),
      old ? el('button', { type: 'button', onclick: () => { editing = ''; UI.render(); } }, 'Cancel') : []);

    // Week runs Monday to Sunday
    const monday = Habits.shift(today, -((Habits.date(today).getDay() + 6) % 7) + week * 7);
    const days = [0, 1, 2, 3, 4, 5, 6].map(i => Habits.shift(monday, i));
    const short = (k, o) => Habits.date(k).toLocaleDateString('en-IN', o);
    const pager = (label, back, forward, atEnd) => el('div', { class: 'row pager' },
      el('button', { 'aria-label': 'Previous', onclick: back }, '‹'), el('strong', {}, label),
      el('button', { 'aria-label': 'Next', disabled: atEnd, onclick: forward }, '›'));

    const sorted = [...habits].sort((a, b) => Habits.categories.indexOf(a.category) - Habits.categories.indexOf(b.category));
    const stats=new Map(sorted.map(h=>[h,Habits.stats(h,today)]));
    const rows = sorted.map(h => el('tr', {},
      el('th', {}, h.name, el('small', { class: 'muted' }, [h.category, h.target ? Habits.count(h, days[0]) + '/' + h.target : ''].filter(Boolean).join(', '))),
      days.map(d => el('td', {}, el('button', { class: 'tick' + (h.log[d] ? ' on' : ''), disabled: d > today || !Habits.due(h, d), 'aria-pressed': String(!!h.log[d]),
        'aria-label': h.name + ' ' + d, onclick: () => Habits.toggle(h, d) }, !Habits.due(h, d) ? '–' : h.log[d] ? '✓' : ''))),
      el('td', {}, stats.get(h).current + (h.target ? ' wk' : '')), el('td', {}, stats.get(h).longest + (h.target ? ' wk' : '')), el('td', {}, stats.get(h).percent + '%'),
      el('td', { class: 'acts' },
        el('button', { onclick: () => { editing = h.id; UI.render(); scrollTo(0, 0); } }, 'Edit'),
        el('button', { onclick: () => { if (confirm('Delete "' + h.name + '" and its history?')) { habits.splice(habits.indexOf(h), 1); if (Store.save()) editing = ''; UI.render(); } } }, 'Delete'))));
    const table = el('div', { class: 'scroll' }, el('table', {},
      el('thead', {}, el('tr', {}, el('th', {}, 'Habit'), days.map(d => el('th', {}, short(d, { weekday: 'narrow' }), el('small', {}, Number(d.slice(8))))),
        ['Streak', 'Best', 'Done', ''].map(t => el('th', {}, t)))),
      el('tbody', {}, rows)));

    const now = Habits.date(today), first = new Date(now.getFullYear(), now.getMonth() + month, 1, 12);
    const length = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    if (selected && !habits.some(h=>h.id===selected)) selected='';
    const shown = habits.filter(h => !selected || h.id === selected);
    const pick = el('select', { 'aria-label': 'Calendar habit', onchange: e => { selected = e.target.value; UI.render(); } },
      el('option', { value: '' }, 'All habits'), habits.map(h => el('option', { value: h.id }, h.name)));
    pick.value = shown.length === 1 && selected ? selected : '';
    const cells = Array.from({ length: (first.getDay() + 6) % 7 }, () => el('span'));
    for (let i = 1; i <= length; i++) {
      const key = Store.today(new Date(first.getFullYear(), first.getMonth(), i, 12));
      const due = shown.filter(h => key >= Habits.start(h) && key <= today && (h.target ? h.log[key] : Habits.due(h,key)));
      const n = due.filter(h => h.log[key]).length, ratio = due.length ? n / due.length : 0;
      cells.push(el('span', { class: 'day' + (ratio === 1 ? ' all' : ratio ? ' some' : '') + (key === today ? ' now' : ''), title: n + ' of ' + due.length + ' done' }, i));
    }

    return [
      el('header', {}, el('h1', {}, 'Habits')),
      el('div', { class: 'grid' },
        card(old ? 'Edit habit' : 'New habit', 'full', form),
        card('Week', 'full', pager(short(days[0], { day: 'numeric', month: 'short' }) + ' to ' + short(days[6], { day: 'numeric', month: 'short' }),
          () => { week--; UI.render(); }, () => { week++; UI.render(); }, week >= 0),
          habits.length ? table : el('p', { class: 'muted' }, 'No habits yet. Add your first one above.')),
        card('Month', 'wide', pager(first.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }),
          () => { month--; UI.render(); }, () => { month++; UI.render(); }, month >= 0), pick,
          el('div', { class: 'cal' }, ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(d => el('b', {}, d)), cells),
          el('p', { class: 'muted' }, 'Solid: all done. Faded: some done.')))
    ];
  });
})();

