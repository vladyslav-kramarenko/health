import test from 'node:test';
import assert from 'node:assert/strict';
import {previousRange,recordedMetric,workoutCoverage,weightTrend,sportMetrics,monthCalendar,moveMonth,energyBuckets} from '../public/analytics.js';
import {tr} from '../public/i18n.js';

test('Comparison uses preceding equal-length calendar interval, including leap days',()=>{
 assert.deepEqual(previousRange(['2024-02-28','2024-02-29','2024-03-01']),['2024-02-25','2024-02-27']);
 assert.equal(previousRange([]),null);
});
test('Recorded metric averages exclude missing and estimated values; coverage is explicit',()=>{
 const r=[{status:'recorded',sleepMinutes:400},{status:'estimate',sleepMinutes:480,estimated:['food']},{status:'recorded',sleepMinutes:999,estimated:['sleepMinutes']},{status:'missing',sleepMinutes:0}];
 assert.deepEqual(recordedMetric(r,'sleepMinutes'),{value:440,count:2});
 assert.deepEqual(recordedMetric(r,'hrv'),{value:null,count:0});
 assert.deepEqual(workoutCoverage(r),{count:0,days:0,observed:3,withoutRecorded:3,duration:{value:null,known:0}});
});
test('Weight trend uses trailing calendar window and never imputes missing or estimated weights',()=>{
 const w=weightTrend([{date:'2027-01-01',status:'recorded',weight:80},{date:'2027-01-03',status:'recorded',weight:82},{date:'2027-01-05',status:'estimate',weight:95,estimated:['weight']},{date:'2027-01-09',status:'recorded',weight:84},{date:'2027-01-16',status:'recorded',weight:83}]);
 assert.deepEqual(w.get('2027-01-03'),{value:81,count:2});
 assert.deepEqual(w.get('2027-01-09'),{value:83,count:2});
 assert.equal(w.has('2027-01-02'),false);assert.equal(w.has('2027-01-05'),false);assert.equal(w.has('2027-01-16'),false);
});
test('Sport pace and speed use matched distance/time, source coverage and distinct workouts',()=>{
 const r=[{date:'2027-01-01',status:'recorded',workouts:[{type:'running',duration:30,distance:5,avgHR:120},{type:'running',duration:60,distance:12,avgHR:140,elevation:12},{type:'running',distance:10},{type:'elliptical',duration:10}]}];
 const s=sportMetrics(r,'running');assert.equal(s.paired,2);assert.equal(s.pace,90/17);assert.equal(s.speed,17*60/90);assert.deepEqual(s.hr,{value:130,known:2});assert.deepEqual(s.elevation,{value:12,known:1});
 assert.equal(s.distance.value,27);assert.equal(s.duration.value,90);assert.equal(s.count,3);assert.equal(s.distribution[0].count,3);
 assert.equal(sportMetrics(r,'elliptical').pace,null);
});
test('Calendar uses Monday-first weeks and leap-year month lengths',()=>{
 const m=monthCalendar('2024-02-17');assert.deepEqual(m.cells.slice(0,4),[null,null,null,'2024-02-01']);assert.equal(m.end,'2024-02-29');assert.equal(moveMonth('2027-01-01',-1),'2026-12-01');
});
test('Energy series have independent denominators, exclude open balances and average actual available days',()=>{
 const r=[{date:'2026-12-28',status:'recorded',food:2000,burn:2300,balance:300,protein:80},{date:'2026-12-29',status:'open',food:100,balance:500,protein:10},{date:'2026-12-30',status:'estimate',food:2200,burn:2000,balance:-200,protein:null,estimated:['food']},{date:'2026-12-31',status:'missing'}];
 const s=energyBuckets(r,true)[0];assert.deepEqual(s.food,{value:4300/3,count:3,estimated:true});assert.deepEqual(s.burn,{value:2150,count:2,estimated:true});assert.deepEqual(s.balance,{value:50,count:2,estimated:true});assert.deepEqual(s.protein,{value:45,count:2,estimated:true});
 assert.equal(energyBuckets(r,false).length,4);
});
test('All new main sections have English and Ukrainian localisation',()=>{
 assert.equal(tr('Сравнение периодов','en'),'Period comparison');assert.equal(tr('Календарь активности','uk'),'Календар активності');assert.equal(tr('Ритм недели','en'),'Weekly rhythm');assert.equal(tr('Среднее за 7 дней','en'),'7-day average');
});

