(() => {
  let tab = 'Today', filter = '', editing = '';
  const categories = ['General', 'Study', 'Health', 'Fitness', 'Personal'];
  UI.page('tasks', 'Tasks', () => {
    const { el, card } = UI, { tasks } = Store.data, today = Store.today();
    const old = tasks.find(t => t.id === editing);
    const options = list => list.map(v => el('option', {}, v));
    const title = el('input', { type: 'text', placeholder: 'Task', 'aria-label': 'Task', required: true, maxlength: 120, value: old ? old.title : '' });
    const priority = el('select', { 'aria-label': 'Priority' }, options(['High', 'Medium', 'Low']));
    priority.value = old ? old.priority : 'Medium';
    const category = el('select', { 'aria-label': 'Category' }, options(categories));
    category.value = (old && old.category) || 'General';
    const date = el('input', { type: 'date', 'aria-label': 'Deadline', value: old ? old.date || '' : '' });
    const commit = () => { Store.save(); UI.render(); };
    const form = el('form', { 'data-draft': 'task:'+ (old ? old.id : ''), onsubmit: e => {
      e.preventDefault();
      if (!title.value.trim() || Store.error) return;
      const values = { title: title.value.trim(), priority: priority.value, category: category.value, date: date.value };
      if (old) Object.assign(old, values); else tasks.push({ id: Store.id(), done: false, ...values });
      if (Store.save()) editing = ''; UI.render();
    } }, title, priority, category, date, el('button', { class: 'primary' }, old ? 'Save changes' : 'Add task'),
      old ? el('button', { type: 'button', onclick: () => { editing = ''; UI.render(); } }, 'Cancel') : []);

    const views = {
      Inbox: t => !t.done && !t.date,
      Today: t => !t.done && t.date && t.date <= today,
      Upcoming: t => !t.done && t.date > today,
      Completed: t => t.done
    };
    const rank = { High: 0, Medium: 1, Low: 2 };
    const list = tasks.filter(t => views[tab](t) && (!filter || (t.category || 'General') === filter))
      .sort((a, b) => tab === 'Completed' ? (b.doneAt || '').localeCompare(a.doneAt || '')
        : (a.date || '').localeCompare(b.date || '') || rank[a.priority] - rank[b.priority]);
    const items = list.map(t => el('li', { class: t.done ? 'done' : '' },
      el('input', { type: 'checkbox', 'data-task':t.id, checked: t.done, 'aria-label': 'Done: ' + t.title, onchange: () => {         const index=list.indexOf(t);
        t.done=!t.done;
        t.doneAt=t.done ? today : '';
        commit();
        const boxes=Array.from(document.querySelectorAll('#view [data-task]'));
        const next=boxes.find(b=>b.dataset.task===t.id) || boxes[Math.min(index,boxes.length-1)];
        (next || document.querySelector('#view [aria-pressed=true]'))?.focus(); } }),
      el('span', {}, t.title, el('small', { class: 'muted meta' }, [t.priority, t.category || 'General',
        t.date ? (!t.done && t.date < today ? 'Overdue: ' : 'Due ') + t.date : 'No deadline'].join(', '))),
      el('button', { onclick: () => { editing = t.id; UI.render(); scrollTo(0, 0); } }, 'Edit'),
      el('button', { 'aria-label': 'Delete ' + t.title, onclick: () => { if (confirm('Delete "' + t.title + '"?')) { tasks.splice(tasks.indexOf(t), 1); editing = ''; commit(); } } }, '✕')));

    const pick = el('select', { 'aria-label': 'Filter by category', onchange: e => { filter = e.target.value; UI.render(); document.querySelector('#view [aria-label="Filter by category"]')?.focus(); } },
      el('option', { value: '' }, 'All categories'), options(categories));
    pick.value = filter;
    const tabs = el('div', { class: 'row' }, Object.keys(views).map(name => el('button', { 'aria-pressed':String(name===tab), class: name === tab ? 'primary' : '',
      onclick: () => { tab = name; UI.render(); document.querySelector('#view [aria-pressed=true]')?.focus(); } }, name + ' (' + tasks.filter(views[name]).length + ')')), pick);

    return [el('header', {}, el('h1', {}, 'Tasks')),
      el('div', { class: 'grid' },
        card(old ? 'Edit task' : 'New task', 'full', form),
        card(tab, 'full', tabs, items.length ? el('ul', {}, items) : el('p', { class: 'muted' }, 'Nothing here.')))];
  });
})();
