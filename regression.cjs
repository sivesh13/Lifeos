const assert = require('node:assert/strict');
const fs = require('node:fs');
const values = new Map();
const storage = {getItem:key=>values.get(key)??null, setItem:(key,value)=>values.set(key,value)};
const load = name => fs.readFileSync(__dirname+'/'+name+'.js','utf8');
const Store = new Function('localStorage',load('store')+';return Store')(storage);
Store.read();
Store.data.tasks.push({id:'sample',title:'Read',date:'2025-01-01',done:false});
Store.data.days['2025-01-01']={energyPercent:0};
assert.ok(Store.save());
const backup=JSON.stringify(Store.data,null,2);
Store.data.tasks[0].title='Changed';
assert.ok(Store.save());
const previous=Store.original;
assert.throws(()=>Store.replace({version:1,settings:{},tasks:[]}));
assert.equal(storage.getItem(Store.key),previous);
assert.ok(Store.replace(JSON.parse(backup)));
Store.read();
assert.deepEqual(Store.data,JSON.parse(backup));
assert.equal(Store.recovery(),previous);
console.log('Passed restore, recovery, incomplete backup rejection and reload');

const toggle = new Function('Store','UI',load('habits-logic')+';'+load('tasks')+';return toggleTask')(Store,{page(){}});
for(const [frequency,date,now,next] of [
  ['Daily','2020-01-01','2025-03-01','2025-03-02'],
  ['Weekly','2025-01-01','2025-01-23','2025-01-29'],
  ['Monthly','2024-01-31','2024-01-31','2024-02-29'],
  ['Monthly','2025-01-31','2025-05-12','2025-05-31'],
  ['Weekly','2025-02-01','2025-01-30','2025-02-08']
]){
  Store.data.tasks=[{id:'series',title:'Walk',frequency,date,done:false}];
  toggle(Store.data.tasks[0],now);
  assert.ok(Store.save());
  Store.read();
  const [active,history]=Store.data.tasks;
  assert.equal(Store.data.tasks.length,2);
  assert.equal(active.date,next);
  assert.equal(history.doneAt,now);
  toggle(history,now);
  assert.equal(Store.data.tasks.length,1);
  assert.equal(active.date,date);
}
const monthly=Store.data.tasks[0];
Object.assign(monthly,{frequency:'Monthly',date:'2025-01-31'});
toggle(monthly,monthly.date);
assert.equal(monthly.date,'2025-02-28');
toggle(monthly,monthly.date);
assert.equal(monthly.date,'2025-03-31');
console.log('Passed daily, weekly, monthly, skipped dates, early completion, undo and month-end');

const {priorityOf,byPriority} = new Function('UI',load('home')+
  ';return {priorityOf,byPriority}')( {page(){}} );
const legacy = Object.freeze({title:'Read one chapter'});
const ordered = [{priority:'Low'},legacy,{priority:'High'}].sort(byPriority);
assert.deepEqual(ordered.map(priorityOf),['High','Medium','Low']);
assert.equal(byPriority(legacy,{priority:'Medium'}),0);
assert.ok(!Object.hasOwn(legacy,'priority'));
console.log('Passed Home priority fallback, ordering and unchanged legacy record');

const byDeadline = new Function('UI','byPriority',load('tasks')+
  ';return byDeadline')({page(){}},byPriority);
const missing = Object.freeze({date:'2026-01-02',title:'Read'});
const sameDay = [missing,{date:missing.date,priority:'Low'},{date:missing.date,priority:'High'}];
assert.deepEqual(sameDay.sort(byDeadline).map(priorityOf),['High','Medium','Low']);
assert.equal(byDeadline(missing,{date:missing.date,priority:'Medium'}),0);
assert.ok(byDeadline({date:'2026-01-01',priority:'Low'},missing)<0);
assert.ok(!Object.hasOwn(missing,'priority'));
console.log('Passed Tasks deadline order and missing priority fallback');

for(const frequency of ['Daily','Weekly','Monthly']){
  const day='2026-01-31';
  Store.data.tasks=[{id:'series',title:'Read',frequency,date:day,done:false}];
  const active=Store.data.tasks[0];
  toggle(active,day);
  const second=active.date;
  toggle(active,day);
  assert.ok(Store.save());
  Store.read();
  const [series,first,last]=Store.data.tasks;
  toggle(last,day);
  assert.equal(series.date,second);
  assert.equal(series.lastOccurrence,first.id);
  toggle(first,day);
  assert.equal(series.date,day);
  assert.equal(Store.data.tasks.length,1);
}
console.log('Passed sequential undo after reload for all recurrence types');
