const Store = (() => {
  const KEY = 'lifeos:v1';
  const blank = () => ({ version: 1, settings: { name: '', vision: '', theme: 'dark' }, tasks: [], habits: [], topics: [], sessions: [], days: {}, workouts: [], meals: [], goals: [], balance: {} });
  let data = blank(), error = '';

  function clean(d) {
    if (!d || d.version !== 1 || !Array.isArray(d.tasks) || typeof d.settings !== 'object' || !d.settings ||
        !d.tasks.every(t => t && typeof t.title === 'string' && typeof t.id === 'string' && (t.date === undefined || typeof t.date === 'string')))
      throw new Error('Not a valid Life OS backup');
    if (d.habits !== undefined && !(Array.isArray(d.habits) && d.habits.every(h => h && typeof h.id === 'string' && typeof h.name === 'string' &&
        typeof h.created === 'string' && h.log && typeof h.log === 'object' && /^\d{4}-\d{2}-\d{2}$/.test(h.created) && (h.days === undefined || Array.isArray(h.days)))))
      throw new Error('Habit data in this file is damaged');
    const rows = (list, keys) => list === undefined || (Array.isArray(list) && list.every(x => x && keys.every(k => typeof x[k] === 'string')));
    if (!rows(d.topics, ['id', 'subject', 'name']) || !rows(d.sessions, ['id', 'subject', 'date']))
      throw new Error('Study data in this file is damaged');
    if (!rows(d.workouts, ['id', 'date', 'type']) || !rows(d.meals, ['id', 'date', 'text']) || !rows(d.goals, ['id', 'title']) ||
        !(d.goals || []).every(g => Array.isArray(g.milestones)) || (d.days !== undefined && (!d.days || typeof d.days !== 'object' || !Object.values(d.days).every(Boolean))))
      throw new Error('Health or goal data in this file is damaged');
    if (d.balance !== undefined && (!d.balance || typeof d.balance !== 'object' || !Object.values(d.balance).every(Boolean)))
      throw new Error('Life balance data in this file is damaged');
    return { ...blank(), ...d, settings: { ...blank().settings, ...d.settings } };
  }
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) data = clean(JSON.parse(raw));
  } catch (e) {
    error = 'Saved data could not be read. Saving is paused so nothing gets overwritten. Import a backup or reset in Settings.';
  }
  function write(next) {
    try { localStorage.setItem(KEY, JSON.stringify(next)); return true; }
    catch (e) { alert('Could not save. Browser storage may be full or blocked.'); return false; }
  }
  return {
    get data() { return data; },
    get error() { return error; },
    save() { if (!error) write(data); },
    replace(obj) { const next = clean(obj); if (write(next)) { data = next; error = ''; } },
    reset() { this.replace(blank()); },
    today(d = new Date()) {
      return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-');
    },
    id: () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
  };
})();
