const Store = (() => {
  const KEY = 'lifeos:v1';
  const blank = () => ({ version: 1, settings: { name: '', vision: '', theme: 'dark' }, tasks: [], habits: [], topics: [], sessions: [], days: {}, workouts: [], meals: [], goals: [], countdowns: [], balance: {} });
  let data, error, warning = '', raw, snapshot;
  const collections = ['tasks','habits','topics','sessions','workouts','meals','goals','countdowns'];
  const object = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  const string = x => typeof x === 'string';
  const text = x => string(x) && x.trim().length > 0;
  const range = (x, min, max) => Number.isInteger(x) && x >= min && x <= max;
  const optional = (x, fn) => x === undefined || fn(x);
  const bool = x => typeof x === 'boolean';
  function today(d = new Date()) {
    return [d.getFullYear(), d.getMonth()+1, d.getDate()].map(n => String(n).padStart(2,'0')).join('-');
  }
  function date(x) {
    return string(x) && /^[1-9]\d{3}-\d\d-\d\d$/.test(x) && today(new Date(x+'T12:00:00')) === x;
  }
  const maybeDate = x => x === '' || x === undefined || date(x);
  function check(ok, where) {
    if (!ok) throw Error('Invalid Life OS data: ' + where);
  }
  function clean(d, importing=false) {
    check(object(d) && d.version === 1 && object(d.settings) && Array.isArray(d.tasks), 'version, settings or tasks');
    const s = d.settings;
    check(optional(s.name,string) && optional(s.vision,string) && optional(s.theme,x=>['dark','light'].includes(x)), 'preferences');
    check(optional(s.minimumDay,maybeDate)&&optional(s.minimumTask,string)&&optional(s.minimumHabit,string),'minimum day');
    const out = {...blank(), ...d, settings:{...blank().settings,...s}};
    if (out.focusTimer !== undefined) {
      const f = out.focusTimer;
      check(object(f) && text(f.id) && text(f.subject) && string(f.name) &&
        string(f.topicId) && [2,20].includes(f.minutes) &&
        range(f.started,1,253402300799999) && date(f.day) &&
        Array.isArray(out.sessions) && !out.sessions.some(s=>s?.id===f.id), 'study timer');
      if (importing) { // Clock correction on startup is handled by read().
        check(f.started<=Date.now() && Math.abs(Date.parse(f.day+'T12:00:00Z')-f.started)<=26*3600000,
          'timer starts in the future or has an inconsistent date');
      }
    }
    for (const key of collections) {
      const ids = new Set();
      check(Array.isArray(out[key]), key);
      out[key].forEach((r,i) => {
        const label = key + ' row ' + (i+1);
        check(object(r) && text(r.id) && !ids.has(r.id), label+' (missing or duplicate ID)');
        ids.add(r.id);
        switch(key) {
          case 'countdowns':
            check(text(r.name) && r.name.length<=100 && date(r.created) && date(r.date) && r.created<=r.date,label);
            break;
          case 'tasks':
            check(optional(r.frequency,x=>['Daily','Weekly','Monthly'].includes(x) && date(r.date)) &&
              optional(r.monthDay,x=>range(x,1,31)) && optional(r.seriesId,text) && optional(r.lastOccurrence,text) && optional(r.previousOccurrence,text) &&
              text(r.title) && maybeDate(r.date) && maybeDate(r.doneAt) && optional(r.done,bool) &&
              optional(r.category,string) && optional(r.priority,x=>['High','Medium','Low'].includes(x)),label);
            break;
          case 'habits':
            if(importing) check(date(r.created) && r.created<=today() && object(r.log) &&
              Object.keys(r.log).every(k=>k<=today()),label+' (future habit date)');
            check(text(r.name) && optional(r.category,string) && date(r.created) && object(r.log) &&
              Object.entries(r.log).every(([k,v])=>date(k) && bool(v)) &&
              optional(r.target,x=>range(x,0,7)) && optional(r.days,a=>Array.isArray(a) && a.length &&
                new Set(a).size===a.length && a.every(x=>range(x,0,6))),label);
            break;
          case 'topics':
            check(text(r.subject) && text(r.name) && maybeDate(r.studied) && maybeDate(r.next) &&
              (r.studied ? (r.next ? r.next>r.studied && range(r.step,0,4) : r.step===5) : !r.next && !r.step),label);
            break;
          case 'sessions':
            check(text(r.subject) && date(r.date) && range(r.minutes,1,720) && optional(r.topicId,string),label+' (subject, date, minutes or topic)');
            break;
          case 'workouts':
            check(text(r.type) && date(r.date) && range(r.minutes,1,600),label);
            break;
          case 'meals':
            check(text(r.text) && date(r.date) && optional(r.meal,string),label);
            break;
          case 'goals':
            check(text(r.title) && optional(r.category,string) && optional(r.term,string) &&
              Array.isArray(r.milestones) && r.milestones.every(m=>object(m) && text(m.name) && bool(m.done)),label);
        }
      });
    }
    check(object(out.days) && object(out.balance),'daily logs');
    for (const [k,r] of Object.entries(out.days)) {
      check(date(k) && object(r) && optional(r.note,string) &&
        optional(r.water,x=>range(x,0,Number.MAX_SAFE_INTEGER)) &&
        optional(r.sleep,x=>x==='' || (Number.isFinite(x) && range(x*4,0,96))) &&
        optional(r.energy,x=>x==='' || range(x,1,10)) &&
        optional(r.energyPercent,x=>range(x,0,100)) &&
        optional(r.recovery,x=>x==='' || range(x,1,5)), 'health on '+k);
    }
    for (const [k,r] of Object.entries(out.balance)) {
      check(date(k) && object(r) && Object.keys(r).every(c=>['Health','Study','Fitness','Growth','Relationships','Recreation'].includes(c)) && Object.values(r).some(Boolean) &&
        Object.values(r).every(x=>range(x,0,10)), 'ratings on '+k);
    }
    return out;
  }
  function inspect(obj) {
    const next = clean(obj,true);
    const missing=[], empty=[], counts=[];
    for (const key of [...collections,'days','balance']) {
      const before=Object.keys(data[key]).length, after=Object.keys(next[key]).length;
      if (!(key in obj)) { if(key!=='countdowns'||before) missing.push(key); }
      else if (before && !after) empty.push(key);
      counts.push(key+': '+before+' -> '+after);
    }
    for (const key of ['name','vision','theme']) {
      if (!(key in obj.settings) && data.settings[key]!==blank().settings[key]) missing.push('settings.'+key);
    }
    if (data.focusTimer && !next.focusTimer) empty.push('active timer');
    return {next,missing,empty,counts};
  }
  function read() {
    error = warning = '';
    raw = undefined;
    try {
      raw = localStorage.getItem(KEY);
      data = raw === null ? blank() : clean(JSON.parse(raw));
      if (data.focusTimer?.started>Date.now()) {
        data.focusTimer={...data.focusTimer,started:Date.now(),day:today()};
        warning='Clock changed. Timer restarted without logging any minutes.';
      }
    } catch (e) {
      data = blank();
      error = 'Saving paused. '+(raw === undefined ? 'Browser storage is unavailable.' :
        'Saved data could not be loaded. Export the original in Settings before restoring a backup. '+e.message);
    }
    snapshot = JSON.stringify(data);
  }
  read();
  const recoveryKey=KEY+':recovery';
  function checkpoint(){
    if(raw==null) return;
    if(localStorage.getItem(KEY)!==raw) throw Error('Data changed. Refresh before continuing.');
    localStorage.setItem(recoveryKey, raw);
    if(localStorage.getItem(recoveryKey)!==raw) throw Error('Recovery copy unavailable.');
  }
  function write(next,source='local') {
    try {
      const encoded = JSON.stringify(clean(next,true));
      if (raw === undefined) throw Error('Storage is unavailable.');
      if (localStorage.getItem(KEY) !== raw) return conflict();
      localStorage.setItem(KEY, encoded);
      if (localStorage.getItem(KEY)!==encoded) return conflict();
      raw = snapshot = encoded;
      data = next;
      if(typeof window!=='undefined') queueMicrotask(()=>window.dispatchEvent(new CustomEvent('life-saved',{detail:source})));
      error = warning = '';
      return true;
    } catch(e) {
      data = JSON.parse(snapshot);
      warning = 'Change not saved. '+e.message+' Check storage space or permissions and retry.';
      return false;
    }
  }
  function conflict(){
    read();
    warning='Another tab changed Life OS. The latest saved version is loaded. Check your changes before retrying.';
    return false;
  }
  return {
    get data(){ return data; },
    get error(){ return error; },
    get warning(){ return warning; },
    get original(){ return raw; },
    get key(){ return KEY; },
    read, today, clean, inspect, blank,
    energyFor(day){
      const record=data.days[day];
      // Old 1–10 ratings are a read-only fallback. Zero percent is a real rating.
      return record?.energyPercent ?? (Number.isInteger(record?.energy) ? record.energy*10 : null);
    },
    saveEnergy(day,value){
      if(error || !date(day) || day>today() || !range(value,0,100)) return false;
      if(this.energyFor(day)===value) return true;
      data.days[day]={...data.days[day],energyPercent:value};
      return this.save();
    },
    save(){
      if (error) { data = JSON.parse(snapshot); return false; }
      return write(data);
    },
    recovery(){return localStorage.getItem(recoveryKey);},
    replace(obj,source='restore'){
      const report=inspect(obj);
      if(report.missing.length) throw Error('Missing sections: '+report.missing.join(', '));
      checkpoint();
      return write(report.next,source);
    },
    reset(){
      try{ checkpoint(); return write(blank(),'reset'); }
      catch(e){ warning='Reset cancelled. '+e.message; return false; }
    },
    id(){
      let id;
      do { id = Date.now().toString(36) + Math.random().toString(36).slice(2,9); }
      while (collections.some(k=>data[k].some(r=>r.id===id)));
      return id;
    }
  };
})();

