// Decorative artwork only. Cache the original vector drawing across Home updates.
let duskArt;
function landscape(){
  if(duskArt) return duskArt.cloneNode(true);
  const svg=(tag,attrs={},...children)=>{
    const n=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [k,v] of Object.entries(attrs)) n.setAttribute(k,v);
    n.append(...children);
    return n;
  };
  const path=(d,fill,attrs={})=>svg('path',{d,fill,...attrs});
  const group=(transform,...items)=>svg('g',{transform},...items);
  const grad=(id,...colors)=>svg('linearGradient',{id,x2:0,y2:1},
    ...colors.map((c,i)=>svg('stop',{offset:i/(colors.length-1),'stop-color':c})));
  const defs=svg('defs',{},grad('sky','#363c63','#696589','#c78992','#f8bf9e'),
    grad('rose','#ffd0ba','#dc8499','#954e77'),grad('leaf','#c6c59a','#698279','#374958'),
    grad('valley','#64547c','#24273f'),grad('veil','#24283b00','#20223c'));
  const scene=svg('svg',{class:'landscape',viewBox:'0 0 960 240',preserveAspectRatio:'none','aria-hidden':true},
    defs,svg('rect',{width:960,height:240,fill:'url(#sky)'}));
  for(let i=0;i<35;i++){
    const x=(i*131)%960,y=9+i*i*17%103;
    scene.append(path('M0 -4L1 -1 4 0 1 1 0 4 -1 1 -4 0 -1 -1Z','#fff3de',
      {transform:'translate('+x+' '+y+') scale('+(i%6===0?.94:.36)+')',opacity:.8}));
  }
  scene.append(path('M0 146Q100 134 202 169L312 155 380 134 425 146 536 125 590 141 736 106 960 119V240H0Z','#817090'),
    path('M0 166L105 135 168 158 285 182 396 159 438 162 624 117 692 128 774 111 960 156V240H0Z','#585375'),
    path('M0 134L79 158 167 163 284 205 412 187 507 164 538 166 660 141 741 160 960 125V240H0Z','url(#valley)'),
    path('M0 178Q171 166 349 226Q525 214 667 170L790 189 960 160V240H0Z','#34364f'));
  let pines='';
  for(let i=0;i<150;i++){
    const x=i*6.5,y=196+30*Math.sin(x/205),h=8+(i*29%21);
    pines+='M'+x+' '+(y-h)+'l-4 12h2l-5 10h3l-6 10v60h20v-60l-6 -10h3l-5 -10h2Z';
  }
  scene.append(path(pines,'#25283f'),path('M0 0H960V240H0Z','url(#veil)',{opacity:.32}));
  const bouquet=svg('svg',{class:'bouquet',viewBox:'0 0 370 240','aria-hidden':true});
  bouquet.append(path('M146 19A18 18 0 1 0 166 47A21 21 0 0 1 146 19Z','#fff1ce'));
  function flower(x,y,s,angle,base){
    const stem='M'+base+' 250 Q'+(x+64)+' '+(y+65)+' '+x+' '+y;
    bouquet.append(path(stem,'none',{stroke:'#95a18b','stroke-width':2}));
    for(let j=1;j<=5;j++){
      const t=j/6,u=1-t;
      const a=u*u*x+2*u*t*(x+64)+t*t*base,b=u*u*y+2*u*t*(y+65)+t*t*250;
      bouquet.append(group('translate('+a+' '+b+') rotate('+(j%2?-55:46)+') scale('+s+')',
        path('M0 0Q-23 -16 1 -47Q10 -26 0 0','url(#leaf)'),path('M0 0L-2 -32','none',{stroke:'#dddebc',opacity:.5})));
    }
    const bloom=group('translate('+x+' '+y+') rotate('+angle+') scale('+s+' '+s*.73+')');
    for(let i=0;i<9;i++) bloom.append(group('rotate('+(40*i)+')',
      path('M0 0C-9 -5 -20 -33 -7 -36Q-3 -40 0 -36Q7 -41 10 -32Q14 -18 0 0','url(#rose)',{stroke:'#ffe2d6','stroke-width':.55}),
      path('M0 -5Q-6 -16 -4 -30M1 -4L4 -29','none',{stroke:'#fae0ca',opacity:.45})));
    bloom.append(svg('ellipse',{rx:9,ry:8,fill:'#c68043'}));
    for(let i=0;i<23;i++) bloom.append(svg('circle',{cx:Math.sin(i*2.4)*Math.sqrt(i)*1.9,cy:Math.cos(i*2.4)*Math.sqrt(i)*1.9,r:1.25,fill:i%3?'#ffdd84':'#fff0bf'}));
    const petal=group('scale(1)',bloom);
    petal.setAttribute('class','hero-flower');
    bouquet.append(petal);
  }
  flower(304,53,.82,-25,352);flower(210,113,1.04,-16,298);
  flower(327,161,.65,12,313);flower(148,202,.48,18,214);
  for(let i=0;i<8;i++){
    const x=251+i*9,y=30+(i*17)%54;
    bouquet.append(path('M308 140 Q299 96 '+x+' '+y,'none',{stroke:'#b3b08c'}),
      svg('circle',{cx:x,cy:y,r:2+i%3,fill:'#ffe2cc'}));
  }
  duskArt=UI.el('div',{class:'dusk-art','aria-hidden':true},scene,bouquet);
  return duskArt.cloneNode(true);
}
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
      status, el('p', {class:'muted'}, days+(days===1?' day':' days')+' studied this month')),
    el('div', {class:'focus-control'}, clock, actions));
}

