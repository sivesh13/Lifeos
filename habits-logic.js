const Habits = {
  categories: ['Health', 'Study', 'Fitness', 'Growth', 'Relationships', 'Recreation'],
  date(key) { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d, 12); },
  shift(key, n) { const d = this.date(key); d.setDate(d.getDate() + n); return Store.today(d); },
  // h.days: weekday numbers (0 = Sunday). Missing means every day.
  due(h, key) { return !h.days || h.days.includes(this.date(key).getDay()); },
  start(h) { const first = Object.keys(h.log).sort()[0]; return first && first < h.created ? first : h.created; },
  // h.target: any N days a week (Monday to Sunday). Its streaks count weeks.
  monday(key) { return this.shift(key, -((this.date(key).getDay() + 6) % 7)); },
  count(h, monday) { return [0, 1, 2, 3, 4, 5, 6].filter(i => h.log[this.shift(monday, i)]).length; },
  // Count calendar days independently of daylight-saving changes.
  distance(a,b) { return (Date.parse(b)-Date.parse(a))/86400000; },
  stats(h,today) {
    const start=this.start(h), zero={current:0,longest:0,percent:0};
    if (start>today) return zero;
    const logs=Object.keys(h.log).filter(k=>h.log[k] && k<=today).sort();
    let total=0, credit=0, run=0, longest=0, last=-2, expected=0;
    const record=i=>{
      run=i===last+1 ? run+1 : 1;
      last=i;
      longest=Math.max(longest,run);
    };
    if(h.target){
      const monday=this.monday(start);
      const week=k=>Math.floor(this.distance(monday,k)/7);
      const current=week(today), counts=new Map();
      for(const k of logs) counts.set(week(k),(counts.get(week(k))||0)+1);
      const first=Math.min(h.target,7-this.distance(monday,start));
      const met=(counts.get(current)||0)>=(current?h.target:first);
      expected=met ? current : current-1;
      total=first+Math.max(0,expected)*h.target;
      for(const [i,n] of counts){
        const need=i?h.target:first;
        if(i<=expected || !current) credit+=Math.min(n,need);
        if(n>=need) record(i);
      }
    } else {
      const weekdays=h.days || [0,1,2,3,4,5,6];
      const offset=this.date(start).getDay();
      const prefix=[0];
      for(let i=0;i<7;i++) prefix.push(prefix[i]+Number(weekdays.includes((offset+i)%7)));
      const index=k=>{
        const n=this.distance(start,k)+1;
        return Math.floor(n/7)*weekdays.length+prefix[n%7];
      };
      for(const k of logs) if(this.due(h,k)){credit++;record(index(k));}
      total=index(today);
      expected=total-Number(this.due(h,today) && !h.log[today]);
    }
    return {current:last===expected?run:0,longest,percent:total?Math.round(credit*100/total):0};
  },
  current(h, today) { return this.stats(h,today).current; },
  longest(h, today=Store.today()) { return this.stats(h,today).longest; },
  percent(h, today) { return this.stats(h,today).percent; },
  toggle(h, day) {
    if (day > Store.today() || Store.error) return;
    if (h.log[day]) delete h.log[day]; else h.log[day] = true;
    Store.save(); UI.render();
  }
};
