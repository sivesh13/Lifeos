let stopFocusDisplay;
function focusCard(day) {
  stopFocusDisplay?.();
  const {el} = UI;
  const f = Store.data.focusTimer;
  const topic = f || Study.focusTopic(day);
  const days = Study.daysThisMonth(day);
  const clock = el('div', {class:'focus-clock', role:'timer', 'aria-label':'Time remaining'}, '20:00');
  const status = el('p', {class:'muted', role:'status'});
  const actions = el('div', {class:'focus-actions'});
  if (f) {
    const retry=Study.pending?.id===f.id;
    actions.append(el('button', {class:'primary', onclick:()=>Study.finishFocus(f.id)}, retry?'Retry save':'Done'));
    let handle;
    stopFocusDisplay=()=>{
      clearTimeout(handle);
      document.removeEventListener('visibilitychange',resume);
      window.removeEventListener('pageshow',resume);
    };
    function resume(){
      if (!clock.isConnected) return stopFocusDisplay();
      clearTimeout(handle);
      if (!document.hidden) tick();
    }
    function tick() {
      const seconds = Math.ceil(Study.remaining(f)/1000);
      const label = [Math.floor(seconds/60),seconds%60].map(x=>String(x).padStart(2,'0')).join(':');
      if (clock.textContent!==label) clock.textContent=label;
      const hint = retry ? 'Time held in this tab. Retry before reloading.' :
        seconds ? 'Tap Done to log whole minutes.' : 'Session complete. Tap Done to save.';
      if (status.textContent!==hint) status.textContent=hint;
      clock.classList.toggle('finished',seconds===0);
      if (seconds && !retry) handle=setTimeout(resume,500);
      else stopFocusDisplay();
    }
    document.addEventListener('visibilitychange',resume);
    window.addEventListener('pageshow',resume);
    tick();
  } else {
    status.textContent=topic?.next ? (topic.next===day?'Revision due today':'Ready for review') :
      topic ? 'New topic' : 'Small steps still count.';
    if (!topic && Store.data.topics.some(t=>t.next && t.next<=day)) {
      status.append(' ',el('a',{href:'#study',style:'color:inherit'},'Record recall in Study'));
    }
    actions.append(
      el('button', {class:'primary', onclick:()=>Study.startFocus(20,topic)}, UI.icon('play'), 'Start studying'),
      el('button', {onclick:()=>Study.startFocus(2,topic)}, 'Just 2 minutes'));
  }
  return el('section', {class:'card full study-focus', 'aria-label':'Study today'},
    el('div', {class:'focus-info'},
      el('p', {class:'focus-caption'}, UI.icon('study'), 'Today’s focus'),
      el('h2', {}, topic?.name ? topic.subject+' — '+topic.name : 'General study'),
      el('p', {class:'muted'}, days+(days===1?' day':' days')+' studied this month')),
    el('div', {class:'focus-control'}, clock, actions, status));
}