function energyCard(day) {
  const {el}=UI;
  const record=Store.data.days[day] || {};
  // Old Health scores stay in their original units. An explicit 0% wins.
  let stored=record.energyPercent ?? (Number.isInteger(record.energy) ? record.energy*10 : null);
  const bands=[
    ['lavender','Rest is productive too.'],
    ['sky','Take it gently. Small steps count.'],
    ['sage','Steady energy. One thing at a time.'],
    ['amber','Feeling good. Build some momentum.'],
    ['rose','Full tank. A good day for the hard thing.']
  ];
  const value=el('span',{class:'energy-value','aria-hidden':true});
  const caption=el('p',{id:'energy-caption'});
  const ticks=el('div',{class:'energy-ticks','aria-hidden':true},
    Array.from({length:51},()=>el('i')));
  const slider=el('input',{type:'range',id:'daily-energy',min:0,max:100,step:1,
    value:stored ?? 50,'aria-label':'Energy today','aria-describedby':'energy-caption'});
  const card=el('section',{class:'card full energy-card'},
    el('h2',{},'Energy',value),
    el('label',{for:'daily-energy'},'How much is in you today?'),
    el('div',{class:'energy-track'},ticks,slider),caption);
  function paint(n){
    const blank=n===null;
    const [tone,message]=bands[blank ? 0 : Math.max(0,Math.ceil(n/20)-1)];
    card.dataset.tone=tone;
    card.classList.toggle('unrated',blank);
    card.style.setProperty('--position',(n ?? 50)+'%');
    value.textContent=blank?'—':n+'%';
    slider.setAttribute('aria-valuetext',blank?'Not rated. Adjust to set a percentage.':n+' percent');
    caption.textContent=blank?'Tap or slide to set today’s energy.':message;
  }
  function commit(){
    if (!slider.isConnected || Store.error) return;
    if (day!==Store.today()) { UI.render(); return; }
    const n=slider.valueAsNumber;
    if(n===stored || !Number.isInteger(n) || n<0 || n>100) return;
    Store.data.days[day]={...Store.data.days[day],energyPercent:n};
    if(!Store.save() || Store.warning){
      UI.render();
      document.getElementById('daily-energy')?.focus({preventScroll:true});
      return;
    }
    stored=n;
    paint(n);
    const warning=document.querySelector('#view > .warn');
    if(warning && !Store.error) warning.remove();
  }
  slider.addEventListener('input',()=>paint(slider.valueAsNumber));
  slider.addEventListener('change',commit);
  // Tapping the initial midpoint may produce no native change event.
  slider.addEventListener('click',commit);
  slider.addEventListener('keydown',e=>{
    if(e.key==='Enter' || e.key===' '){e.preventDefault();commit();}
  });
  slider.addEventListener('pointercancel',()=>{
    slider.value=stored ?? 50;
    paint(stored);
  });
  paint(stored);
  return card;
}

