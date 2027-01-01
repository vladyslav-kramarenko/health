import test from 'node:test';
import assert from 'node:assert/strict';
import {periodBounds,movePeriod,journeyStats,cyclingSummary,hasObservation,historySpan,lastDays,validCustomRange,moveCustomRange} from '../public/journey.js';
import {normalize} from '../src/adapters.js';
test('Calendar ranges use Monday and actual month/year boundaries',()=>{
 assert.deepEqual(periodBounds('week','2027-01-01'),['2026-12-28','2027-01-03']);
 assert.deepEqual(periodBounds('month','2024-02-29'),['2024-02-01','2024-02-29']);
 assert.deepEqual(periodBounds('year','2027-01-01'),['2027-01-01','2027-12-31']);
 assert.deepEqual(periodBounds('day','2027-01-01'),['2027-01-01','2027-01-01']);
 assert.equal(movePeriod('day','2027-01-01',-1),'2026-12-31');
 assert.equal(movePeriod('week','2027-01-01',-1),'2026-12-25');
 assert.equal(movePeriod('month','2027-01-31',-1),'2026-12-31');
 assert.equal(movePeriod('month','2027-01-31',1),'2027-02-28');
 assert.equal(movePeriod('year','2024-02-29',1),'2025-02-28');
});
test('Checkpoints reward observations, not large deficit, weight change, high activity or estimates',()=>{
 const records=[
  {date:'2026-12-28',status:'recorded',weight:80,steps:0},
  {date:'2026-12-28',status:'recorded',weight:80},
  {date:'2026-12-29',status:'estimate',food:2000,estimated:['food']},
  {date:'2026-12-30',status:'historical',recordedBalance:500},
  {date:'2026-12-31',status:'open',sleepMinutes:420,weight:82},
  {date:'2027-01-01',status:'recorded',cyclingCount:1,cyclingKm:10,cyclingKmCount:1},
  {date:'2027-01-02',status:'recorded',steps:5000}
 ];
 const s=journeyStats(records,'2026-12-28','2027-01-01',3);
 assert.equal(s.recorded,3);assert.equal(s.progress,1);
 assert.deepEqual(s.days.map(d=>d.state),['observed','partial','partial','observed','observed','future','future']);
 assert.equal(s.allCycling.count,1);
 assert.equal(s.allCycling.latest,'2027-01-01');
 assert.equal(hasObservation({status:'recorded',balance:9999}),false);
 const other=records.map(r=>({...r,weight:r.weight?60:r.weight,steps:r.steps===0?8000:r.steps,balance:0}));
 assert.equal(journeyStats(other,'2026-12-28','2027-01-01',3).recorded,s.recorded);
});
test('Cycling metrics cover only known actual rides in both source structures',()=>{
 for(const profile of ['yk','vk']){
  const type=profile==='yk'?'Activity type':'Activity',id=profile==='yk'?'Activity ID':'Source Record ID';
  const rows=normalize(profile,{activities:[
   ['Date',type,id,'Distance (km)','Duration (min)'],
   ['2026-12-29','cycling','1',12,35],
   ['2026-12-29','cycling','1',12,35],
   ['2026-12-29','motorcycling','2',45,100],
   ['2026-12-30','cycling','3',null,45],
   ['2026-12-31','cycling','4',null,null]
  ]},{today:'2027-01-01'});
  const s=cyclingSummary(rows);
  assert.equal(s.count,3);assert.equal(s.days,3);assert.equal(s.latest,'2026-12-31');
  assert.deepEqual(s.distance,{value:12,known:1});
  assert.deepEqual(s.duration,{value:80,known:2});
  assert.equal(rows.at(-1).status,'recorded');
 }
});

test('All-history coverage includes both date endpoints and handles multiple years',()=>{
 assert.deepEqual(historySpan('2026-12-31','2027-01-01'),{days:2,years:0,months:0});
 assert.deepEqual(historySpan('2026-01-01','2026-12-31'),{days:365,years:1,months:0});
 assert.deepEqual(historySpan('2024-01-01','2026-02-28'),{days:790,years:2,months:2});
 assert.equal(historySpan(null,'2027-01-01'),null);
});

test('Rolling 30-day and custom ranges include both dates and preserve length when paging',()=>{
 assert.deepEqual(lastDays('2027-01-01'),['2026-12-03','2027-01-01']);
 assert.deepEqual(lastDays('2024-03-01'),['2024-02-01','2024-03-01']);
 assert.deepEqual(moveCustomRange(['2026-12-03','2027-01-01'],-1,'2027-01-01'),['2026-11-03','2026-12-02']);
 assert.deepEqual(moveCustomRange(['2026-12-10','2026-12-16'],1,'2027-01-01'),['2026-12-17','2026-12-23']);
 assert.deepEqual(moveCustomRange(['2026-12-23','2026-12-29'],1,'2027-01-01'),['2026-12-26','2027-01-01']);
 assert.equal(validCustomRange('2026-12-31','2026-12-31','2027-01-01'),true);
 assert.equal(validCustomRange('2026-12-31','2026-12-30','2027-01-01'),false);
 assert.equal(validCustomRange('2026-12-31','2027-01-02','2027-01-01'),false);
 assert.equal(validCustomRange('2026-02-30','2026-03-01','2027-01-01'),false);
 assert.equal(validCustomRange('1900-01-01','2027-01-01','2027-01-01'),false);
});