UI.page('home', 'Home', () => {
  const { el } = UI, { settings, tasks, habits, topics } = Store.data, today = Store.today();
  function card(title,cls,...children) {
    const symbol = {'Upcoming tasks':'habits','Study':'study','Health today':'health'}[title];
    const section = UI.card(title,cls,...children);
    if (symbol) section.firstChild.prepend(UI.icon(symbol));
    return section;
  }
  const list = tasks.filter(t => t.done ? (t.doneAt || t.date) === today : t.date && t.date <= today);
  const done = list.filter(t => t.done).length;
  const commit = () => { Store.save(); UI.render(); };
  const hour = new Date().getHours();
  const hello = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const title = el('input', { type: 'text', placeholder: 'Add a task for today', 'aria-label': 'New task', required: true, maxlength: 120 });
  const priority = el('select', { 'aria-label': 'Priority' }, ['High', 'Medium', 'Low'].map(p => el('option', {}, p)));
  priority.value = 'Medium';
  const form = el('form', { 'data-draft': 'home', onsubmit: e => {
    e.preventDefault();
    if (!title.value.trim() || Store.error) return;
    tasks.push({ id: Store.id(), title: title.value.trim(), priority: priority.value, date: today, done: false });
    commit();
  } }, title, priority, el('button', { class: 'primary' }, 'Add task'));

  const rank = { High: 0, Medium: 1, Low: 2 };
  const items = [...list].sort((a, b) => a.done - b.done || rank[a.priority] - rank[b.priority]).map(t =>
    el('li', { class: t.done ? 'done' : '' },
      el('input', { type: 'checkbox', 'data-tick':'task:'+t.id, checked: t.done, 'aria-label': 'Done: ' + t.title, onchange: () => { t.done = !t.done; t.doneAt = t.done ? today : ''; commit(); } }),
      el('span', {}, t.title), el('small', { class: 'priority', 'data-level':t.priority }, t.priority),
      el('button', { 'aria-label': 'Delete ' + t.title, onclick: () => { if (confirm('Delete "'+t.title+'"?')) { tasks.splice(tasks.indexOf(t), 1); commit(); } } }, '✕')));

  const due = habits.filter(h => Habits.due(h, today));
  const next = tasks.filter(t => !t.done && t.date > today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5);
  const best = [null,null];
  for (const h of habits) {
    const i = h.target ? 1 : 0;
    best[i]=Math.max(best[i] || 0,Habits.current(h,today));
  }
  const streak=best.map((n,i)=>n===null?'':n+' '+(i?'week':'day')+(n===1?'':'s')).filter(Boolean).join(' / ') || '–';
  const kpi = (label, value, cls = '') => el('section', { class: 'card kpi ' + cls }, el('div', { class: 'big' }, value), el('div', {}, label));

  return [
    el('header', {}, el('h1', {}, hello + (settings.name ? ', ' + settings.name : '')),
      el('p', { class: 'muted' }, new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })),
      el('p', {}, settings.vision || 'Add your vision line in Settings.')),
    el('div', { class: 'grid' },
      focusCard(today),
      kpi('Completed today', list.length ? Math.round(done / list.length * 100) + '%' : '–'),
      kpi('Tasks done', done + ' of ' + list.length),
      kpi('Best current streak', streak), kpi('Study hours, 7 days', (Study.minutes(today) / 60).toFixed(1)),
      card('Today’s priorities', 'wide', form, items.length ? el('ul', {}, items) : el('p', { class: 'muted' }, 'No tasks yet. Add your first one above.')),
      card('Today’s habits', 'green', due.length ? el('ul', {}, due.map(h => el('li', {},
        el('input', { type: 'checkbox', 'data-tick':'habit:'+h.id, checked: !!h.log[today], 'aria-label': h.name, onchange: () => Habits.toggle(h, today) }),
        el('span', {}, h.name + (h.target ? ' (' + Habits.count(h, Habits.monday(today)) + '/' + h.target + ' this week)' : ''))))) : el('p', {}, el('a', { href: '#habits', class: 'home-link' }, habits.length ? 'Nothing scheduled today' : 'Add your first habit'))),
      card('Upcoming tasks', '', next.length ? el('ul', {}, next.map(t => el('li', {}, el('span', {}, t.title), el('small', {}, t.date))))
        : el('a', { href: '#tasks', style: 'color:inherit' }, 'Plan a task')), card('Study', 'orange', el('div', { class: 'big' }, topics.filter(t => t.next && t.next <= today).length),
        el('p', {}, 'revisions due'), el('a', { href: '#study', class: 'home-link' }, 'Open Study')),
      card('Health today', 'pink', el('p', {}, 'Water: ' + (Store.data.days[today]?.water || 0) + ' glasses'),
        el('p', {}, 'Sleep: ' + (Store.data.days[today]?.sleep === 0 ? 0 : Store.data.days[today]?.sleep || '–') + ' h'), el('a', { href: '#health', class: 'home-link' }, 'Log health')),
      card('Goals', '', Store.data.goals.length ? el('ul', {}, Store.data.goals.slice(0, 4).map(g => el('li', {}, el('span', {}, g.title),
        el('progress', { max: g.milestones.length || 1, value: g.milestones.filter(m => m.done).length })))) : el('a', { href: '#goals', style: 'color:inherit' }, 'Set a goal')),
      card('Life balance', 'full', Balance.latest() ? Balance.wheel(Balance.latest()[1]) : el('a', { href: '#balance', style: 'color:inherit' }, 'Rate your life areas')))
  ];
});