// Session state survives Home redraws without writing to the study timer or daily logs.
const breatheCard=(()=>{
  let minutes=1, elapsed=0, since=null, timeout;
  return function(){
    const {el}=UI;
    const clock=el('span',{class:'breath-clock',role:'timer','aria-label':'Breathing time remaining'});
    const cue=el('span',{class:'breath-cue',role:'status'});
    const flower=document.createElementNS('http://www.w3.org/2000/svg','svg');
    flower.setAttribute('viewBox','0 0 204 204');
    flower.setAttribute('aria-hidden','true');
    flower.innerHTML=Array.from({length:12},(_,i)=>
      '<ellipse cx="102" cy="61" rx="37" ry="55" transform="rotate('+30*i+' 102 102)" fill="'+(i%2?'#bcacff':'#90e4ff')+'" fill-opacity=".24" stroke="#effaff" stroke-opacity=".32"/>').join('');
    const options=[1,3,5,10].map(m=>el('button',{type:'button','aria-label':m+(m===1?' minute':' minutes'),
      onclick:()=>{minutes=m;reset();}},m+'m'));
    const toggle=el('button',{type:'button',class:'primary',onclick:()=>{
      if(since!==null){elapsed=used();since=null;}
      else {if(elapsed>=limit())elapsed=0;since=Date.now();}
      refresh();
    }});
    const clear=el('button',{type:'button',onclick:reset},'Reset');
    const card=el('section',{class:'card breath-card','aria-label':'Guided breathing'},
      el('h2',{},'Breathe',clock),
      el('div',{class:'breath-art'},flower,cue),
      el('div',{class:'breath-options',role:'group','aria-label':'Session duration'},options),
      el('div',{class:'breath-actions'},toggle,clear));
    function limit(){return minutes*60000;}
    function used(){return Math.min(limit(),elapsed+(since===null?0:Math.max(0,Date.now()-since)));}
    function reset(){elapsed=0;since=null;refresh();}
    function refresh(){
      clearTimeout(timeout);
      const t=used(), done=t===limit();
      if(done){elapsed=t;since=null;}
      const running=since!==null, seconds=Math.ceil((limit()-t)/1000);
      const pad=n=>String(n).padStart(2,'0');
      clock.textContent=pad(Math.floor(seconds/60))+':'+pad(seconds%60);
      const text=done?'Complete':running?(t%10000<4000?'Inhale':'Exhale'):t?'Paused':'Ready';
      if(cue.textContent!==text)cue.textContent=text;
      const action=running?'Pause':t&&!done?'Resume':'Start';
      if(toggle.textContent!==action)toggle.textContent=action;
      options.forEach((button,i)=>{
        button.disabled=running||(!done&&t>0);
        button.setAttribute('aria-pressed',String([1,3,5,10][i]===minutes));
      });
      if(!running||!card.classList.contains('breathing')){
        if(!card.matches('.breathing,.held'))flower.style.animationDelay=-(t%10000)+'ms';
        card.classList.toggle('breathing',running);
        card.classList.toggle('held',!running&&t>0&&!done);
      }
      if(running)timeout=setTimeout(()=>{if(card.isConnected)refresh();},1000-t%1000);
    }
    refresh();
    return card;
  };
})();
let countdownEdit='';
function countdownCard(today){
  const {el}=UI, events=Store.data.countdowns;
  const ordered=[...events].sort((a,b)=>a.date.localeCompare(b.date));
  const next=ordered.find(e=>e.date>=today);
  const editing=events.find(e=>e.id===countdownEdit);
  const format=d=>Habits.date(d).toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric'});
  const name=el('input',{type:'text',required:true,maxlength:100,placeholder:'Event name','aria-label':'Event name',value:editing?.name||''});
  const date=el('input',{type:'date',required:true,min:editing?.created||today,max:'9999-12-31','aria-label':'Target date',value:editing?.date||''});
  const action=(label,onclick)=>el('button',{type:'button',onclick},label);
  const form=el('form',{class:'count-form','data-draft':'countdown-'+(editing?.id||''),onsubmit:e=>{
    e.preventDefault();
    if(Store.error)return;
    const value=name.value.trim(), created=editing?.created||Store.today();
    if(!value){name.focus();return;}
    if(!date.value||date.value<created){date.min=created;date.reportValidity();return;}
    if(editing)Object.assign(editing,{name:value,date:date.value});
    else events.push({id:Store.id(),name:value,created,date:date.value});
    if(Store.save())countdownEdit='';
    UI.render();
  }},name,date,el('button',{class:'primary',type:'submit'},editing?'Save changes':'Add event'),
    editing?action('Cancel',()=>{countdownEdit='';UI.render();}):[]);
  const list=el('details',{class:'count-list'},el('summary',{},'All events ('+events.length+')'),
    ordered.map(item=>el('div',{class:'count-row'},
      el('span',{},item.name,el('small',{},format(item.date))),
      action('Edit',()=>{
        if(form.dirty&&!confirm('Discard unsaved event changes?'))return;
        countdownEdit=item.id;UI.render();document.querySelector('.count-form input')?.focus();
      }),
      action('Delete',()=>{
        if(Store.error||!confirm('Delete “'+item.name+'”?'))return;
        events.splice(events.indexOf(item),1);
        if(Store.save()&&editing===item)countdownEdit='';
        UI.render();
      }))));
  const summary=el('div',{class:'count-summary'});
  if(next){
    const left=Habits.distance(today,next.date),span=Habits.distance(next.created,next.date);
    const pct=span?Math.max(0,100*(1-left/span)):100;
    summary.append(el('div',{},el('strong',{},next.name),el('time',{datetime:next.date},format(next.date))),
      el('b',{},left===0?'Today':left===1?'1 day':left+' days'),
      el('progress',{max:100,value:pct,'aria-label':'Time elapsed until '+next.name}));
  }else summary.append(el('p',{},events.length?'No upcoming events.':'Add a date to count down to.'));
  return el('section',{class:'card wide countdown-card'},el('h2',{},'Countdown'),summary,form,events.length?list:[]);
}
function recentActivity(today){
  const {el}=UI,{habits,tasks,sessions}=Store.data;
  const yesterday=Habits.shift(today,-1), days=new Map();
  function add(date,type,title,description){
    if(!date||date>today)return;
    if(!days.has(date))days.set(date,{study:[],tasks:[],habits:[]});
    const bucket=days.get(date)[type];
    if(bucket.length<5)bucket.push({type,title,description});
  }
  for(let i=sessions.length-1;i>=0;i--){
    const s=sessions[i];
    add(s.date,'study',s.subject,'Study · '+s.minutes+' min');
  }
  for(const task of tasks)if(task.done)add(task.doneAt,'tasks',task.title,'Task completed');
  for(const habit of habits)for(const date of Object.keys(habit.log)){
    if(habit.log[date])add(date,'habits',habit.name,'Habit completed');
  }
  // Dates have no time of day. Rotate through categories within tied dates.
  const entries=[];
  for(const date of [...days.keys()].sort().reverse()){
    const label=date===today?'Today':date===yesterday?'Yesterday':
      Habits.date(date).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
    const groups=Object.values(days.get(date));
    for(let i=0;i<5&&entries.length<5;i++){
      for(const group of groups){
        if(!group[i]||entries.length===5)continue;
        const {type,title,description}=group[i];
        entries.push(el('li',{class:'recent-item recent-'+type},
          el('div',{class:'recent-icon','aria-hidden':true},UI.icon(type==='habits'?'sprout':type)),
          el('div',{class:'recent-copy'},el('strong',{},title),el('small',{},description)),
          el('time',{datetime:date},label)));
      }
    }
    if(entries.length===5)break;
  }
  return el('section',{class:'card full recent-card'},el('h2',{},'Recent activity'),
    entries.length?el('ul',{},entries):el('p',{},'Complete a habit or task, or log a study session to see it here.'));
}
function weeklyActivity(habits,today){
  const {el}=UI;
  const days=Array.from({length:7},(_,i)=>{
    const key=Habits.shift(today,i-6);
    const count=habits.reduce((sum,h)=>sum+Number(!!h.log[key]),0);
    const date=Habits.date(key);
    const label=date.toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short'});
    return {count,short:date.toLocaleDateString('en-IN',{weekday:'short'}),detail:label+' · '+(count===1?'1 habit completed':count+' habits completed')};
  });
  const peak=Math.max(1,...days.map(d=>d.count));
  let selected=6;
  const info=el('div',{class:'week-info',role:'status'},days[selected].detail);
  function pick(i){
    selected=i;
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
    info.textContent=days[i].detail;
  }
  const buttons=days.map((d,i)=>el('button',{
    class:'week-day',type:'button','aria-label':d.detail,'aria-current':i===6?'date':false,
    'aria-pressed':String(i===6),title:d.detail,
    onpointerenter:e=>{if(e.pointerType==='mouse')info.textContent=d.detail;},
    onpointerleave:()=>{info.textContent=days[selected].detail;},
    onfocus:()=>pick(i),onclick:()=>pick(i)
  },el('span',{class:'week-track'},el('i',{style:'height:'+(100*d.count/peak)+'%'})),
    el('span',{},d.short)));
  return el('section',{class:'card weekly-activity','aria-label':'Weekly activity'},
    el('h2',{},'Weekly activity'),el('small',{},'Habits completed · Last 7 days'),
    el('div',{class:'week-plot'},buttons),info);
}
function consistencyCard(habits,today){
  const {el}=UI, first=Habits.shift(Habits.monday(today),-37*7);
  const totals=new Map();
  for(const h of habits)for(const d of Object.keys(h.log)){
    if(d>=first&&d<=today&&h.log[d])totals.set(d,(totals.get(d)||0)+1);
  }
  const dates=new Intl.DateTimeFormat('en-IN',{weekday:'short',day:'numeric',month:'short',year:'numeric'});
  const months=new Intl.DateTimeFormat('en-IN',{month:'short'});
  const grid=el('div',{class:'heat-grid'}),cells=[];
  const panel=el('div',{class:'heat-window'},grid);
  const info=el('span',{class:'heat-info',role:'status'});
  let active;
  function select(cell){
    if(active)active.tabIndex=-1;
    active=cell;
    cell.tabIndex=0;
    info.textContent=cell.getAttribute('aria-label');
  }
  let lastMonth=-1;
  for(let i=0;i<266;i++){
    const day=Habits.shift(first,i), date=Habits.date(day);
    if(i%7===0){
      const changed=date.getMonth()!==lastMonth;
      grid.append(el('span',{class:'heat-month','aria-hidden':true},changed&&i<259?months.format(date):''));
      lastMonth=date.getMonth();
    }
    if(day>today){grid.append(el('span',{'aria-hidden':true}));continue;}
    const count=totals.get(day)||0;
    const label=dates.format(date)+' · '+(count?count+' habit'+(count===1?'':'s')+' completed':'No entries');
    const cell=el('button',{type:'button',class:'heat-cell tone-'+Math.min(count,4),
      title:label,'aria-label':label,'aria-current':day===today?'date':false,tabindex:-1,
      onfocus:()=>select(cell),onclick:()=>select(cell),
      onpointerenter:e=>{if(e.pointerType==='mouse')info.textContent=cell.title;},
      onpointerleave:()=>{info.textContent=active.getAttribute('aria-label');},
      onkeydown:e=>{
        const dest={ArrowLeft:i-7,ArrowRight:i+7,ArrowUp:i-1,ArrowDown:i+1,Home:0,End:cells.length-1}[e.key];
        if(typeof dest!=='number')return;
        e.preventDefault();
        const target=cells[Math.max(0,Math.min(cells.length-1,dest))];
        target.focus({preventScroll:true});
        target.scrollIntoView({block:'nearest',inline:'nearest'});
      }});
    cells.push(cell);
    grid.append(cell);
  }
  select(cells[cells.length-1]);
  const previous=document.querySelector('.heat-window');
  const left=previous&&previous.scrollLeft+previous.clientWidth<previous.scrollWidth-2?previous.scrollLeft:null;
  requestAnimationFrame(()=>{if(panel.isConnected)panel.scrollLeft=left??panel.scrollWidth;});
  const legend=el('div',{class:'heat-legend','aria-label':'Daily habit completions'},[0,1,2,3,4].map(n=>
    el('span',{},el('i',{class:'tone-'+n,'aria-hidden':true}),n===4?'4+':String(n))));
  return el('section',{class:'card full heat-card','aria-label':'Habit consistency'},
    el('div',{class:'heat-head'},el('h2',{},'Consistency'),el('span',{},'38 weeks')),
    el('div',{class:'heat-body'},el('div',{class:'heat-days','aria-hidden':true},
      ['','Mon','','Wed','','Fri','','Sun'].map(s=>el('span',{},s))),panel),
    el('div',{class:'heat-foot'},info,legend));
}
function balanceRings(){
  const {el}=UI, latest=Balance.latest(), ratings=latest?.[1]||{};
  const groups=[['Body','Health','Fitness'],['Mind','Study','Growth'],['Life','Relationships','Recreation']];
  function score(keys){
    const values=keys.map(k=>ratings[k]).filter(v=>Number.isInteger(v)&&v>=1&&v<=10);
    return values.length?Math.round(10*values.reduce((a,b)=>a+b,0)/values.length):null;
  }
  const total=score(Habits.categories);
  const svg=tag=>document.createElementNS('http://www.w3.org/2000/svg',tag);
  const art=svg('svg');
  art.setAttribute('viewBox','0 0 220 220');
  art.setAttribute('aria-hidden','true');
  const rows=groups.map(([name,...areas],i)=>{
    const value=score(areas), key=name.toLowerCase();
    function circle(cls){
      const c=svg('circle');
      for(const [a,v] of Object.entries({cx:110,cy:110,r:100-i*19,pathLength:100,class:key+' '+cls,transform:'rotate(-90 110 110)'}))c.setAttribute(a,v);
      art.append(c);
      return c;
    }
    circle('ring-track');
    if(value!==null){
      const arc=circle('ring-value');
      arc.setAttribute('stroke-dasharray','100 100');
      arc.setAttribute('stroke-dashoffset',100-value);
    }
    return el('div',{class:'ring-row '+key},el('strong',{},name),
      el('b',{},value===null?'Unrated':value+'%'),el('small',{},areas.join(' + ')));
  });
  return el('section',{class:'card wide ring-card','aria-label':'Life balance'},
    el('div',{class:'ring-heading'},el('h2',{},'Life balance'),
      el('a',{href:'#balance',class:'home-link'},latest?'View ratings':'Rate your life areas')),
    el('div',{class:'ring-layout'},
      el('div',{class:'ring-chart'},art,el('strong',{'aria-label':total===null?'No ratings':'Overall '+total+'%'},total===null?'–':total+'%')),
      el('div',{class:'ring-key'},rows,el('small',{},latest?'Rated '+Habits.date(latest[0]).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}):'Save your first rating to fill the rings.'))));
}
function waterCard(day){
  const {el}=UI, goal=8, sleep=Store.data.days[day]?.sleep;
  const art=document.createElementNS('http://www.w3.org/2000/svg','svg');
  art.setAttribute('viewBox','0 0 180 196');
  art.setAttribute('class','water-art');
  art.setAttribute('aria-hidden','true');
  art.innerHTML=`<defs>
    <linearGradient id="water-wall"><stop stop-color="#d8f6ff" stop-opacity=".65"/><stop offset=".18" stop-color="#a9d7ff" stop-opacity=".12"/><stop offset=".74" stop-color="#eafaff" stop-opacity=".05"/><stop offset="1" stop-color="#cbf3ff" stop-opacity=".6"/></linearGradient>
    <linearGradient id="water-depth" x2="0" y2="1"><stop stop-color="#74efff"/><stop offset=".45" stop-color="#42b4f2"/><stop offset="1" stop-color="#5869de"/></linearGradient>
    <clipPath id="water-inside"><path d="M31 26L47 164Q90 182 133 164L149 26Z"/></clipPath>
  </defs>
  <ellipse cx="90" cy="180" rx="66" ry="8" fill="#172e52" opacity=".28"/>
  <path d="M25 20Q90 0 155 20L138 173Q90 193 42 173Z" fill="url(#water-wall)" stroke="#c9ebff" stroke-width="2"/>
  <g clip-path="url(#water-inside)">
    <g class="water-height"><g class="water-wave">
      <path fill="#9feaff" d="M0 0q30 -10 60 0t60 0t60 0t60 0t60 0t60 0v180H0Z"/>
      <path fill="url(#water-depth)" d="M0 4q30 11 60 0t60 0t60 0t60 0t60 0t60 0v180H0Z"/>
      <g fill="#e3fcff" opacity=".65"><circle cx="74" cy="17" r="2.5"/><circle cx="126" cy="31" r="4"/><circle cx="117" cy="43" r="2"/><circle cx="186" cy="22" r="3"/></g>
    </g></g>
  </g>
  <ellipse cx="90" cy="20" rx="65" ry="10" stroke="#e7faff" stroke-width="2" fill="#dcf8ff" fill-opacity=".13"/>
  <path d="M39 40L50 133M52 144l1 9M141 42l-4 31" fill="none" stroke="#fff" stroke-opacity=".65" stroke-width="4" stroke-linecap="round"/>`;
  const percent=el('strong',{class:'water-percent','aria-hidden':true});
  const label=el('div',{class:'water-count',role:'status'});
  const button=(delta,title)=>el('button',{type:'button','aria-label':title,onclick:()=>change(delta)},delta>0?'+':'−');
  const minus=button(-1,'Remove one glass'),plus=button(1,'Add one glass');
  const card=el('section',{class:'card water-card','aria-label':'Water today'},
    el('h2',{},'Water',percent),art,label,el('div',{class:'water-buttons'},minus,plus),
    el('div',{class:'water-foot'},el('span',{},'Sleep: '+(sleep===0?0:sleep||'–')+' h'),el('a',{href:'#health',class:'home-link'},'Log health')));
  function paint(){
    const n=Store.data.days[day]?.water||0;
    const pct=Math.round(n/goal*100);
    percent.textContent=pct+'%';
    label.textContent=n+' / '+goal+' glasses';
    label.setAttribute('aria-label',n+' glasses today, target '+goal+', '+pct+' percent');
    card.classList.toggle('water-met',n>=goal);
    art.querySelector('.water-height').style.transform='translateY('+(n?170-132*Math.min(n/goal,1):185)+'px)';
    minus.disabled=!n||!!Store.error;
    plus.disabled=n>=Number.MAX_SAFE_INTEGER||!!Store.error;
  }
  function change(delta){
    const key=Store.today();
    if(Store.error)return;
    const record=Store.data.days[key]||{}, next=(record.water||0)+delta;
    if(next<0||!Number.isSafeInteger(next)){UI.render();return;}
    Store.data.days[key]={...record,water:next};
    if(!Store.save()||key!==day){UI.render();return;}
    paint();
    if(minus.disabled&&delta<0)plus.focus({preventScroll:true});
  }
  paint();
  return card;
}
function forestCard(habits,day){
  const {el}=UI, xp=Habits.totalXP(habits,day), step=200;
  const level=1+Math.floor(xp/step), progress=xp%step;
  const today=20*habits.filter(h=>h.log[day]).length;
  const growth=1-Math.exp(-xp/480);
  const scale=(.46+.54*growth).toFixed(3);
  const art=document.createElementNS('http://www.w3.org/2000/svg','svg');
  art.setAttribute('viewBox','0 0 360 246');
  art.setAttribute('aria-hidden','true');
  art.setAttribute('class','orchard');
  // Fixed coordinates keep every branch in place across refreshes.
  const tips=[[172,52],[126,78],[214,68],[92,121],[264,117],[144,46],[228,39],[75,77],[284,81],[188,30],[47,116],[305,120],[108,43],[253,61],[55,154],[296,160],[152,101],[222,114]];
  const count=3+Math.round(15*growth);
  let branches='',leaves='',flowers='';
  tips.slice(0,count).forEach(([x,y],i)=>{
    const left=x<180, start=left?172:181;
    branches+='<path d="M'+start+' 162 Q'+(left?158:196)+' '+(y-12)+' '+x+' '+y+'" fill="none" stroke="#916451" stroke-width="'+(i<5?7:4)+'"/>';
    leaves+='<use href="#forest-spray" transform="translate('+x+' '+y+') rotate('+(left?28:-28)+')"/>';
    if(i<Math.ceil(xp/40))flowers+='<use href="#forest-bloom" transform="translate('+x+' '+(y-5)+') rotate('+(i*47)+')"/>';
  });
  // Artwork contains only constants and numeric growth values.
  art.innerHTML=`<defs>
    <linearGradient id="forest-bark"><stop stop-color="#68474a"/><stop offset=".68" stop-color="#a36f59"/><stop offset="1" stop-color="#d19c75"/></linearGradient>
    <path id="forest-leaf" d="M0 0Q-18 -3 -9 -24Q8 -19 0 0"/>
    <g id="forest-spray">
      <ellipse rx="28" ry="18" fill="#386e61"/>
      <use href="#forest-leaf" fill="#619f78" transform="translate(-13 2) rotate(-60)"/>
      <use href="#forest-leaf" fill="#8abc87" transform="translate(-5 2) rotate(-22)"/>
      <use href="#forest-leaf" fill="#b1d79b" transform="translate(6 0) rotate(45)"/>
      <use href="#forest-leaf" fill="#79ad73" transform="translate(13 3) rotate(89)"/>
      <use href="#forest-leaf" fill="#88c596" transform="translate(-9 6) rotate(-116)"/>
      <use href="#forest-leaf" fill="#549975" transform="translate(1 7) rotate(165)"/>
      <use href="#forest-leaf" fill="#a5d59e" transform="translate(15 7) rotate(137)"/>
    </g>
    <g id="forest-floret" fill="#ffc1d1"><circle cy="-5" r="5"/><circle cx="5" cy="-1" r="5" fill="#ffe5df"/><circle cx="3" cy="5" r="5"/><circle cx="-4" cy="4" r="5" fill="#f599b6"/><circle cx="-5" cy="-2" r="5"/><circle r="2.6" fill="#fff1ac"/></g>
    <g id="forest-bloom"><use href="#forest-floret" transform="translate(-10 6) scale(.7)"/><use href="#forest-floret" transform="translate(10 -6) scale(.8)"/><use href="#forest-floret"/></g>
  </defs>
  <path fill="#669d85" opacity=".68" d="M9 226Q94 170 229 213Q281 180 351 226Q186 252 9 226"/>
  <path fill="#92bf85" d="M24 228Q170 180 339 228Q182 242 24 228"/>
  <ellipse cx="181" cy="221" rx="57" ry="6" fill="#365f56" opacity=".42"/>
  <g transform="translate(180 221) scale(${scale}) translate(-180 -221)">
    ${branches}
    <path d="M150 222Q174 211 166 151L142 93Q173 122 179 144Q188 113 211 94Q182 141 189 194Q189 215 211 222L180 218Z" fill="url(#forest-bark)"/>
    <path d="M173 208Q182 174 173 150" stroke="#654348" fill="none" stroke-width="2"/>
    <g class="forest-crown">${leaves}${flowers}</g>
  </g>`;
  return el('section',{class:'card forest-card','aria-labelledby':'forest-title'},
    el('h2',{id:'forest-title'},'Forest'),
    el('div',{class:'forest-line'},el('strong',{},'Level '+level),el('span',{},(step-progress)+' XP to level '+(level+1))),
    art,
    el('progress',{max:step,value:progress,'aria-label':'XP toward next forest level'}),
    el('div',{class:'forest-line'},el('span',{},progress+' / '+step+' XP'),el('strong',{},today+' XP today')));
}
function growHero(art,due,day){
  const fraction=due.length?due.filter(h=>h.log[day]).length/due.length:0;
  art.querySelectorAll('.hero-flower').forEach((node,i)=>{
    const scale=.38+.62*Math.max(0,Math.min(1,fraction*4-i));
    node.style.transform='scale('+scale+')';
    node.style.opacity=.42+.58*scale;
  });
  return art;
}
function bestStreak(habits,today){
  const best = [null,null];
  for (const h of habits) {
    const i = h.target ? 1 : 0;
    best[i]=Math.max(best[i] || 0,Habits.current(h,today));
  }
  return best.map((n,i)=>n===null?'':n+' '+(i?'week':'day')+(n===1?'':'s')).filter(Boolean).join(' / ') || '–';
}
function miniGarden(habits,due,day){
  const {el}=UI;
  const done=due.filter(h=>h.log[day]).length;
  const xp=Habits.totalXP(habits,day).toLocaleString('en-IN');
  function toggle(h,i){
    if(day!==Store.today() || Store.error){UI.render();return;}
    const wasDone=!!h.log[day];
    if(!habits.includes(h))return;
    if(wasDone)delete h.log[day];else h.log[day]=true;
    if(!Store.save()){UI.render();return;}
    const saved=Store.data.habits.find(item=>item.id===h.id);
    const row=document.querySelectorAll('.mini-plant')[i];
    if(!saved || !row || !!saved.log[day]===wasDone)return;
    const find=selector=>document.querySelector('#view '+selector);
    const completed=due.filter(item=>item.log[day]).length;
    const points=Habits.totalXP(habits,day).toLocaleString('en-IN');
    const heading=find('.mini-heading strong');
    heading.textContent=points+' XP';
    heading.setAttribute('aria-label',points+' total habit XP');
    find('.mini-progress span').textContent=completed+' of '+due.length+' today';
    find('.mini-progress progress').value=completed;
    const summary=find('.summary[href="#habits"]');
    summary.replaceChildren(UI.icon('habits'),completed+' of '+due.length+' habits');
    find('.kpi.flame .big').textContent=bestStreak(habits,day);
    growHero(find('.dusk-art'),due,day);
    row.classList.toggle('grown',!wasDone);
    row.querySelector('.botanical').replaceWith(Habits.miniFlower(h,day,i));
    if(h.target)row.querySelector('small').textContent=Habits.count(h,Habits.monday(day))+'/'+h.target+' this week';
    find('.forest-card').replaceWith(forestCard(habits,day));
    find('.weekly-activity').replaceWith(weeklyActivity(habits,day));
    find('.recent-card').replaceWith(recentActivity(day));
    const heat=find('.heat-cell[aria-current=date]');
    const count=habits.filter(item=>item.log[day]).length;
    const label=heat.title.split(' · ')[0]+' · '+(count?count+' habit'+(count===1?'':'s')+' completed':'No entries');
    heat.title=label;
    heat.setAttribute('aria-label',label);
    heat.className='heat-cell tone-'+Math.min(count,4);
    if(heat.tabIndex===0)find('.heat-info').textContent=label;
    row.querySelector('.xp-note')?.remove();
    const note=el('span',{class:'xp-note',role:'status'},wasDone?'−20 XP':'+20 XP');
    row.append(note);
    setTimeout(()=>note.remove(),900);
    const art=row.querySelector('.botanical');
    if(art.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches){
      art.animate([{transform:wasDone?'scale(1.1)':'scale(.65)'},{transform:'scale(1)'}],{duration:260,easing:'ease-out'});
    }
  }
  return el('section',{class:'card wide green mini-garden'},
    el('div',{class:'mini-heading'},el('h2',{},el('a',{href:'#habits'},"Today's habits")),
      el('strong',{'aria-label':xp+' total habit XP'},xp+' XP')),
    due.length ? [
      el('div',{class:'mini-progress'},el('span',{},done+' of '+due.length+' today'),
        el('progress',{max:due.length,value:done,'aria-label':'Habits completed today'})),
      el('div',{class:'mini-beds'},due.map((h,i)=>
        el('label',{class:'mini-plant'+(h.log[day]?' grown':'')},
          el('input',{type:'checkbox','data-tick':'habit:'+h.id,checked:!!h.log[day],onchange:()=>toggle(h,i)}),
          el('span',{},h.name,h.target?el('small',{},Habits.count(h,Habits.monday(day))+'/'+h.target+' this week'):[]),
          Habits.miniFlower(h,day,i))))
    ] : el('a',{href:'#habits',class:'home-link'},habits.length?'Nothing scheduled today':'Add your first habit'));
}
let prioritiesExpanded = false;
const priorityRank = { High: 0, Medium: 1, Low: 2 };
const priorityOf = task => task.priority ?? 'Medium';
const byPriority = (a,b) => priorityRank[priorityOf(a)] - priorityRank[priorityOf(b)];

