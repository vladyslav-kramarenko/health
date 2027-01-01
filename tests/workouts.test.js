import test from 'node:test';
import assert from 'node:assert/strict';
import {normalize} from '../src/adapters.js';
import {workoutEntries,workoutSummary,workoutTypeOptions,workoutMarkers} from '../public/workouts.js';
import {journeyStats} from '../public/journey.js';
import {tr} from '../public/i18n.js';

test('VK distinct workouts, explicit machines, recorded fields and local start time',()=>{
 const rows=normalize('vk',{activities:[
  ['Date','Start','Activity','Duration (min)','Distance (km)','Avg HR (bpm)','Max HR (bpm)','Calories (kcal)','Indoor','Source Record ID'],
  ['2026-12-31',0.25,'running',25,4,131,153,190,true,'run'],
  ['2026-12-31',0.25,'running',25,4,131,153,190,true,'run'],
  ['2026-12-31',0.75,'elliptical',30,null,120,140,null,true,'ell'],
  ['2026-12-30','08:15:00','treadmill running',20,2,null,null,150,true,'tread'],
  ['2026-12-29','2026-12-29T11:10:00Z','rowing',15,null,null,null,null,null,'row'],
  ['2026-12-28',null,'cycling',null,12,null,null,null,false,'ride'],
  ['2026-12-28',null,'motorcycling',100,100,null,null,null,null,'motor'],
  ['2026-12-27',null,'unknown machine',null,null,null,null,null,null,'unknown']
 ]},{today:'2027-01-01'});
 const a=workoutEntries(rows);
 assert.deepEqual(a.map(w=>w.type),['elliptical','running','treadmill','rowing','cycling','other']);
 assert.deepEqual(a.map(w=>w.startMinutes),[1080,360,495,670,null,null]);
 assert.equal(a[1].indoor,true);assert.equal(a[1].avgHR,131);assert.equal(a[1].maxHR,153);
 assert.equal(a[0].distance,null);assert.equal(a[0].calories,null);
 assert.equal(rows.at(-1).activityMinutes,55);assert.equal(rows.at(-1).workoutCount,2);
 assert.equal(a[5].rawType,'unknown machine');assert.equal(rows[0].status,'recorded');
 assert.ok(!JSON.stringify(rows).includes('Source Record ID'));
 const all=workoutSummary(rows);
 assert.equal(all.count,6);assert.equal(all.days,5);
 assert.deepEqual(all.duration,{value:90,known:4});
 assert.deepEqual(all.distance,{value:18,known:3});
 assert.equal(all.latest.type,'elliptical');
 assert.equal(workoutSummary(rows,'running').latest.type,'running');
 assert.deepEqual(workoutTypeOptions([rows.at(-1)],rows,'vk').slice(0,4),[{id:'all',count:2},{id:'running',count:1},{id:'elliptical',count:1},{id:'treadmill',count:0}]);
 const route=journeyStats(rows,'2026-12-28','2027-01-01');
 assert.deepEqual(route.days[3].workouts,[{type:'running',count:1},{type:'elliptical',count:1}]);
 assert.equal(route.days[3].state,'observed');
});

test('YK workout name and metrics remain distinct from day totals; bike first',()=>{
 const rows=normalize('yk',{activities:[
  ['Activity ID','Date','Activity name','Activity type','Duration (min)','Distance (km)','Calories (kcal)','Average HR (bpm)','Max HR (bpm)','Elevation gain (m)','Start local'],
  ['a','2026-12-30','Morning ride','cycling',50,18,300,111,145,99,46386.5],
  ['b','2026-12-30','Evening ride','cycling',20,0,100,100,130,0,46386.75],
  ['c','2026-12-31','Pilates','pilates',30,null,null,null,null,null,null],
  ['d','2026-12-31','Treadmill session','running',10,1,null,null,null,null,'20:00']
 ]},{today:'2027-01-01'});
 const rides=workoutSummary(rows,'cycling');
 assert.equal(rides.count,2);assert.equal(rides.latest.name,'Evening ride');
 assert.equal(rides.latest.startMinutes,1080);assert.equal(rides.latest.elevation,0);
 assert.equal(rides.latest.distance,0);assert.equal(rides.entries[1].elevation,99);
 assert.deepEqual(rides.distance,{value:18,known:2});assert.deepEqual(rides.duration,{value:70,known:2});
 assert.equal(rows[0].cyclingCount,2);assert.equal(rows[0].cyclingMinutes,70);
 assert.equal(workoutEntries(rows)[0].type,'treadmill');
 assert.equal(workoutTypeOptions(rows,rows,'yk')[1].id,'cycling');
 assert.ok(!workoutTypeOptions(rows,rows,'yk').some(o=>o.id==='rowing'));
});

test('Older cycling aggregates remain identifiable and do not fabricate individual rides',()=>{
 const s=workoutSummary([{date:'2026-12-29',status:'recorded',cyclingCount:2,cyclingKm:10,cyclingKmCount:1,cyclingMinutes:40,cyclingMinutesCount:2}]);
 assert.equal(s.count,2);assert.equal(s.entries.length,1);assert.equal(s.latest.individual,false);
 assert.deepEqual(s.distance,{value:10,known:1});assert.deepEqual(s.duration,{value:40,known:2});
 assert.equal(workoutSummary([{date:'2026-12-29',status:'missing',cyclingCount:2}]).count,0);
});

test('Workout labels and details are localised',()=>{
 assert.equal(tr('Дневник тренировок','en'),'Workout journal');
 assert.equal(tr('Беговая дорожка','uk'),'Бігова доріжка');
 assert.equal(tr('Открыть отчёт дня','en'),'Open daily report');
 assert.equal(tr('Последняя поездка в истории →','uk'),'Остання поїздка в історії →');
});

test('Day markers keep one icon for every distinct recorded sport, not a generic badge',()=>{
 assert.deepEqual(workoutMarkers([{type:'cycling',count:1},{type:'running',count:1},{type:'cycling',count:1},{type:'elliptical',count:1}]),[{type:'cycling',count:2},{type:'running',count:1},{type:'elliptical',count:1}]);
 assert.deepEqual(workoutMarkers([{type:'cycling',count:3}]),[{type:'cycling',count:3}]);
 assert.deepEqual(workoutMarkers([]),[]);
 assert.deepEqual(workoutMarkers([{type:'unrecognised',count:1}]),[{type:'other',count:1}]);
});
