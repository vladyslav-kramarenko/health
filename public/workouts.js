// Shared, stable activity categories: source records are classified only when
// their type (or explicitly named machine) supports the classification.
export const workoutTypes={
 all:'Все тренировки',running:'Бег',treadmill:'Беговая дорожка',elliptical:'Эллипс',cycling:'Велосипед',
 walking:'Ходьба',hiking:'Походы',swimming:'Плавание',strength:'Силовые',rowing:'Гребля',
 pilates:'Пилатес',yoga:'Йога',breathwork:'Дыхательные практики',other:'Другие активности'
};
const finite=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
export function workoutsForRow(row){
 if(!row||row.status==='missing')return [];
 if(Array.isArray(row.workouts)&&row.workouts.length)return row.workouts.filter(w=>w&&typeof w.type==='string').map(w=>({...w,date:row.date,count:1,individual:true}));
 // Backward compatibility during deployment: an earlier API response had only
 // cycling-day totals. Do not pretend a daily aggregate is an individual ride.
 if(finite(row.cyclingCount)&&row.cyclingCount>0&&!row.estimated?.includes('cyclingCount')){
  return [{date:row.date,type:'cycling',count:row.cyclingCount,duration:row.cyclingMinutes,durationKnown:row.cyclingMinutesCount,distance:row.cyclingKm,distanceKnown:row.cyclingKmCount,individual:false}];
 }
 return [];
}
// One marker per distinct sport (even if several sessions share that sport).
// The count stays available to the accessible label and tooltip.
export function workoutMarkers(workouts){
 const counts=new Map();
 for(const w of workouts){
  const type=Object.hasOwn(workoutTypes,w.type)&&w.type!=='all'?w.type:'other';
  counts.set(type,(counts.get(type)??0)+(finite(w.count)&&w.count>0?w.count:1));
 }
 return [...counts].map(([type,count])=>({type,count}));
}
export function workoutEntries(rows,type='all'){
 return rows.flatMap(workoutsForRow).filter(w=>type==='all'||w.type===type).sort((a,b)=>b.date.localeCompare(a.date)||(b.startMinutes??-1)-(a.startMinutes??-1));
}
export function workoutSummary(rows,type='all'){
 const entries=workoutEntries(rows,type),count=entries.reduce((sum,w)=>sum+w.count,0);
 const metric=(key,knownKey)=>{
  let known=0,total=0;
  for(const w of entries)if(finite(w[key])){const n=w.individual?1:Math.min(w.count,finite(w[knownKey])?w[knownKey]:0);if(n>0){known+=n;total+=w[key]}}
  return {value:known?total:null,known};
 };
 return {entries,count,days:new Set(entries.map(w=>w.date)).size,duration:metric('duration','durationKnown'),distance:metric('distance','distanceKnown'),latest:entries[0]??null};
}
export function workoutTypeOptions(rows,history,profile,selected='all'){
 const counts=new Map(),known=new Set();
 for(const w of workoutEntries(rows))counts.set(w.type,(counts.get(w.type)??0)+w.count);
 for(const w of workoutEntries(history))known.add(w.type);
 // Keep the preferred activities first; other types are shown only if recorded.
 const preferred=profile==='vk'?['running','elliptical','treadmill','rowing','cycling']:['cycling','walking','pilates'];
 if(selected!=='all'&&Object.hasOwn(workoutTypes,selected))known.add(selected);
 const order=[...new Set([...preferred,...Object.keys(workoutTypes).filter(k=>k!=='all')])];
 return [{id:'all',count:[...counts.values()].reduce((a,b)=>a+b,0)},...order.filter(id=>known.has(id)).map(id=>({id,count:counts.get(id)??0}))];
}
