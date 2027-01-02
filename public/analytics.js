import {workoutEntries,workoutSummary,workoutMarkers} from './workouts.js';
import {recordedEnergyBalance} from './weight.js';
const finite=v=>typeof v==='number'&&Number.isFinite(v);
export const dayShift=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
export const dayCount=(start,end)=>Math.round((Date.parse(end)-Date.parse(start))/86400000)+1;
export function previousRange(dates){
 if(!dates.length)return null;
 const first=dates[0],count=dayCount(first,dates.at(-1));
 return [dayShift(first,-count),dayShift(first,-1)];
}
// Coverage accompanies each arithmetic average. Independently recorded metrics
// remain usable on partial days; estimated/missing metrics are not observations.
export function recordedMetric(rows,key){
 const known=rows.filter(r=>r.status!=='missing'&&finite(r[key])&&!r.estimated?.includes(key));
 return {value:known.length?known.reduce((s,r)=>s+r[key],0)/known.length:null,count:known.length};
}
export function workoutCoverage(rows){
 const w=workoutSummary(rows),observed=rows.filter(r=>r.status!=='missing').length;
 return {count:w.count,days:w.days,observed,withoutRecorded:Math.max(0,observed-w.days),duration:w.duration};
}
// Recovery cards compare like-for-like observations and keep distinct coverage
// for metrics, logged sauna time, and days without a recorded workout.
export function recoveryMetrics(rows){
 const keys=['sleepMinutes','hrv','restingHR','sleepScore','bodyBattery','stress'];
 const result=Object.fromEntries(keys.map(key=>[key,recordedMetric(rows,key)]));
 const sauna=rows.filter(r=>r.status!=='missing'&&finite(r.saunaMinutes)&&!r.estimated?.includes('saunaMinutes'));
 const w=workoutCoverage(rows);
 result.saunaMinutes={value:sauna.length?sauna.reduce((sum,r)=>sum+r.saunaMinutes,0):null,count:sauna.length};
 result.withoutWorkout={value:w.observed?w.withoutRecorded:null,count:w.observed};
 return result;
}
export function metricDelta(current,previous,digits=0){
 if(!finite(current)||!finite(previous))return null;
 const scale=10**digits;
 // Compare the displayed precision so identical shown values never claim a change.
 return (Math.round(current*scale)-Math.round(previous*scale))/scale||0;
}
// Daily comparisons are literal calendar-day comparisons, not comparisons to
// the nearest available observation. Mark estimates without treating them as
// exact; incomplete day totals have no comparable full-day difference.
const dayTotals=new Set(['food','burn','balance','protein','steps','active','activityMinutes','partialBurn','fat','carbs','saunaMinutes','cyclingCount','cyclingKm','cyclingMinutes']);
function dayValue(r,key,today){
 const value=r&&r.status!=='missing'&&finite(r[key])?r[key]:null;
 const estimated=value!==null&&(r.estimated?.includes(key)||key==='balance'&&(['estimate','historical'].includes(r.status)||r.estimated?.some(k=>['food','burn','recordedBalance'].includes(k))));
 const incomplete=value!==null&&dayTotals.has(key)&&(key==='partialBurn'||r.status==='open'||(r.date===today&&r.status!=='closed'));
 return {value,estimated:!!estimated,incomplete};
}
export function dailyComparison(current,previous,key,digits=0,today=null){
 const a=dayValue(current,key,today);
 // Refuse an older measurement passed in place of the immediate previous day.
 const b=dayValue(current?.date&&previous?.date===dayShift(current.date,-1)?previous:null,key,today);
 const incomplete=a.value!==null&&b.value!==null&&(a.incomplete||b.incomplete);
 return {current:a,previous:b,delta:incomplete?null:metricDelta(a.value,b.value,digits),estimated:a.estimated||b.estimated,incomplete};
}
// Trailing 7 calendar days, not 7 measurements. No values on days without an
// actual measurement, at least 2 distinct observed dates per window.
export function weightTrend(rows,days=7){
 const byDate=new Map(rows.filter(r=>r.status!=='missing'&&finite(r.weight)&&r.weight>0&&!r.estimated?.includes('weight')).map(r=>[r.date,r.weight]));
 const out=new Map();
 for(const [d] of byDate){let sum=0,count=0;for(let i=0;i<days;i++){const v=byDate.get(dayShift(d,-i));if(finite(v)){sum+=v;count++}}if(count>=2)out.set(d,{value:sum/count,count})}
 return out;
}
export function sportMetrics(rows,type){
 const summary=workoutSummary(rows,type),entries=summary.entries;
 const paired=entries.filter(w=>w.individual&&finite(w.distance)&&w.distance>0&&finite(w.duration)&&w.duration>0);
 const pairedKm=paired.reduce((a,w)=>a+w.distance,0),pairedMinutes=paired.reduce((a,w)=>a+w.duration,0);
 const hr=entries.filter(w=>w.individual&&finite(w.avgHR)&&w.avgHR>0);
 const elevation=entries.filter(w=>w.individual&&finite(w.elevation)&&w.elevation>=0);
 return {...summary,pace:pairedKm?pairedMinutes/pairedKm:null,speed:pairedMinutes?60*pairedKm/pairedMinutes:null,paired:paired.length,
  hr:{value:hr.length?hr.reduce((s,w)=>s+w.avgHR,0)/hr.length:null,known:hr.length},
  elevation:{value:elevation.length?elevation.reduce((s,w)=>s+w.elevation,0):null,known:elevation.length},
  distribution:workoutMarkers(workoutEntries(rows)).sort((a,b)=>b.count-a.count||a.type.localeCompare(b.type))};
}
export function monthCalendar(month){
 const start=month.slice(0,7)+'-01',date=new Date(start+'T00:00:00Z'),weekday=(date.getUTCDay()+6)%7;
 const next=new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,1)).toISOString().slice(0,10);
 return {start,end:dayShift(next,-1),cells:[...Array(weekday).fill(null),...Array.from({length:dayCount(start,dayShift(next,-1))},(_,i)=>dayShift(start,i))]};
}
export function moveMonth(d,step){const x=new Date(d.slice(0,7)+'-01T00:00:00Z');return new Date(Date.UTC(x.getUTCFullYear(),x.getUTCMonth()+step,1)).toISOString().slice(0,10)}
// Keep food, expenditure, balance and protein separate, and track independent
// denominators. For closed balance use the existing historic arithmetic rules.
export function energyBuckets(rows,weekly=false,maxPoints=90){
 let groups=rows.map(r=>({date:r.date,rows:[r]}));
 if(weekly){
  const by=new Map();
  for(const r of rows){const weekday=(new Date(r.date+'T00:00:00Z').getUTCDay()+6)%7,key=weekday?dayShift(r.date,-weekday):r.date;if(!by.has(key))by.set(key,[]);by.get(key).push(r)}
  groups=[...by].map(([date,rows])=>({date,rows}));
 }
 if(groups.length>maxPoints){const size=Math.ceil(groups.length/maxPoints),out=[];for(let i=0;i<groups.length;i+=size){const block=groups.slice(i,i+size);out.push({date:block[0].date,rows:block.flatMap(x=>x.rows)})}groups=out}
 const metric=(group,key)=>{
  const values=group.map(r=>({r,v:key==='balance'?recordedEnergyBalance(r):r[key]})).filter(x=>finite(x.v)&&x.r.status!=='missing');
  const estimated=values.some(({r})=>['open','estimate','historical'].includes(r.status)||r.estimated?.some(k=>key==='balance'?['balance','food','burn','recordedBalance'].includes(k):k===key));
  return {value:values.length?values.reduce((a,x)=>a+x.v,0)/values.length:null,count:values.length,estimated};
 };
 return groups.map(g=>({date:g.date,days:g.rows.length,food:metric(g.rows,'food'),burn:metric(g.rows,'burn'),balance:metric(g.rows,'balance'),protein:metric(g.rows,'protein')}));
}
