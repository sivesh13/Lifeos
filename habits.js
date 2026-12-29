(() => {
  let week = 0, month = 0, selected = '', editing = '';
  // Original botanical shapes. Each SVG owns its paint IDs.
  function svg(tag,attrs,...children) {
    const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
    node.append(...children);
    return node;
  }
  const path=(d,fill,extra={})=>svg('path',{d,fill,...extra});
  const group=(transform,...nodes)=>svg('g',{transform},...nodes);
  const dot=(cx,cy,r,fill)=>svg('circle',{cx,cy,r,fill});
  const palette=[
    ['#fffef2','#e5d9ad','#88c59f'],['#ecdaff','#8961d5','#ba92ff'],
    ['#ffe893','#ef850b','#ffbf50'],['#ffe0ef','#d76194','#f8a7c3'],
    ['#ffc4d9','#c54179','#f989b1'],['#d2ecff','#628de2','#91caff']
  ];
  function flower(kind,level,index){
    const [light,deep]=palette[kind], id='botany-'+index+'-';
    const grad=(key,a,b)=>svg('linearGradient',{id:id+key,x2:0,y2:1},
      svg('stop',{offset:0,'stop-color':a}),svg('stop',{offset:1,'stop-color':b}));
    const paint=k=>'url(#'+id+k+')';
    const art=svg('svg',{class:'botanical',viewBox:'0 0 140 210','aria-hidden':true},
      svg('defs',{},grad('leaf','#b8d7a0','#396459'),grad('petal',light,deep),grad('heart','#ffe18b','#ac571f')));
    const stem=d=>path(d,'none',{stroke:'#a4b98c','stroke-width':2});
    function leaf(x,y,angle,scale){
      return group('translate('+x+' '+y+') rotate('+angle+') scale('+scale+')',
        path('M0 0Q-21 -30 3 -62Q18 -25 0 0',paint('leaf')),
        path('M0 0Q-4 -23 3 -57M-1 -19L-8 -32M-1 -27L7 -41','none',{stroke:'#d8deb0','stroke-width':.8}));
    }
    const plant=group('translate(0 '+(210*(1-(.65+.35*level)))+') scale('+(.65+.35*level)+')');
    art.append(plant);
    plant.append(stem('M65 216Q118 121 73 56'),leaf(86,163,-52,.96),leaf(87,157,45,1.09),
      leaf(95,119,-55,.66),leaf(91,102,41,.77),leaf(74,194,62,.78));
    const petal=paint('petal');
    function blossom(x,y,r,count,shape,tilt){
      const head=group('translate('+x+' '+y+') rotate('+tilt+') scale('+r+' '+r*.83+')');
      for(let i=0;i<count;i++) head.append(group('rotate('+360*i/count+')',
        path(shape,petal,{stroke:light,'stroke-width':.6}),
        path('M0 -5Q-4 -17 0 -30','none',{stroke:light,opacity:.62})));
      head.append(dot(0,0,kind===2?15:9,kind===2?'#66371e':paint('heart')));
      for(let i=0;i<(kind===2?39:14);i++)head.append(dot(Math.cos(i*2.4)*Math.sqrt(i)*2.2,
        Math.sin(i*2.4)*Math.sqrt(i)*2.2,1.2,i%2?'#ffd773':'#cf833c'));
      return head;
    }
    const narrow='M0 0C-8 -12 -9 -39 0 -39C9 -39 8 -11 0 0';
    const round='M0 0C-29 -16 -19 -45 0 -36C19 -45 29 -16 0 0';
    if(!level || kind===4){
      const scale=.45+level*.62;
      plant.append(group('translate(75 64) rotate(-24) scale('+scale+')',
        path('M0 13Q-38 -3 -12 -46Q2 -43 8 -30L22 -42Q39 5 0 13',petal),
        path('M0 13Q-17 -7 3 -52Q30 -12 0 13',petal),
        path('M0 13Q-35 3 -28 -33Q-1 -25 0 13',petal,{stroke:light}),
        path('M0 13Q36 -1 28 -35Q2 -29 0 13',petal,{stroke:light}),
        path('M-23 0Q-1 10 19 3L0 19Z',paint('leaf'))));
    } else if(kind===1){
      for(const [x,y,angle,s] of [[48,115,-34,.8],[103,93,13,.9],[76,78,-13,1]]){
        plant.append(stem('M94 141Q88 119 '+x+' '+y));
        const sprig=group('translate('+x+' '+y+') rotate('+angle+') scale('+s+')');
        for(let j=0;j<12;j++) sprig.append(group('translate(0 '+(-j*5)+') scale('+(1-j*.042)+') rotate('+(j%2?43:-43)+')',
          path('M0 2Q-11 -5 0 -16Q10 -7 0 2',petal,{stroke:light,'stroke-width':.55})));
        plant.append(sprig);
      }
    } else if(kind===3 || kind===5){
      for(const [x,y,r] of [[55,91,.57],[104,65,.6],[60,39,.77]]){
        plant.append(stem('M90 111Q82 70 '+x+' '+y),blossom(x,y,r,5,round,x));
      }
    } else {
      plant.append(blossom(73,57,1.16,kind===2?18:13,kind===2?'M0 0Q-17 -23 0 -43Q17 -23 0 0':narrow,-24));
    }
    return art;
  }
  Habits.totalXP=(habits,today)=>20*habits.reduce((sum,h)=>sum+Object.keys(h.log).filter(d=>d<=today && h.log[d]).length,0);
  Habits.miniFlower=(h,day,i)=>flower(Math.max(0,Habits.categories.indexOf(h.category)),Number(!!h.log[day]),'home-'+i);
  function logWithFeedback(h,day,i){
    const before=!!h.log[day], old=document.querySelectorAll('.garden-tile')[i];
    if(!old || Store.error || !Store.data.habits.includes(h))return;
    Habits.toggle(h,day);
    const saved=Store.data.habits.find(item=>item.id===h.id);
    const tile=document.querySelectorAll('.garden-tile')[i];
    if(!tile || !saved || !!saved.log[day]===before)return;
    const note=UI.el('span',{class:'xp-note',role:'status'},before?'−20 XP':'+20 XP');
    tile.append(note);
    setTimeout(()=>note.remove(),950);
    if(matchMedia('(prefers-reduced-motion: reduce)').matches || !tile.animate)return;
    const timing={duration:250,easing:'ease-out'};
    const part=s=>tile.querySelector(s);
    const value=(node,key)=>node.style.getPropertyValue(key);
    part('.garden-wave').animate([{height:value(old,'--rise')},{height:value(tile,'--rise')}],timing);
    part('.garden-ring').animate([{'--fill':value(old,'--fill')},{'--fill':value(tile,'--fill')}],timing);
    const art=part('.botanical');
    art.style.transformOrigin='50% 100%';
    art.animate([{transform:before?'scale(1.12)':'scale(.72)',opacity:.6},
      {transform:before?'scale(.97)':'scale(1.045)',offset:.78},{transform:'scale(1)',opacity:1}],{...timing,duration:300});
    if(!before){
      part('.garden-streak').animate([{filter:'drop-shadow(0 0 6px #ffc577)'},{filter:'drop-shadow(0 0 0 transparent)'}],timing);
      note.classList.add('sparkling');
    }
    note.animate([{transform:'translateY(9px)',opacity:0},{transform:'translateY(0)',opacity:1}],timing);
  }
  function gardenTile(h,i,day,stats,edit,remove){
    const {el}=UI,kind=Math.max(0,Habits.categories.indexOf(h.category));
    const due=Habits.due(h,day) && Habits.start(h)<=day;
    const done=!!h.log[day];
    const count=h.target?Habits.count(h,Habits.monday(day)):Number(done);
    const level=Math.min(1,count/(h.target||1));
    const state=!due?'Rest day':h.target?count+' of '+h.target+' days':done?'Done':'Not yet';
    const streak=stats.current+(h.target?' wk':' d');
    const action=el('button',{type:'button',class:'garden-toggle',disabled:!due,
      'aria-pressed':String(done),'aria-label':h.name+', '+state+', streak '+streak+(h.target && done?', logged today':''),
      onclick:()=>{
        logWithFeedback(h,day,i);
        document.getElementById('plant-'+i)?.focus({preventScroll:true});
      },id:'plant-'+i},
      el('span',{class:'garden-top'},el('span',{class:'garden-ring'},done?'✓':''),
        el('span',{class:'garden-streak'},UI.icon('flame'),streak)),
      el('span',{class:'garden-copy'},el('strong',{},h.name),el('span',{},state)));
    const options=el('div',{class:'garden-actions',hidden:true,id:'garden-actions-'+i},
      el('button',{type:'button',onclick:()=>edit(h)},'Edit'),
      el('button',{type:'button',onclick:()=>{close(true);remove(h);}},'Delete'));
    const menu=el('button',{type:'button',class:'garden-more','aria-label':'Options for '+h.name,
      'aria-expanded':'false','aria-controls':options.id,onclick:()=>{
        if(!options.hidden) return close(true);
        options.hidden=false;
        menu.setAttribute('aria-expanded','true');
        options.firstChild.focus({preventScroll:true});
      }},'⋯');
    function close(restore){
      options.hidden=true;
      menu.setAttribute('aria-expanded','false');
      if(restore) menu.focus({preventScroll:true});
    }
    const tile=el('article',{class:'card garden-tile'+(!due?' resting':'')+(done?' logged':''),
      style:'--bloom:'+palette[kind][2]+';--fill:'+level*100+'%;--rise:'+(10+level*54)+'%',
      onkeydown:e=>{if(e.key==='Escape' && !options.hidden){e.preventDefault();close(true);}},
      onfocusout:e=>{if(!tile.contains(e.relatedTarget))close(false);}},
      svg('svg',{class:'garden-wave',viewBox:'0 0 200 120',preserveAspectRatio:'none','aria-hidden':true},
        path('M0 22Q50 -7 113 23T200 11V120H0Z','currentColor',{opacity:.33}),
        path('M0 10C76 48 91 -18 200 18V120H0Z','currentColor',{opacity:.44})),
      flower(kind,level,i),action,menu,options);
    return tile;
  }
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
      if (Store.save()) { editing = ''; editor.open=false; } UI.render();
    } }, name, cat, repeat, weekdays, el('button', { class: 'primary' }, old ? 'Save changes' : 'Add habit'),
      old ? el('button', { type: 'button', onclick: () => { editing = ''; editor.open=false; UI.render(); } }, 'Cancel') : []);

    const previous=document.querySelector('#view .habit-editor');
    const editor=el('details',{class:'card full habit-editor',open:!!old||!habits.length||!!previous?.open},
      el('summary',{},old?'Edit habit':'New habit'),form);

    // Week runs Monday to Sunday
    const monday = Habits.shift(today, -((Habits.date(today).getDay() + 6) % 7) + week * 7);
    const days = [0, 1, 2, 3, 4, 5, 6].map(i => Habits.shift(monday, i));
    const short = (k, o) => Habits.date(k).toLocaleDateString('en-IN', o);
    const pager = (label, back, forward, atEnd) => el('div', { class: 'row pager' },
      el('button', { 'aria-label': 'Previous', onclick: back }, '‹'), el('strong', {}, label),
      el('button', { 'aria-label': 'Next', disabled: atEnd, onclick: forward }, '›'));

    const sorted = [...habits].sort((a, b) => Habits.categories.indexOf(a.category) - Habits.categories.indexOf(b.category));
    const stats=new Map(sorted.map(h=>[h,Habits.stats(h,today)]));
    function edit(h){
      if(form.dirty && old!==h && !confirm('Discard unsaved habit changes?'))return;
      editing=h.id;
      UI.render();
      document.querySelector('#view input[aria-label="Habit name"]').focus();
    }
    function remove(h){
      if(!confirm('Delete "'+h.name+'" and its history, including earned XP?'))return;
      habits.splice(habits.indexOf(h),1);
      if(Store.save() && editing===h.id)editing='';
      UI.render();
    }
    // One reward per recorded habit/date, including entries from earlier versions.
    const xp=Habits.totalXP(habits,today);
    const reward=el('div',{class:'full garden-xp',role:'status'},el('strong',{},xp.toLocaleString('en-IN')+' XP'),'Habit total');
    const garden=el('section',{class:'garden full','aria-label':'Today’s habits'},
      sorted.map((h,i)=>gardenTile(h,i,today,stats.get(h),edit,remove)));
    const rows = sorted.map((h,i) => el('tr', {},
      el('th', {}, h.name, el('small', { class: 'muted' }, h.category),
        h.target ? el('small',{class:'week-progress'},(week===0?'This week':'That week')+' · '+Habits.count(h,days[0])+' of '+h.target) : []),
      days.map(d => el('td', {class:'week-day'},
        el('span',{class:'week-caption','aria-hidden':true},short(d,{weekday:'short'}),el('small',{},Number(d.slice(8)))),
        el('button', { class: 'tick' + (h.log[d] ? ' on' : ''), disabled: d > today || !Habits.due(h, d), 'aria-pressed': String(!!h.log[d]),
        'aria-label': h.name + ' ' + d, onclick: () => logWithFeedback(h,d,i) }, !Habits.due(h, d) ? '–' : h.log[d] ? '✓' : ''))),
      ['Streak','Best','Overall'].map((label,index) => {
        const {current,longest,percent}=stats.get(h);
        const unit=h.target ? ' wk' : ' d';
        return el('td',{class:'week-stat'},el('span',{class:'week-caption'},label),
          [current+unit,longest+unit,percent+'%'][index]);
      }),
      el('td', { class: 'acts' },
        el('button',{onclick:()=>edit(h)},'Edit'),el('button',{onclick:()=>remove(h)},'Delete'))));
    const table = el('div', { class: 'scroll' }, el('table', {},
      el('thead', {}, el('tr', {}, el('th', {}, 'Habit'), days.map(d => el('th', {}, short(d, { weekday: 'narrow' }), el('small', {}, Number(d.slice(8))))),
        ['Streak', 'Best', 'Overall', ''].map(t => el('th', {}, t)))),
      el('tbody', {}, rows)));
    const weeklyNote = habits.some(h=>h.target) ? el('p',{class:'week-note'},
      el('strong',{},'Overall for flexible habits'),
      ' compares logged days with weekly targets across weeks. After the first week, this week counts only once you reach your target.') : [];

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
      el('header', {}, el('h1', {}, 'Habit Garden')),
      el('div', { class: 'grid' },
        editor,
        habits.length ? [reward,garden] : [],
        card('Week', 'full garden-week', pager(short(days[0], { day: 'numeric', month: 'short' }) + ' to ' + short(days[6], { day: 'numeric', month: 'short' }),
          () => { week--; UI.render(); }, () => { week++; UI.render(); }, week >= 0),
          weeklyNote, habits.length ? table : el('p', { class: 'muted' }, 'No habits yet. Add your first one above.')),
        card('Month', 'wide garden-month', pager(first.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }),
          () => { month--; UI.render(); }, () => { month++; UI.render(); }, month >= 0), pick,
          el('div', { class: 'cal' }, ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(d => el('b', {}, d)), cells),
          el('p', { class: 'muted' }, 'Solid: all done. Faded: some done.')))
    ];
  });
})();


