import test from 'node:test';
import assert from 'node:assert/strict';
import {weightTrajectory,comparisonDates} from '../public/weight.js';
import {normalize} from '../src/adapters.js';
const data=[
 {date:'2020-04-11',status:'recorded',weight:62},
 {date:'2026-09-30',status:'recorded',weight:87},
 {date:'2026-10-01',status:'historical',weight:90,food:1800,balance:770,estimated:['burn']},
 {date:'2026-10-02',status:'recorded',food:2100,balance:-385},
 {date:'2026-10-03',status:'missing'},
 {date:'2026-10-04',status:'open',weight:89,food:1500,balance:700},
 {date:'2026-10-05',status:'closed',weight:89,food:2000,balance:385}
];
test('Use the nutrition diary baseline instead of the historical archive and count the starting day',()=>{
 const t=weightTrajectory(data);
 assert.deepEqual(t.baseline,{date:'2026-10-01',weight:90});
 assert.equal(t.points.has('2020-04-11'),false);
 assert.equal(t.points.get('2026-10-01').weight,89.9);
 assert.equal(t.points.get('2026-10-02').weight,89.95);
 assert.equal(t.points.get('2026-10-05').weight,89.9);
 assert.equal(t.points.get('2026-10-05').count,3);
 assert.equal(t.points.get('2026-10-05').missing,2);
 assert.equal(t.points.get('2026-10-05').estimated,1);
 assert.equal(t.points.has('2026-10-03'),false);
 assert.equal(t.points.has('2026-10-04'),false);
});
test('All-history comparison starts at the baseline, but other calendar periods preserve history',()=>{
 const t=weightTrajectory(data),dates=data.map(r=>r.date);
 assert.deepEqual(comparisonDates(dates,t,'all'),dates.slice(2));
 assert.equal(comparisonDates(dates,t,'year'),dates);
 assert.equal(comparisonDates(dates,t,'month'),dates);
});
test('No calculation if there is no intake history or post-start real measurement',()=>{
 assert.equal(weightTrajectory([{date:'2026-01-01',weight:80,status:'recorded',steps:5000}]).baseline,null);
 assert.equal(weightTrajectory([{date:'2026-01-01',weight:80,status:'recorded'},{date:'2026-02-01',food:2000,balance:300,status:'recorded'}]).points.size,0);
 assert.equal(weightTrajectory([{date:'2026-01-01',weight:80,food:2000,balance:300,status:'recorded',estimated:['weight']}]).baseline,null);
});
test('Real normalized source fields carry the baseline and the archived energy balance',()=>{
 const rows=normalize('yk',{
  weight:[['Date','Weight (kg)'],['2020-01-01',65],['2026-11-01',85],['2026-11-04',84.8]],
  nutrition:[['Date','Food kcal','Expenditure kcal','Deficit kcal (+) / surplus (-)','Notes'],['2026-11-01',2000,null,770,'Историческая оценка'],['2026-11-02',1800,2185,385,'Закрыт'],['2026-11-04',2200,2200,0,'Закрыт']]
 },{today:'2026-11-05'});
 const t=weightTrajectory(rows);
 assert.deepEqual(t.baseline,{date:'2026-11-01',weight:85});
 assert.equal(t.points.get('2026-11-04').weight,84.85);
 assert.equal(t.points.get('2026-11-04').missing,1);
});
