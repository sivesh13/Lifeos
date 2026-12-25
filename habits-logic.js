const Habits = {
  categories: ['Health', 'Study', 'Fitness', 'Growth', 'Relationships', 'Recreation'],
  date(key) { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d, 12); },
  shift(key, n) { const d = this.date(key); d.setDate(d.getDate() + n); return Store.today(d); },
  // h.days: weekday numbers (0 = Sunday). Missing means every day.
  due(h, key) { return !h.days || h.days.includes(this.date(key).getDay()); },
  start(h) { const first = Object.keys(h.log).sort()[0]; return first && first < h.created ? first : h.created; },
  scheduled(h, today) {
    const out = [];
    for (let day = this.start(h); day <= today; day = this.shift(day, 1)) if (this.due(h, day)) out.push(day);
    return out;
  },
  // h.target: any N days a week (Monday to Sunday). Its streaks count weeks.
  monday(key) { return this.shift(key, -((this.date(key).getDay() + 6) % 7)); },
  count(h, monday) { return [0, 1, 2, 3, 4, 5, 6].filter(i => h.log[this.shift(monday, i)]).length; },
  weeks(h, today) {
    const from = this.start(h), out = [];
    for (let m = this.monday(from); m <= today; m = this.shift(m, 7)) {
      const open = Math.round((this.date(this.shift(m, 6)) - this.date(from > m ? from : m)) / 864e5) + 1;
      out.push({ n: this.count(h, m), need: Math.min(h.target, open), met: this.count(h, m) >= Math.min(h.target, open), now: this.shift(m, 6) >= today });
    }
    return out;
  },
  current(h, today) {
    if (h.target) {
      const w = this.weeks(h, today);
      if (w.length && w[w.length - 1].now && !w[w.length - 1].met) w.pop();
      let n = 0;
      while (w.length && w.pop().met) n++;
      return n;
    }
    const days = this.scheduled(h, today);
    if (days[days.length - 1] === today && !h.log[today]) days.pop();
    let n = 0;
    while (days.length && h.log[days.pop()]) n++;
    return n;
  },
  longest(h, today = Store.today()) {
    let best = 0, run = 0;
    if (h.target) {
      for (const w of this.weeks(h, today)) { run = w.met ? run + 1 : 0; best = Math.max(best, run); }
      return best;
    }
    for (const day of this.scheduled(h, today)) { run = h.log[day] ? run + 1 : 0; best = Math.max(best, run); }
    return best;
  },
  percent(h, today) {
    if (h.target) {
      let w = this.weeks(h, today);
      const closed = w.filter(x => !x.now || x.met);
      if (closed.length) w = closed;
      const need = w.reduce((s, x) => s + x.need, 0);
      return need ? Math.round(w.reduce((s, x) => s + Math.min(x.n, x.need), 0) / need * 100) : 0;
    }
    const days = this.scheduled(h, today);
    return days.length ? Math.round(days.filter(d => h.log[d]).length / days.length * 100) : 0;
  },
  toggle(h, day) {
    if (day > Store.today() || Store.error) return;
    if (h.log[day]) delete h.log[day]; else h.log[day] = true;
    Store.save(); UI.render();
  }
};