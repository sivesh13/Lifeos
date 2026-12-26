const Study = {
  clock:null,
  pending:null,
  focusTopic(day) {
    const {topics,sessions}=Store.data;
    const done=new Set(sessions.filter(s=>s.date===day && s.topicId).map(s=>s.topicId));
    const choices=topics.filter(t=>!done.has(t.id));
    return choices.filter(t=>t.next && t.next<=day)
      .sort((a,b)=>a.next.localeCompare(b.next))[0] || choices.find(t=>!t.studied);
  },
  daysThisMonth(day) {
    return new Set(Store.data.sessions.map(s=>s.date)
      .filter(d=>d.slice(0,7)===day.slice(0,7) && d<=day)).size;
  },
  startFocus(minutes, topic) {
    if (Store.error || Store.data.focusTimer || ![2,20].includes(minutes)) return;
    this.pending=null;
    const started=Date.now();
    Store.data.focusTimer = {
      id:Store.id(), started, day:Store.today(new Date(started)), minutes,
      topicId:topic?.id || '', subject:topic?.subject || 'General study', name:topic?.name || ''
    };
    if (Store.save()) this.remaining(Store.data.focusTimer);
    UI.render();
  },
  remaining(f) {
    if (this.pending?.id===f.id) return this.pending.left;
    // Wall time includes device sleep. A monotonic floor prevents backward
    // clock adjustments from extending a countdown while the tab stays open.
    const now=performance.now(), wall=Math.max(0,Date.now()-f.started);
    const last=this.clock;
    const elapsed=last?.id===f.id && last.started===f.started
      ? Math.max(wall,last.elapsed+(now-last.at)) : wall;
    this.clock={id:f.id,started:f.started,elapsed,at:now};
    return Math.max(0,f.minutes*60000-elapsed);
  },
  finishFocus(id) {
    const data=Store.data, f=data.focusTimer;
    if (Store.error || !f || f.id!==id) return;
    const left=this.remaining(f);
    const minutes=f.minutes-Math.ceil(left/60000);
    if (!minutes && this.pending?.id!==id && !confirm('Less than a minute elapsed. End without logging time?')) return;
    if (minutes) {
      data.sessions.push({id,subject:f.subject,minutes,date:f.day,topicId:f.topicId});
      const topic=data.topics.find(t=>t.id===f.topicId);
      // Only explicit recall actions advance an existing review.
      if (topic && !topic.studied) this.review(topic,false,f.day);
    }
    delete data.focusTimer;
    const saved=Store.save();
    this.pending=!saved && Store.data.focusTimer?.id===id ? {id,left} : null;
    this.clock=null;
    UI.render();
  },
  gaps: [1, 3, 7, 14, 30], // days after first study
  minutes(today, subject) {
    const from = Habits.shift(today, -6);
    return Store.data.sessions.filter(s => s.date >= from && s.date <= today && (!subject || s.subject === subject)).reduce((a, s) => a + Number(s.minutes), 0);
  },
  review(t, recalled, today) {
    if (!recalled) Object.assign(t, { studied: today, step: 0, next: Habits.shift(today, 1) });
    else {
      t.step++;
      if (t.step >= this.gaps.length) t.next = '';
      else {
        const planned = Habits.shift(t.studied, this.gaps[t.step]), earliest = Habits.shift(today, this.gaps[t.step] - this.gaps[t.step - 1]);
        t.next = planned > earliest ? planned : earliest;
      }
    }
  }
};
UI.page('study', 'Study', () => {
  const { el, card } = UI, { topics, sessions } = Store.data, today = Store.today();
  const commit = () => { if (!Store.error) Store.save(); UI.render(); };
  const input = (label, extra = {}) => el('input', { type: 'text', placeholder: label, 'aria-label': label, required: true, maxlength: 80, ...extra });
  const subjects = [...new Set([...topics, ...sessions].map(x => x.subject))].sort();
  const list = el('datalist', { id: 'subjects' }, subjects.map(s => el('option', { value: s })));
  const remove = (arr,x) => el('button',{class:'study-remove',type:'button',
    'aria-label':'Delete '+(x.name||x.subject+' session on '+x.date),title:'Delete',
    onclick:()=>{if(!Store.error&&confirm('Delete this entry?')){arr.splice(arr.indexOf(x),1);commit();}}},'×');
  const niceDate=d=>Habits.date(d).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
  const tag=(text,tone)=>el('small',{class:'study-tag '+tone},text);
  const subject = input('Subject', { list: 'subjects' }), name = input('Topic');
  const addTopic = el('form', { 'data-draft': 'topic', onsubmit: e => {
    e.preventDefault();
    if (!subject.value.trim() || !name.value.trim()) return;
    topics.push({ id: Store.id(), subject: subject.value.trim(), name: name.value.trim(), studied: '', step: 0, next: '' });
    commit();
  } }, subject, name, el('button', { class: 'primary' }, 'Add topic'));

  const sSubject = input('Subject', { list: 'subjects' });
  const mins = input('Minutes', { type: 'number', min: 1, max: 720 }), date = input('Date', { type: 'date', value: today, max: today });
  const log = el('form', { 'data-draft': 'session', onsubmit: e => {
    e.preventDefault();
    if (!sSubject.value.trim()) return;
    sessions.push({ id: Store.id(), subject: sSubject.value.trim(), minutes: Number(mins.value), date: date.value });
    commit();
  } }, sSubject, mins, date, el('button', { class: 'primary' }, 'Log session'));

  const due = topics.filter(t => t.next && t.next <= today);
  const review = (t, ok) => () => { Study.review(t, ok, today); commit(); };
  const dueItems=due.sort((a,b)=>a.next.localeCompare(b.next)).map(t=>el('li',{},
    el('span',{},el('strong',{},t.name),el('small',{class:'meta'},t.subject),
      tag(t.next===today?'Due today':'Due '+niceDate(t.next),'due')),
    el('div',{class:'review-actions'},el('button',{class:'primary',onclick:review(t,true)},'Recalled'),
      el('button',{onclick:review(t,false)},'Forgot'))));
  const topicItems=[...topics].sort((a,b)=>a.subject.localeCompare(b.subject)).map(t=>{
    const state=!t.studied?tag('Not started','fresh'):!t.next?tag('All 5 revisions done','finished'):
      tag((t.next<=today?'Due ':'Revise ')+niceDate(t.next),t.next<=today?'due':'soon');
    return el('li',{},el('span',{},el('strong',{},t.name),el('small',{class:'meta'},t.subject)),state,
      t.studied?[]:el('button',{onclick:()=>{Object.assign(t,{studied:today,step:0,next:Habits.shift(today,1)});commit();}},'Studied today'),
      remove(topics,t));
  });
  const week = [-6, -5, -4, -3, -2, -1, 0].map(n => {
    const day = Habits.shift(today, n);
    return { day, m: sessions.filter(s => s.date === day).reduce((a, s) => a + Number(s.minutes), 0) };
  });
  const top = Math.max(60, ...week.map(w => w.m));
  const chart = el('div', { class: 'bars' }, week.map(w => el('div', {}, el('small', {title:w.m+' minutes'}, w.m>0&&w.m<6?w.m+'m':(w.m / 60).toFixed(1)),
    el('i', { style: 'height:' + Math.round(w.m / top * 90) + 'px' }),
    el('small', {}, Habits.date(w.day).toLocaleDateString('en-IN', { weekday: 'short' })))));
  const durationLabel=m=>m>0&&m<6?m+' min':(m/60).toFixed(1)+' h';
  const progress = subjects.map(s => {
    const mine = topics.filter(t => t.subject === s), done = mine.filter(t => t.studied).length;
    return el('li', {}, el('span', {}, s, el('small', { class: 'muted meta' }, done + ' of ' + mine.length + ' topics studied, ' + durationLabel(Study.minutes(today,s)) + ' in 7 days')),
      el('progress', { 'aria-label':'Topics studied in '+s, max: mine.length || 1, value: done }));
  });
  const recent = [...sessions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8)
    .map(s => el('li', {}, el('span', {}, s.subject),el('strong',{},s.minutes+' min'),el('time',{datetime:s.date},niceDate(s.date)),remove(sessions,s)));
  const empty = (items, text) => items.length ? el('ul', {}, items) : el('p', { class: 'muted' }, text);

  const focus=focusCard(today);
  const recallLink=focus.querySelector('a[href="#study"]');
  if(recallLink)recallLink.replaceWith('Record recall below.');
  return [el('header', {}, el('h1', {}, 'Study')), list,
    el('div', { class: 'grid' },
      focus,
      card('Due for revision', 'study-due', el('p', { class: 'muted' }, 'Recall from memory first, then check your notes and mark the result.'), empty(dueItems, 'Nothing due today.')),
      card('Upcoming revisions', 'study-soon', empty(topics.filter(t => t.next > today).sort((a, b) => a.next.localeCompare(b.next)).map(t =>
        el('li', {}, el('span', {}, t.name, el('small', { class: 'muted meta' }, t.subject + ', revision ' + (t.step + 1) + ' of 5')),
          el('strong', {}, Habits.date(t.next).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })))), 'No upcoming revisions.')),
      card('Topics', 'wide study-topics', addTopic, empty(topicItems, 'Add your first topic above.')),
      card('Subject progress', 'study-progress', empty(progress, 'No subjects yet.')),
      card('Study sessions', 'wide study-log', log, empty(recent, 'No sessions logged.')),
      card('Hours, last 7 days', 'study-chart', chart))];
});


