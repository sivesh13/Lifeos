(() => {
  let chosen = '';

  function energyEditor(date,today) {
    const {el}=UI;
    const legacy=Store.data.days[date]?.energy;
    const limits={min:0,max:100,step:1,'aria-describedby':'health-energy-note'};
    const field=el('input',{...limits,type:'number',id:'energy-number',inputmode:'numeric',
      placeholder:'—','aria-label':'Energy percentage'});
    const slider=el('input',{...limits,type:'range','aria-label':'Energy slider'});
    const note=el('div',{class:'muted',id:'health-energy-note'});
    const previous=el('div',{class:'legacy-energy'});
    const box=el('div',{class:'health-energy'},
      el('label',{for:'energy-number'},'Energy',el('span',{},field,'%')),
      slider,note,previous);

    function paint(n){
      const blank=n===null;
      field.value=blank?'':n;
      slider.value=blank?50:n;
      slider.setAttribute('aria-valuetext',blank?'Not recorded':n+' percent');
      box.classList.toggle('unrated',blank);
      note.textContent=blank?'Not recorded. Slide or enter a percentage.':
        date===today?'Also shown on Home.':'Saved for the selected date.';
      previous.textContent=Number.isInteger(legacy) && n!==legacy*10 ?
        'Previous Health rating: '+legacy+'/10' : '';
    }
    function commit(n){
      if(!box.isConnected) return;
      if(!Store.saveEnergy(date,n)){ UI.render(); return; }
      paint(n);
    }
    field.addEventListener('change',()=>{
      if(field.value==='' || !field.checkValidity()){
        if(!field.validity.valid) field.reportValidity();
        paint(Store.energyFor(date));
        return;
      }
      commit(field.valueAsNumber);
    });
    field.addEventListener('keydown',e=>{
      if(e.key==='Enter' && field.reportValidity()) field.blur();
      if(e.key==='Escape') paint(Store.energyFor(date));
    });
    slider.addEventListener('input',()=>{
      field.value=slider.value;
      slider.setAttribute('aria-valuetext',slider.value+' percent');
    });
    const saveSlider=()=>commit(slider.valueAsNumber);
    slider.addEventListener('change',saveSlider);
    slider.addEventListener('click',saveSlider);
    slider.addEventListener('pointercancel',()=>paint(Store.energyFor(date)));
    slider.addEventListener('keydown',e=>{
      if(e.key==='Enter'||e.key===' '){e.preventDefault();saveSlider();}
    });
    paint(Store.energyFor(date));
    return box;
  }

  UI.page('health', 'Health', () => {
    const { el, card } = UI, { days, workouts, meals } = Store.data, today = Store.today();
    const date = chosen || today, log = days[date] || {};
    const commit = () => { if (!Store.error) Store.save(); UI.render(); };
    const set = (key, value) => { days[date] = { ...days[date], [key]: value };
      if (!Store.save() || key==='water') { UI.render(); return; }
      document.querySelectorAll('[data-field]').forEach(n=>{ if(n.dataset.field===date+key) n.dirty=false; });
      if (key==='sleep') sleepChart.replaceChildren(...chart(d=>days[d]?.sleep || 0,10).children); };
    const number = (key, label, min, max, step = 1) => el('label', {}, label, el('input', { 'data-field': date+key, type: 'number', min, max, step, value: log[key] ?? '',
      onchange: e => { if (!e.target.reportValidity()) return; set(key, e.target.value === '' ? '' : Number(e.target.value)); } }));
    const water = log.water || 0;
    const glass=el('div',{class:'water-vessel','aria-hidden':true,style:'--water:'+Math.min(100,water*12.5)+'%'},el('i'));
    const note = el('input', { type: 'text', 'data-field': date+'note', 'aria-label': 'Wellness note', placeholder: 'How do you feel?', maxlength: 200, value: log.note || '', onchange: e => set('note', e.target.value.trim()) });

    const entries = (list, describe) => {
      const items = list.filter(x => x.date === date).map(x => el('li', {}, el('span', {}, describe(x)),
        el('button', { 'aria-label': 'Delete', onclick: () => { if (confirm('Delete this entry?')) { list.splice(list.indexOf(x), 1); commit(); } } }, '✕')));
      return items.length ? el('ul', {}, items) : el('p', { class: 'muted' }, 'Nothing logged for this date.');
    };
    const type = el('input', { type: 'text', 'aria-label': 'Activity', placeholder: 'Gym, walk, cycling', required: true, maxlength: 60 });
    const mins = el('input', { type: 'number', 'aria-label': 'Minutes', placeholder: 'Minutes', min: 1, max: 600, required: true });
    const slot = el('select', { 'aria-label': 'Meal' }, ['Breakfast', 'Lunch', 'Dinner', 'Snack'].map(m => el('option', {}, m)));
    const food = el('input', { type: 'text', 'aria-label': 'Food', placeholder: 'What you ate', required: true, maxlength: 150 });
    const add = (list, fields, read) => el('form', { 'data-draft': (list===workouts?'workout':'meal')+date, onsubmit: e => { e.preventDefault(); const x = read(); if (x) { list.push({ id: Store.id(), date, ...x }); commit(); } } },
      fields, el('button', { class: 'primary' }, 'Add'));

    const week = [-6, -5, -4, -3, -2, -1, 0].map(n => Habits.shift(today, n));
    const chart = (value, top) => el('div', { class: 'bars' }, week.map(d => el('div', {}, el('small', {}, value(d) || '–'),
      el('i', { style: 'height:' + Math.round(Math.min(1, value(d) / top) * 80) + 'px' }),
      el('small', {}, Habits.date(d).toLocaleDateString('en-IN', { weekday: 'short' })))));
    const active = d => workouts.filter(w => w.date === d).reduce((a, w) => a + w.minutes, 0);

    const sleepChart = chart(d=>days[d]?.sleep || 0,10);
    return [el('header', {}, el('h1', {}, 'Health'),
        el('input', { type: 'date', 'aria-label': 'Log date', value: date, max: today, onchange: e => { if (!e.target.reportValidity()) return; chosen = e.target.value === today ? '' : e.target.value; UI.render(); } })),
      el('div', { class: 'grid' },
        card('Sleep and recovery', 'sleep-entry', el('div', { class: 'row' }, number('sleep', 'Sleep (hours)', 0, 24, 0.25), number('recovery', 'Recovery (1-5)', 1, 5), energyEditor(date,today), note)),
        card('Water', 'water-log', el('div',{class:'water-reading'},glass,
          el('div',{},el('div',{class:'big',role:'status'},water+' glasses'),el('small',{},Math.round(water*12.5)+'% of 8 glasses'))), el('div', { class: 'row' },
          el('button', { 'aria-label':'Remove one glass', disabled: !water, onclick: () => set('water', water - 1) }, '− 1'), el('button', { 'aria-label':'Add one glass', disabled:water>=Number.MAX_SAFE_INTEGER, onclick: () => set('water', water + 1) }, '+ 1'))),
        card('Sleep, 7 days', 'sleep-graph', sleepChart),
        card('Workouts and activity', 'wide move-entry', add(workouts, [type, mins], () => type.value.trim() && { type: type.value.trim(), minutes: Number(mins.value) }), entries(workouts, w => w.type + ', ' + w.minutes + ' min')),
        card('Active minutes, 7 days', 'move-graph', chart(active, Math.max(60, ...week.map(active)))),
        card('Nutrition', 'full meal-entry', add(meals, [slot, food], () => food.value.trim() && { meal: slot.value, text: food.value.trim() }), entries(meals, m => [m.meal,m.text].filter(Boolean).join(': '))))];
  });
})();