test('Recovery comparisons use recorded values and coverage for every metric, including sauna and days without logged workouts',async()=>{
 const {recoveryMetrics,metricDelta}=await import('../public/analytics.js');
 const now=recoveryMetrics([
  {date:'2027-01-01',status:'recorded',sleepMinutes:400,hrv:45,restingHR:60,sleepScore:77,bodyBattery:10,stress:44,saunaMinutes:120,workouts:[{type:'cycling',duration:35}]},
  {date:'2027-01-02',status:'recorded',sleepMinutes:440,hrv:55,bodyBattery:6,stress:46,saunaMinutes:120},
  {date:'2027-01-03',status:'missing'}
 ]);
 const before=recoveryMetrics([{date:'2026-12-29',status:'recorded',sleepMinutes:380,hrv:48,restingHR:62,sleepScore:75,bodyBattery:9,stress:40,saunaMinutes:100}]);
 assert.deepEqual(now.sleepMinutes,{value:420,count:2});assert.equal(metricDelta(now.sleepMinutes.value,before.sleepMinutes.value),40);
 assert.equal(metricDelta(now.hrv.value,before.hrv.value,1),2);assert.equal(metricDelta(now.restingHR.value,before.restingHR.value),-2);
 assert.equal(metricDelta(now.sleepScore.value,before.sleepScore.value),2);assert.equal(metricDelta(now.bodyBattery.value,before.bodyBattery.value),-1);assert.equal(metricDelta(now.stress.value,before.stress.value),5);
 assert.deepEqual(now.saunaMinutes,{value:240,count:2});assert.equal(metricDelta(now.saunaMinutes.value,before.saunaMinutes.value),140);
 assert.deepEqual(now.withoutWorkout,{value:1,count:2});assert.equal(metricDelta(now.withoutWorkout.value,before.withoutWorkout.value),0);
 assert.equal(recoveryMetrics([]).saunaMinutes.value,null);assert.equal(metricDelta(5,null),null);assert.equal(metricDelta(75.51,76.49),0);
});

test('Daily comparison uses the exact previous calendar day, marks estimates and never imputes absent values',async()=>{
 const {dailyComparison}=await import('../public/analytics.js');
 const a={date:'2027-01-01',status:'closed',sleepMinutes:420,burn:2200,food:1950,balance:250,weight:89.2,steps:0,estimated:['burn']};
 const b={date:'2026-12-31',status:'estimate',sleepMinutes:400,burn:2500,balance:-100,weight:89.7,steps:500,estimated:['burn']};
 assert.equal(dailyComparison(a,b,'sleepMinutes').delta,20);
 assert.equal(dailyComparison(a,b,'weight',2).delta,-0.5);
 assert.equal(dailyComparison(a,b,'burn').estimated,true);
 assert.equal(dailyComparison(a,b,'burn').delta,-300);
 assert.equal(dailyComparison(a,b,'balance').estimated,true);
 assert.equal(dailyComparison(a,b,'steps').delta,-500);
 assert.equal(dailyComparison(a,b,'food').delta,null);
 assert.equal(dailyComparison(a,{...b,date:'2026-12-30'},'weight',2).previous.value,null);
 assert.equal(dailyComparison(a,{...b,status:'missing',sleepMinutes:0},'sleepMinutes').delta,null);
 const open={...a,status:'open'};
 assert.equal(dailyComparison(open,b,'burn').delta,null);
 assert.equal(dailyComparison(open,b,'burn').incomplete,true);
 assert.equal(dailyComparison(open,b,'sleepMinutes').delta,20);
 assert.equal(dailyComparison({...a,status:'recorded'},b,'steps',0,a.date).delta,null);
});
