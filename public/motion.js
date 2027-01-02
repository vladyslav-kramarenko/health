// Only the weekly-goal ring animates. Its SVG attribute always stores the
// actual progress; the one-shot effect never changes numbers or layout.
export function createMotion(){
 const media=matchMedia('(prefers-reduced-motion: reduce)');
 const states=new WeakMap(),active=new Map();
 const allowed=()=>!media.matches;
 function cancel(){
  for(const animation of active.values())animation.cancel();
  active.clear();
 }
 function draw(container){
  const s=states.get(container),circle=container.querySelector('.ring-progress');
  if(!s||!circle)return;
  const from=s.seen?s.from:s.circumference;
  s.seen=true;s.from=s.offset;
  active.get(circle)?.cancel();
  if(!allowed()||typeof circle.animate!=='function'||Math.abs(from-s.offset)<=.1)return;
  try{
   const a=circle.animate([{strokeDashoffset:String(from)},{strokeDashoffset:String(s.offset)}],{duration:1050,easing:'cubic-bezier(.22,.72,.22,1)'});
   active.set(circle,a);
   a.finished.catch(()=>{}).finally(()=>{if(active.get(circle)===a)active.delete(circle)});
  }catch{}
 }
 const observer=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.isIntersecting&&entry.intersectionRatio>=.28){observer.unobserve(entry.target);draw(entry.target)}
 },{threshold:.28,rootMargin:'0px 0px -14px 0px'});
 function visible(e){
  const b=e.getBoundingClientRect(),height=Math.max(0,Math.min(innerHeight-14,b.bottom)-Math.max(0,b.top));
  return b.width>0&&b.height>0&&height>=Math.min(b.height*.28,70);
 }
 function ring(container,key,offset,circumference){
  const old=states.get(container);if(old?.key===key)return;
  const circle=container.querySelector('.ring-progress');
  const current=circle&&active.has(circle)?parseFloat(getComputedStyle(circle).strokeDashoffset):old?.from;
  const s={key,offset,circumference,seen:old?.seen??false,from:Number.isFinite(current)?current:circumference};
  states.set(container,s);
  if(!allowed()){observer?.unobserve(container);s.from=offset;s.seen=true;return}
  if(visible(container)||!observer){observer?.unobserve(container);draw(container)}
  else observer.observe(container);
 }
 const onPreferenceChange=()=>{if(!allowed())cancel()};
 if(media.addEventListener)media.addEventListener('change',onPreferenceChange);else media.addListener(onPreferenceChange);
 return {ring};
}
