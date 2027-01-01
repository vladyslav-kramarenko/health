// Pure presentation-layer helpers. Never fill missing observations with zero.
export const valid = v => typeof v === 'number' && Number.isFinite(v);
export const shiftDate = (d,n)=>new Date(Date.parse(d+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
export const dayCount=(a,b)=>Math.round((Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/86400000)+1;
export function stats(rows,key,{excludeEstimated=false,excludeOpen=false}={}){
  const values=rows.filter(r=>!(excludeOpen&&r.status==='open')&&!(excludeEstimated&&r.estimated?.includes(key))).map(r=>r[key]).filter(valid);
  return { count:values.length, average:values.length?values.reduce((s,v)=>s+v,0)/values.length:null, min:values.length?Math.min(...values):null,max:values.length?Math.max(...values):null };
}
export function pairedEnergy(rows){
  const pairs=rows.filter(r=>r.status!=='open'&&r.status!=='missing'&&valid(r.food)&&valid(r.burn));
  return {count:pairs.length,food:stats(pairs,'food').average,burn:stats(pairs,'burn').average,estimated:pairs.filter(r=>r.estimated?.some(k=>k==='food'||k==='burn')).length};
}
export function trailingWeight(date,lookup){
  const points=Array.from({length:7},(_,i)=>lookup(shiftDate(date,-i))).filter(r=>valid(r?.weight));
  return {value:points.length>=3?stats(points,'weight').average:null,count:points.length};
}
export function priorPeriod(dates){
  if(!dates.length)return [];
  const length=dayCount(dates[0],dates.at(-1));
  return Array.from({length},(_,i)=>shiftDate(dates[0],-length+i));
}
export function coverage(rows,key){
  const count=rows.filter(r=>valid(r[key])).length;
  const provisional=rows.filter(r=>valid(r[key])&&(r.status==='open'||r.estimated?.includes(key))).length;
  return {count,provisional,missing:Math.max(0,rows.length-count),total:rows.length};
}
// Input is a server-authorized, already deduplicated collection of individual rides.
export function cyclingSummary(rides,year){
  const all=Array.isArray(rides)?rides:[];
  const selected=all.filter(r=>r&&typeof r.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(r.date)&&r.date.startsWith(String(year)+'-'));
  const values=(rs,key)=>rs.map(r=>r[key]).filter(v=>valid(v)&&v>=0);
  const aggregate=(rs,key)=>{const a=values(rs,key);return {total:a.length?a.reduce((sum,v)=>sum+v,0):null,count:a.length,max:a.length?Math.max(...a):null,mean:a.length?a.reduce((sum,v)=>sum+v,0)/a.length:null}};
  return {rides:selected,distance:aggregate(selected,'distanceKm'),elevation:aggregate(selected,'elevationGainM'),duration:aggregate(selected,'durationMinutes'),months:Array.from({length:12},(_,i)=>aggregate(selected.filter(r=>Number(r.date.slice(5,7))===i+1),'distanceKm'))};
}
