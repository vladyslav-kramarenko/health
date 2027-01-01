import {workoutsForRow} from './workouts.js';
// Pure, data-derived tracking features. Never score weight, energy balance, intensity or distance.
const finite = v => typeof v === 'number' && Number.isFinite(v) && v >= 0;
export const categories = [
  { id:'body', label:'Измерения', keys:['weight'] },
  { id:'sleep', label:'Восстановление', keys:['sleepMinutes','hrv','sleepScore','restingHR'] },
  { id:'move', label:'Движение', keys:['steps','active','activityMinutes','workoutCount','cyclingCount'] },
  { id:'food', label:'Питание', keys:['food','protein','fat','carbs'] }
];
const day=(date,offset)=>new Date(Date.parse(date+'T00:00:00Z')+offset*86400000).toISOString().slice(0,10);
export function observed(row,key){
  // A date may have both estimates and observed values. Only observed fields count.
  return !!row && row.status!=='missing' && row.status!=='historical' && finite(row[key]) &&
    !row.estimated?.includes(key);
}
export const hasObservation = row => categories.some(c=>c.keys.some(key=>observed(row,key))) ||
  observed(row,'saunaMinutes');
export function dayState(row,date,today){
  if(date>today)return 'future';
  if(hasObservation(row))return 'observed';
  if(row&&row.status!=='missing'&&Object.values(row).some(finite))return 'partial';
  return 'empty';
}
export function cyclingSummary(rows){
  const rides=rows.filter(r=>observed(r,'cyclingCount')&&r.cyclingCount>0);
  const count=rides.reduce((sum,r)=>sum+r.cyclingCount,0);
  const metric=(key,knownKey)=>{
    let known=0,total=0;
    for(const r of rides)if(observed(r,key)&&finite(r[knownKey])&&r[knownKey]>0){
      known+=Math.min(r.cyclingCount,r[knownKey]);total+=r[key];
    }
    return {value:known?total:null,known};
  };
  return {count,days:rides.length,latest:rides.at(-1)?.date??null,
    distance:metric('cyclingKm','cyclingKmCount'),duration:metric('cyclingMinutes','cyclingMinutesCount')};
}
export function journeyStats(rows,weekStart,today,target=5){
  const unique=new Map(rows.filter(r=>r.date<=today).map(r=>[r.date,r]));
  const history=[...unique.values()].sort((a,b)=>a.date.localeCompare(b.date));
  const days=Array.from({length:7},(_,i)=>{
    const date=day(weekStart,i),row=unique.get(date);
    const workouts=workoutsForRow(row);return {date,state:dayState(row,date,today),cycling:observed(row,'cyclingCount')&&row.cyclingCount>0,workouts:workouts.map(w=>({type:w.type,count:w.count}))};
  });
  const weekRows=days.map(d=>unique.get(d.date)).filter(Boolean);
  const recorded=days.filter(d=>d.state==='observed').length;
  const coverage=categories.map(c=>({...c,days:weekRows.filter(row=>c.keys.some(key=>observed(row,key))).length}));
  const allCycling=cyclingSummary(history);
  const safeTarget=[3,5,7].includes(target)?target:5;
  return {days,recorded,target:safeTarget,progress:Math.min(recorded/safeTarget,1),
    coverage,weekCycling:cyclingSummary(weekRows),allCycling};
}
const isoDate=d=>d.toISOString().slice(0,10);
export function periodBounds(mode,anchor){
  const d=new Date(anchor+'T00:00:00Z'),y=d.getUTCFullYear(),m=d.getUTCMonth();
  if(mode==='day')return [anchor,anchor];
  if(mode==='week'){const start=day(anchor,-((d.getUTCDay()+6)%7));return [start,day(start,6)]}
  if(mode==='month')return [isoDate(new Date(Date.UTC(y,m,1))),isoDate(new Date(Date.UTC(y,m+1,0)))];
  if(mode==='year')return [isoDate(new Date(Date.UTC(y,0,1))),isoDate(new Date(Date.UTC(y,11,31)))];
  throw Error('Unknown period');
}
export function movePeriod(mode,anchor,offset){
  if(mode==='day'||mode==='week')return day(anchor,offset*(mode==='week'?7:1));
  const d=new Date(anchor+'T00:00:00Z'),y=d.getUTCFullYear(),m=d.getUTCMonth(),date=d.getUTCDate();
  const first=new Date(Date.UTC(y+(mode==='year'?offset:0),m+(mode==='month'?offset:0),1));
  const last=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate();
  first.setUTCDate(Math.min(date,last));return isoDate(first);
}

// Calendar coverage, including both endpoints. Gaps are part of the date range,
// not evidence that every day has observations.
export function historySpan(start,end){
  if(!start||!end||end<start)return null;
  const stop=day(end,1);
  const days=Math.round((Date.parse(stop+'T00:00:00Z')-Date.parse(start+'T00:00:00Z'))/86400000);
  let years=Number(stop.slice(0,4))-Number(start.slice(0,4));
  if(movePeriod('year',start,years)>stop)years--;
  const afterYears=movePeriod('year',start,years);
  let months=(Number(stop.slice(0,4))-Number(afterYears.slice(0,4)))*12+Number(stop.slice(5,7))-Number(afterYears.slice(5,7));
  if(movePeriod('month',afterYears,months)>stop)months--;
  return {days,years,months};
}

// A rolling range includes its end day (today by default).
export function lastDays(end,count=30){
  if(!Number.isInteger(count)||count<1||count>10000)throw Error('Invalid range length');
  return [day(end,1-count),end];
}
export function validCustomRange(start,end,today){
  const isDate=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+'T00:00:00Z'))&&isoDate(new Date(d+'T00:00:00Z'))===d;
  if(!isDate(start)||!isDate(end)||end<start||end>today)return false;
  return historySpan(start,end).days<=10000;
}
export function moveCustomRange(range,offset,today){
  const [start,end]=range;
  const length=historySpan(start,end).days;
  // Preserve the chosen number of calendar days; cap the rightmost window at today.
  const desiredEnd=day(end,offset*length);
  return lastDays(desiredEnd>today?today:desiredEnd,length);
}
