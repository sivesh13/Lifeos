(() => {
  let span = 7;
  UI.page('analytics', 'Analytics', () => {
    const { el, card } = UI, d = Store.data, today = Store.today();
    const range = end => Array.from({ length: span }, (_, i) => Habits.shift(today, i - span + 1 - end));
    const now = range(0), before = range(span);
    const sum = list => list.reduce((a, b) => a + b, 0);
    const tasks = day => d.tasks.filter(t => t.done && (t.doneAt || t.date) === day).length;
    const ticks = day => d.habits.filter(h => h.log[day]).length;
    const fixed = day => d.habits.filter(h => !h.target && Habits.start(h) <= day && Habits.due(h, day));
    const consistency = days => {
      let done = 0, due = 0;
      for (const day of days) for (const h of fixed(day)) { due++; if (h.log[day]) done++; }
      return due ? Math.round(done / due * 100) : 0;
    };
    const study = day => sum(d.sessions.filter(s => s.date === day).map(s => Number(s.minutes))) / 60;
    const active = day => sum(d.workouts.filter(w => w.date === day).map(w => Number(w.minutes)));
    const panel = (title, value, total, unit) => {
      const values = now.map(value), top = Math.max(1, ...values), cur = total(now), prev = total(before);
      const fmt = n => Math.round(n * 10) / 10;
      return card(title, '', el('div', { class: 'big' }, fmt(cur) + unit), el('p', { class: 'muted' }, 'Previous ' + span + ' days: ' + fmt(prev) + unit),
        cur || values.some(Boolean)
          ? [el('div', { class: 'bars thin' }, values.map((v, i) => el('div', { title: now[i] + ': ' + fmt(v) }, el('i', { style: 'height:' + Math.round(v / top * 80) + 'px' })))),
             el('div', { class: 'row ends' }, el('small', {}, now[0].slice(5)), el('small', {}, today.slice(5)))]
          : el('p', { class: 'muted' }, 'No data in this period.'));
    };
    const weekly = d.habits.filter(h => h.target).map(h => el('li', {}, el('span', {}, h.name),
      el('strong', {}, Habits.count(h, Habits.monday(today)) + ' of ' + h.target + ' this week')));
    return [el('header', {}, el('h1', {}, 'Analytics'),
        el('div', { class: 'row' }, [7, 30].map(n => el('button', { 'aria-pressed':String(span===n), class: span === n ? 'primary' : '', onclick: () => { span = n; UI.render(); document.querySelector('#view header [aria-pressed=true]')?.focus(); } }, 'Last ' + n + ' days')))),
      el('div', { class: 'grid' },
        panel('Items completed', x => tasks(x) + ticks(x), l => sum(l.map(x => tasks(x) + ticks(x))), ''),
        panel('Tasks completed', tasks, l => sum(l.map(tasks)), ''),
        panel('Habit consistency', x => consistency([x]), consistency, '%'),
        panel('Study hours', study, l => sum(l.map(study)), ' h'),
        panel('Active minutes', active, l => sum(l.map(active)), ' min'),
        card('Weekly habits', '', weekly.length ? el('ul', {}, weekly) : el('p', { class: 'muted' }, 'No weekly-target habits.')))];
  });
})();
