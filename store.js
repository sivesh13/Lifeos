const Store = (() => {
  const KEY = 'lifeos:v1';
  const blank = () => ({ version: 1, settings: { name: '', vision: '', theme: 'dark' }, tasks: [], habits: [], topics: [], sessions: [], days: {}, workouts: [], meals: [], goals: [], balance: {} });
  let data, error, warning = '', raw, snapshot;
  const collections = ['tasks','habits','topics','sessions','workouts','meals','goals'];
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
  function clean(d) {
    check(object(d) && d.version === 1 && object(d.settings) && Array.isArray(d.tasks), 'version, settings or tasks');
    const s = d.settings;
    check(optional(s.name,string) && optional(s.vision,string) && optional(s.theme,x=>['dark','light'].includes(x)), 'preferences');
    const out = {...blank(), ...d, settings:{...blank().settings,...s}};
    if (out.focusTimer !== undefined) {
      const f = out.focusTimer;
      check(object(f) && text(f.id) && text(f.subject) && string(f.name) &&
        string(f.topicId) && [2,20].includes(f.minutes) &&
        range(f.started,1,253402300799999) && date(f.day) &&
        Array.isArray(out.sessions) && !out.sessions.some(s=>s?.id===f.id), 'study timer');
    }
    for (const key of collections) {
      const ids = new Set();
      check(Array.isArray(out[key]), key);
      out[key].forEach((r,i) => {
        const label = key + ' row ' + (i+1);
        check(object(r) && text(r.id) && !ids.has(r.id), label+' (missing or duplicate ID)');
        ids.add(r.id);
        switch(key) {
          case 'tasks':
            check(text(r.title) && maybeDate(r.date) && maybeDate(r.doneAt) && optional(r.done,bool) &&
              optional(r.category,string) && optional(r.priority,x=>['High','Medium','Low'].includes(x)),label);
            break;
          case 'habits':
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
            check(text(r.subject) && date(r.date) && range(r.minutes,1,720),label+' (subject, date or minutes)');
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
        optional(r.recovery,x=>x==='' || range(x,1,5)), 'health on '+k);
    }
    for (const [k,r] of Object.entries(out.balance)) {
      check(date(k) && object(r) && Object.keys(r).every(c=>['Health','Study','Fitness','Growth','Relationships','Recreation'].includes(c)) && Object.values(r).some(Boolean) &&
        Object.values(r).every(x=>range(x,0,10)), 'ratings on '+k);
    }
    return out;
  }
  function read() {
    error = warning = '';
    raw = undefined;
    try {
      raw = localStorage.getItem(KEY);
      data = raw === null ? blank() : clean(JSON.parse(raw));
    } catch (e) {
      data = blank();
      error = 'Saving paused. '+(raw === undefined ? 'Browser storage is unavailable.' :
        'Saved data could not be loaded. Export the original in Settings before restoring a backup. '+e.message);
    }
    snapshot = JSON.stringify(data);
  }
  read();
  function write(next) {
    try {
      const encoded = JSON.stringify(clean(next));
      if (raw === undefined || localStorage.getItem(KEY) !== raw)
        throw Error('Storage changed or is unavailable. Check the other tab before retrying.');
      localStorage.setItem(KEY, encoded);
      raw = snapshot = encoded;
      data = next;
      error = warning = '';
      return true;
    } catch(e) {
      data = JSON.parse(snapshot);
      warning = 'Change not saved. '+e.message+' Check storage space or permissions and retry.';
      return false;
    }
  }
  return {
    get data(){ return data; },
    get error(){ return error; },
    get warning(){ return warning; },
    get original(){ return raw; },
    get key(){ return KEY; },
    read, today, clean,
    save(){
      if (error) { data = JSON.parse(snapshot); return false; }
      return write(data);
    },
    replace(obj){ return write(clean(obj)); },
    reset(){ return write(blank()); },
    id(){
      let id;
      do { id = Date.now().toString(36) + Math.random().toString(36).slice(2,9); }
      while (collections.some(k=>data[k].some(r=>r.id===id)));
      return id;
    }
  };
})();
