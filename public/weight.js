// Reproduce the original diary's arithmetic comparison without embedding any
// personal starting dates, weights or historical balances in the public code.
const valid=v=>typeof v==='number'&&Number.isFinite(v);
const observedWeight=r=>valid(r.weight)&&r.weight>0&&!r.estimated?.includes('weight');
const elapsed=(a,b)=>Math.round((Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/86400000);
export const recordedEnergyBalance=r=>r&&r.status!=='open'&&r.status!=='missing'&&valid(r.balance)?r.balance:null;
export function weightTrajectory(rows){
  const history=[...new Map(rows.filter(r=>r&&typeof r.date==='string'&&r.status!=='missing').map(r=>[r.date,r])).values()].sort((a,b)=>a.date.localeCompare(b.date));
  const nutritionStart=history.find(r=>valid(r.food)||valid(r.recordedBalance)||valid(r.balance))?.date??null;
  const anchor=nutritionStart?history.find(r=>r.date>=nutritionStart&&observedWeight(r)):null;
  const points=new Map();
  if(!anchor)return {baseline:null,nutritionStart,points};
  // The reference's checkpoint is the day BEFORE the starting measurement:
  // the energy balance recorded on the anchor day itself is included.
  const baseline={date:anchor.date,weight:anchor.weight};
  let cumulative=0,count=0,estimated=0;
  for(const r of history){
    if(r.date<baseline.date)continue;
    const balance=recordedEnergyBalance(r);
    if(balance==null)continue; // don't substitute zero or draw a calculated point on a missing day
    cumulative+=balance;count++;
    if(['estimate','historical'].includes(r.status)||r.estimated?.some(k=>['food','burn','recordedBalance','balance'].includes(k)))estimated++;
    points.set(r.date,{weight:baseline.weight-cumulative/7700,count,missing:Math.max(0,elapsed(baseline.date,r.date)+1-count),estimated,cumulative});
  }
  return {baseline,nutritionStart,points};
}
// In the all-history comparison, show the diary's original tracking period.
// Older individual measurements remain in the reports for their dates.
export function comparisonDates(dates,trajectory,mode){
  if(mode!=='all'||!trajectory.baseline||!trajectory.points.size)return dates;
  return dates.filter(d=>d>=trajectory.baseline.date);
}
