function byDeadline(a,b) {
  return (a.date || '').localeCompare(b.date || '') || byPriority(a,b);
}

function canUndoTask(task) {
  return !task.seriesId || Store.data.tasks.some(t =>
    t.id === task.seriesId && t.frequency && !t.done && t.lastOccurrence === task.id);
}

function taskLabel(task) {
  return task.seriesId ? task.title+' · '+Habits.date(task.date).toLocaleDateString('en-IN',{day:'numeric',month:'short'}) : task.title;
}

// Keep one active row per series. History contains completions only, never missed dates.
function toggleTask(task, today) {
  const tasks = Store.data.tasks;
  if (task.seriesId && task.done) {
    const active = tasks.find(t => t.id === task.seriesId);
    if (!canUndoTask(task)) {
      alert('Only the latest completion of an active series can be undone.');
      return;
    }
    active.date = task.date;
    // Never infer history across a schedule edit, deletion or unlinked legacy record.
    const previous = tasks.find(t => t.id === task.previousOccurrence &&
      t.seriesId === active.id && t.done && t.date < task.date);
    if (previous) active.lastOccurrence = previous.id;
    else delete active.lastOccurrence;
    tasks.splice(tasks.indexOf(task),1);
    return;
  }
  if (!task.frequency || task.done) {
    task.done = !task.done;
    task.doneAt = task.done ? today : '';
    return;
  }
  const {id,title,priority,category,date,frequency} = task;
  const occurrence = Store.id();
  tasks.push({id:occurrence,seriesId:id,previousOccurrence:task.lastOccurrence,title,priority,category,date,done:true,doneAt:today});
  task.lastOccurrence = occurrence;
  if (frequency === 'Monthly') {
    const base = Habits.date(date > today ? date : today);
    const day = task.monthDay || Habits.date(date).getDate();
    task.monthDay = day;
    const candidate = offset => {
      const last = new Date(base.getFullYear(),base.getMonth()+offset+1,0,12);
      last.setDate(Math.min(day,last.getDate()));
      return Store.today(last);
    };
    const current = candidate(0);
    task.date = current > today && current > date ? current : candidate(1);
  } else {
    const interval = frequency === 'Daily' ? 1 : 7;
    const elapsed = Math.max(0,Habits.distance(date,today));
    task.date = Habits.shift(date,(Math.floor(elapsed/interval)+1)*interval);
  }
}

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
    const frequency = el('select', {'aria-label':'Task recurrence'}, options(['One-time','Daily','Weekly','Monthly']));
    frequency.value = old?.frequency || 'One-time';
    const commit = () => { Store.save(); UI.render(); };
    const form = el('form', { 'data-draft': 'task:'+ (old ? old.id : ''), onsubmit: e => {
      e.preventDefault();
      if (!title.value.trim() || Store.error) return;
      const values = { title: title.value.trim(), priority: priority.value, category: category.value, date: date.value };
      if (frequency.value !== 'One-time') {
        values.frequency = frequency.value;
        values.date ||= today;
        values.done = false;
        values.doneAt = '';
      }
      if (old && (old.frequency !== values.frequency || old.date !== values.date)) {
        delete old.monthDay;
        delete old.lastOccurrence;
        delete old.frequency;
      }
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
    } }, title, priority, category, date, frequency, el('button', { class: 'primary' }, old ? 'Save changes' : 'Add task'),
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
    const filtered = tasks.filter(t => !filter || (t.category || 'General') === filter);
    const list = filtered.filter(views[tab])
      .sort((a, b) => tab === 'Completed' ? (b.doneAt || '').localeCompare(a.doneAt || '') ||
        Number(canUndoTask(b))-Number(canUndoTask(a)) || (b.date || '').localeCompare(a.date || '')
        : byDeadline(a,b));
    const items = list.map(t => el('li', { class: 'task-item'+(t.done?' done':''), 'data-priority':t.priority||'Medium' },
      el('input', { type: 'checkbox', 'data-task':t.id, checked: t.done, disabled:!canUndoTask(t), 'aria-label': 'Done: ' + taskLabel(t), onchange: () => {         const index=list.indexOf(t);
        toggleTask(t,today);
        commit();
        const boxes=Array.from(document.querySelectorAll('#view [data-task]'));
        const next=boxes.find(b=>b.dataset.task===t.id) || boxes[Math.min(index,boxes.length-1)];
        (next || document.querySelector('#view [aria-pressed=true]'))?.focus(); } }),
      el('div',{class:'task-copy'},
        el('strong',{},t.title),
        el('div',{class:'task-info'},
          el('small',{class:'task-level'},t.priority||'Medium'),
          el('small',{},t.category||'General'),
          t.seriesId ? el('small',{},canUndoTask(t)?'Latest · uncheck to undo':'Earlier or archived') : [],
          t.seriesId && t.doneAt ? el('small',{},'Completed '+Habits.date(t.doneAt).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})) : [],
          t.frequency ? el('small',{},'↻ '+t.frequency) : [],
          el('small',{class:!t.done&&t.date&&t.date<today?'late':''},
            t.date?(!t.done&&t.date<today?'Overdue · ':'Due ')+Habits.date(t.date).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}):'No deadline'))),
      el('div',{class:'task-tools'},
        t.seriesId ? [] : el('button',{type:'button','aria-label':'Edit '+t.title,onclick:()=>{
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
