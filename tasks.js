(() => {
  let tab = 'Today', filter = '', editing = '';
  const categories = ['General', 'Study', 'Health', 'Fitness', 'Personal'];
  UI.page('tasks', 'Tasks', () => {
    const { el, card } = UI, { tasks } = Store.data, today = Store.today();
    const old = tasks.find(t => t.id === editing);
    const options = list => list.map(v => el('option', {}, v));
    const title = el('input', { type: 'text', placeholder: 'Task', 'aria-label': 'Task', required: true, maxlength: 120, value: old ? old.title : '' });
    const priority = el('select', { 'aria-label': 'Priority' }, options(['High', 'Medium', 'Low']));
    priority.value = old?.priority || 'Medium';
    const category = el('select', { 'aria-label': 'Category' }, options(categories));
    category.value = (old && old.category) || 'General';
    const date = el('input', { type: 'date', 'aria-label': 'Deadline', value: old ? old.date || '' : '' });
    const commit = () => { Store.save(); UI.render(); };
    const form = el('form', { 'data-draft': 'task:'+ (old ? old.id : ''), onsubmit: e => {
      e.preventDefault();
      if (!title.value.trim() || Store.error) return;
      const values = { title: title.value.trim(), priority: priority.value, category: category.value, date: date.value };
      if (old) Object.assign(old, values); else tasks.push({ id: Store.id(), done: false, ...values });
      if (Store.save()) {
        editing = '';
        editor.open=false;
        if(!old){
          tab=!values.date?'Inbox':values.date>today?'Upcoming':'Today';
          if(filter && filter!==values.category)filter='';
        }
      }
      UI.render();
    } }, title, priority, category, date, el('button', { class: 'primary' }, old ? 'Save changes' : 'Add task'),
      old ? el('button', { type: 'button', onclick: () => { editing = ''; editor.open=false; UI.render(); } }, 'Cancel') : []);

    const previous=document.querySelector('#view .task-editor');
    const editor=el('details',{class:'card full task-editor',open:!!old||!tasks.length||!!previous?.open},
      el('summary',{},old?'Edit task':'New task'),form);
    const views = {
      Inbox: t => !t.done && !t.date,
      Today: t => !t.done && t.date && t.date <= today,
      Upcoming: t => !t.done && t.date > today,
      Completed: t => t.done
    };
    const rank = { High: 0, Medium: 1, Low: 2 };
    const filtered = tasks.filter(t => !filter || (t.category || 'General') === filter);
    const list = filtered.filter(views[tab])
      .sort((a, b) => tab === 'Completed' ? (b.doneAt || '').localeCompare(a.doneAt || '')
        : (a.date || '').localeCompare(b.date || '') || rank[a.priority] - rank[b.priority]);
    const items = list.map(t => el('li', { class: 'task-item'+(t.done?' done':''), 'data-priority':t.priority||'Medium' },
      el('input', { type: 'checkbox', 'data-task':t.id, checked: t.done, 'aria-label': 'Done: ' + t.title, onchange: () => {         const index=list.indexOf(t);
        t.done=!t.done;
        t.doneAt=t.done ? today : '';
        commit();
        const boxes=Array.from(document.querySelectorAll('#view [data-task]'));
        const next=boxes.find(b=>b.dataset.task===t.id) || boxes[Math.min(index,boxes.length-1)];
        (next || document.querySelector('#view [aria-pressed=true]'))?.focus(); } }),
      el('div',{class:'task-copy'},
        el('strong',{},t.title),
        el('div',{class:'task-info'},
          el('small',{class:'task-level'},t.priority||'Medium'),
          el('small',{},t.category||'General'),
          el('small',{class:!t.done&&t.date&&t.date<today?'late':''},
            t.date?(!t.done&&t.date<today?'Overdue · ':'Due ')+Habits.date(t.date).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}):'No deadline'))),
      el('div',{class:'task-tools'},
        el('button',{type:'button','aria-label':'Edit '+t.title,onclick:()=>{
          if(old===t){editor.open=true;title.focus();return;}
          if(form.dirty&&!confirm('Discard unsaved task changes?'))return;
          editing=t.id;UI.render();document.querySelector('.task-editor input')?.focus();
        }},'Edit'),
        el('button',{type:'button',class:'task-delete','aria-label':'Delete '+t.title,title:'Delete task',onclick:()=>{
          if(Store.error||!confirm('Delete "'+t.title+'"?'))return;
          tasks.splice(tasks.indexOf(t),1);
          if(Store.save()&&old===t){editing='';editor.open=false;}
          UI.render();
        }},'×'))));
    const pick = el('select', { 'aria-label': 'Filter by category', onchange: e => { filter = e.target.value; UI.render(); document.querySelector('#view [aria-label="Filter by category"]')?.focus(); } },
      el('option', { value: '' }, 'All categories'), options(categories));
    pick.value = filter;
    const tabs = el('div', { class: 'row task-tabs' }, Object.keys(views).map(name => el('button', { 'aria-pressed':String(name===tab), class: name === tab ? 'primary' : '',
      onclick: () => { tab = name; UI.render(); document.querySelector('#view [aria-pressed=true]')?.focus(); } }, name + ' (' + filtered.filter(views[name]).length + ')')), pick);

    return [el('header', {}, el('h1', {}, 'Tasks')),
      el('div', { class: 'grid' },
        editor,
        card(tab, 'full task-board', tabs, items.length ? el('ul', {class:'task-stack'}, items) : el('p', { class: 'muted' }, 'Nothing here.')))];
  });
})();