UI.page('home', 'Home', () => {
  const { el } = UI, { settings, tasks, habits, topics } = Store.data, today = Store.today();
  function card(title,cls,...children) {
    const symbol = {'Upcoming tasks':'calendar','Study':'study','Health today':'health'}[title];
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

  const items = [...list].sort((a, b) => a.done - b.done || byPriority(a,b)).map(t =>
    el('li', { class: t.done ? 'done' : '' },
      el('input', { type: 'checkbox', 'data-tick':'task:'+t.id, checked: t.done, disabled:!canUndoTask(t), 'aria-label': 'Done: ' + taskLabel(t), onchange: () => { toggleTask(t,today); commit(); } }),
      el('span', {}, taskLabel(t)), el('small', { class: 'priority', 'data-level':priorityOf(t) }, priorityOf(t)),
      el('button', { 'aria-label': 'Delete ' + t.title, onclick: () => { if (confirm('Delete "'+t.title+'"?')) { tasks.splice(tasks.indexOf(t), 1); commit(); } } }, '✕')));

  const due = habits.filter(h => Habits.due(h, today) && Habits.start(h)<=today);
  const next = tasks.filter(t => !t.done && t.date > today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5);
  const minimal=settings.minimumDay===today;
  const toggle=el('button',{class:'day-switch','aria-pressed':String(minimal),onclick:()=>{
    if(form.dirty && !confirm('Discard the unfinished task?'))return;
    form.dirty=false;
    if(!minimal){settings.minimumTask='';settings.minimumHabit='';}
    settings.minimumDay=minimal?'':today;
    Store.save(); UI.render();
  }},minimal?'Full dashboard':'Minimum day');
  if(minimal){
    const task=list.find(t=>t.id===settings.minimumTask) ||
      list.filter(t=>!t.done).sort(byPriority)[0] || list[0];
    const habit=due.find(h=>h.id===settings.minimumHabit) || due.find(h=>!h.log[today]) || due[0];
    const row=(name,checked,change,disabled=false)=>el('label',{class:'small-step'},
      el('input',{type:'checkbox',checked,disabled,onchange:()=>{change();commit();}}),name);
    const studied=Store.data.sessions.some(s=>s.date===today);
    return [el('header',{class:'row ends'},el('h1',{},'Minimum day'),toggle),
      el('div',{class:'grid minimum-grid'},focusCard(today),
        card('One task','',task?row(taskLabel(task),task.done,()=>{
          toggleTask(task,today);
          settings.minimumTask=task.lastOccurrence || task.seriesId || task.id;
        },!canUndoTask(task)):form),
        card('One habit','',habit?row(habit.name,!!habit.log[today],()=>{
          settings.minimumHabit=habit.id;
          if(habit.log[today])delete habit.log[today];else habit.log[today]=true;
        }):el('p',{},'No habits due today.')),
        el('p',{class:'card full gentle',role:'status'},studied&&(!task||task.done)&&(!habit||habit.log[today])?
          'Enough for today. Take a moment for yourself.':'Even two minutes count today.'))];
  }
  const streak=bestStreak(habits,today);
  const percent=list.length ? Math.round(done/list.length*100) : 0;
  const kpi=(label,value,key)=>el('section',{class:'card kpi '+key},
    key==='completion' ? el('i',{'aria-hidden':true,style:'--done:'+percent+'%'}) : UI.icon(key),
    el('div',{},el('div',{class:'big'},value),el('div',{},label)));
  const pill=(key,text)=>el('a',{class:'card summary',href:'#'+key},UI.icon(key),text);
  return [
    el('header',{class:'twilight'},
      el('section',{class:'card greeting'},growHero(landscape(),due,today),
        el('h1',{},hello+(settings.name?', '+settings.name:'')),
        el('p',{},new Date().toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long',year:'numeric'}))),
      el('div',{class:'status-stack'},
        el('p',{class:'card vision'},settings.vision?'“'+settings.vision+'”':'Add your vision line in Settings.'),
        toggle, pill('tasks',list.length?done+' of '+list.length+' tasks done':'No tasks due'),
        pill('habits',due.length?due.filter(h=>h.log[today]).length+' of '+due.length+' habits':'No habits due'))),
    el('div',{class:'grid'},
      focusCard(today),
      energyCard(today),
      kpi('Completed today',list.length?percent+'%':'–','completion'),
      kpi('Tasks done',done+' of '+list.length,'tasks'),
      kpi('Best current streak',streak,'flame'),
      kpi('Study, 7 days',Study.minutes(today)<6?Study.minutes(today)+' min':(Study.minutes(today)/60).toFixed(1)+' h','study'),
      card('Today’s priorities', 'wide day-plan', form,
        items.length ? el('ul', {id:'today-list',class:prioritiesExpanded?'expanded':''}, items)
          : el('p', { class: 'muted' }, 'No tasks yet. Add your first one above.'),
        items.length>3 ? el('button',{type:'button',class:'priority-toggle',
          'aria-controls':'today-list','aria-expanded':String(prioritiesExpanded),
          onclick:e=>{
            prioritiesExpanded=!prioritiesExpanded;
            document.getElementById('today-list').classList.toggle('expanded',prioritiesExpanded);
            e.currentTarget.setAttribute('aria-expanded',String(prioritiesExpanded));
            e.currentTarget.textContent=prioritiesExpanded?'Show fewer tasks':'Show all '+items.length+' tasks';
          }},prioritiesExpanded?'Show fewer tasks':'Show all '+items.length+' tasks') : []),

      miniGarden(habits,due,today),
      forestCard(habits,today),
      breatheCard(),
      card('Upcoming tasks', 'later-list', next.length ? el('ul', {}, next.map(t => el('li', {}, el('span', {}, t.title), el('small', {}, UI.shortDate(t.date)))))
        : el('a', { href: '#tasks', style: 'color:inherit' }, 'Plan a task')), card('Study', 'orange', el('div', { class: 'big' }, topics.filter(t => t.next && t.next <= today).length),
        el('p', {}, 'revisions due'), el('a', { href: '#study', class: 'home-link' }, 'Open Study')),
      waterCard(today),
      card('Goals', 'goal-list', Store.data.goals.length ? el('ul', {}, Store.data.goals.slice(0, 4).map(g => el('li', {}, el('span', {}, g.title),
        el('progress', { 'aria-label':'Milestones completed for '+g.title, max: g.milestones.length || 1, value: g.milestones.filter(m => m.done).length })))) : el('a', { href: '#goals', style: 'color:inherit' }, 'Set a goal')),
      countdownCard(today),
      recentActivity(today),
      balanceRings(),
      weeklyActivity(habits,today),
      consistencyCard(habits,today))
  ];
});





