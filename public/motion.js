// Optional, short, data-preserving motion. No loops, no delayed interaction,
// no synthetic values; the user's system preference always takes priority.
export function createMotion(button,translate){
 const root=document.documentElement,media=matchMedia('(prefers-reduced-motion: reduce)');
 let preference=true;try{preference=localStorage.getItem('health-ui-motion')!=='off'}catch{}
 const active=new Set(),chartKeys=new WeakMap(),observed=new WeakSet(),chartPending=new WeakMap(),sectionKeys=new WeakMap(),groupPending=new WeakMap(),ringStates=new WeakMap(),running=new WeakMap();
 const easing='cubic-bezier(.22,.72,.22,1)';
 let dataKey=null;
 const allowed=()=>preference&&!media.matches;
 function play(element,frames,options){
  if(!allowed()||!element||typeof element.animate!=='function')return;
  try{running.get(element)?.cancel();const a=element.animate(frames,options);running.set(element,a);active.add(a);a.finished.catch(()=>{}).finally(()=>{active.delete(a);if(running.get(element)===a)running.delete(element)});return a}catch{}
 }
 function cancel(){for(const a of active)a.cancel();active.clear()}
 function sync(){
  root.dataset.motion=allowed()?'on':'off';button.setAttribute('aria-pressed',String(allowed()));button.disabled=media.matches;
  button.title=translate(media.matches?'Эффекты отключены настройкой системы':preference?'Отключить визуальные эффекты':'Включить визуальные эффекты');
  button.setAttribute('aria-label',button.title);button.querySelector('.motion-status').textContent=translate(allowed()?'Эффекты вкл.':'Эффекты выкл.');
  if(!allowed())cancel();
 }
 button.addEventListener('click',()=>{if(media.matches)return;preference=!preference;try{localStorage.setItem('health-ui-motion',preference?'on':'off')}catch{}sync();if(allowed())preview()});
 if(media.addEventListener)media.addEventListener('change',sync);else media.addListener(sync);
 const visible=(e,ratio=.13)=>{
  const b=e.getBoundingClientRect(),height=Math.max(0,Math.min(innerHeight-12,b.bottom)-Math.max(0,b.top));
  return b.width>0&&b.height>0&&height>=Math.min(b.height*ratio,70);
 };
 function reveal(e){
  // Background/panel reveal is small; cards and graphs carry the main motion.
  play(e,[{opacity:.55,transform:'translateY(12px)'},{opacity:1,transform:'translateY(0)'}],{duration:480,easing});
 }
 function drawPaths(g,duration=920,delay=0){
  // Do not temporarily change the dash patterns of estimated/gap connectors.
  [...g.querySelectorAll('path[data-draw]')].forEach((p,i)=>play(p,[{strokeDasharray:'1',strokeDashoffset:'1'},{strokeDasharray:'1',strokeDashoffset:'0'}],{duration,delay:delay+Math.min(i,3)*85,fill:'backwards',easing}));
 }
 function draw(container){
  const g=container.querySelector('svg');if(!g)return;
  play(g,[{opacity:.38},{opacity:1}],{duration:480,easing});
  drawPaths(g);
  const bars=[...g.querySelectorAll('[data-motion-bar]')];
  if(bars.length<=100)bars.forEach((bar,i)=>play(bar,[{transform:'scaleY(.12)'},{transform:'scaleY(1)'}],{duration:570,delay:Math.min(i*9,230),fill:'backwards',easing}));
 }
 function cascade(group){
  const children=[...group.children].filter(e=>!e.hidden&&e.getClientRects().length);
  const isCalendar=group.id==='calendarDays',route=group.id==='routeDays';
  children.forEach((element,i)=>{
   const delay=isCalendar?Math.floor(i/7)*35:Math.min(i,7)*(route?48:47);
   play(element,[{opacity:.38,transform:'translateY(11px) scale(.985)'},{opacity:1,transform:'translateY(0) scale(1)'}],{duration:450,delay,fill:'backwards',easing});
   const spark=element.querySelector('.metric-sparkline svg');if(spark)drawPaths(spark,660,delay+90);
  });
  // Recorded sports receive a tiny one-shot accent; days without a sport are
  // not given a synthetic marker or implied achievement.
  [...group.querySelectorAll('.sport-marker')].slice(0,24).forEach((icon,i)=>{
   play(icon,[{opacity:.45,transform:'scale(.76)'},{opacity:1,transform:'scale(1.04)',offset:.76},{opacity:1,transform:'scale(1)'}],{duration:400,delay:90+Math.min(i,8)*30,fill:'backwards',easing});
  });
 }
 function drawRing(container){
  const s=ringStates.get(container),ring=container.querySelector('.ring-progress');if(!s||!ring||!allowed())return;
  const from=s.seen?s.from:s.circumference;
  if(Math.abs(from-s.offset)>.1)play(ring,[{strokeDashoffset:String(from)},{strokeDashoffset:String(s.offset)}],{duration:1050,easing});
  s.seen=true;s.from=s.offset;
 }
 const makeObserver=(callback,threshold)=>typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.isIntersecting&&entry.intersectionRatio>=threshold){const e=entry.target;callback(e)}
 },{threshold,rootMargin:'0px 0px -14px 0px'});
 const revealObserver=makeObserver(e=>{revealObserver.unobserve(e);reveal(e)},.06);
 const chartObserver=makeObserver(e=>{chartObserver.unobserve(e);if(chartPending.has(e)){chartPending.delete(e);draw(e)}},.18);
 const groupObserver=makeObserver(e=>{groupObserver.unobserve(e);if(groupPending.has(e)){groupPending.delete(e);if(allowed())cascade(e)}},.10);
 const ringObserver=makeObserver(e=>{ringObserver.unobserve(e);drawRing(e)},.28);
 function observePanels(elements){for(const e of elements)if(!observed.has(e)){observed.add(e);if(revealObserver)revealObserver.observe(e);else if(visible(e))reveal(e)}}
 function chart(container,key){
  if(!container?.querySelector('svg')||chartKeys.get(container)===key)return;
  chartKeys.set(container,key);
  if(!allowed())return;
  if(visible(container,.20)){chartPending.delete(container);chartObserver?.unobserve(container);draw(container)}
  else if(chartObserver){chartPending.set(container,key);chartObserver.observe(container)}
 }
 function section(element,key){
  if(!element||sectionKeys.get(element)===key)return;
  sectionKeys.set(element,key);
  if(!allowed())return;
  if(visible(element,.10)){groupPending.delete(element);groupObserver?.unobserve(element);cascade(element)}
  else if(groupObserver){groupPending.set(element,key);groupObserver.observe(element)}
 }
 function update(key,elements){
  if(dataKey===key)return;
  dataKey=key;
  for(const e of elements)section(e,key);
 }
 function ring(container,key,offset,circumference){
  const old=ringStates.get(container);if(old?.key===key)return;
  const circle=container.querySelector('.ring-progress'),current=circle&&running.has(circle)?parseFloat(getComputedStyle(circle).strokeDashoffset):old?.from;
  const state={key,offset,circumference,seen:old?.seen??false,from:Number.isFinite(current)?current:circumference};
  ringStates.set(container,state);
  if(!allowed()){state.from=offset;state.seen=true;return}
  if(visible(container,.28)){ringObserver?.unobserve(container);drawRing(container)}
  else ringObserver?.observe(container);
 }
 function preview(){
  // Turning effects on gives immediate, brief feedback without changing data
  // or replaying every animation on the page.
  const iconBars=[...button.querySelectorAll('.motion-icon i')];
  iconBars.forEach((bar,i)=>play(bar,[{transform:'scaleY(.45)'},{transform:'scaleY(1.2)',offset:.55},{transform:'scaleY(1)'}],{duration:480,delay:i*65,fill:'backwards',easing}));
  play(button,[{transform:'scale(.96)'},{transform:'scale(1)'}],{duration:350,easing});
  const groups=['metrics','dailyHighlights','comparisonGrid','recoveryGrid','recentWorkouts'].map(id=>document.getElementById(id)).filter(e=>e&&visible(e));
  if(groups.length)cascade(groups[0]);
  else{const hero=document.querySelector('.intro-copy');if(hero&&visible(hero))play(hero,[{opacity:.6,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}],{duration:430,easing})}
  // Re-arm existing charts and groups for the next viewport entry when
  // effects were disabled during the initial render.
  for(const e of document.querySelectorAll('.chart'))if(e.querySelector('svg')){
   if(visible(e,.20))draw(e);else if(chartObserver){chartPending.set(e,chartKeys.get(e));chartObserver.observe(e)}
  }
  for(const id of ['metrics','dailyHighlights','comparisonGrid','recoveryGrid','routeDays','recentWorkouts','calendarDays','dailyWorkoutList']){
   const e=document.getElementById(id);if(e&&e.children.length&&!visible(e)&&groupObserver){groupPending.set(e,sectionKeys.get(e));groupObserver.observe(e)}
  }
  const container=document.getElementById('journeyRing'),state=container&&ringStates.get(container);
  if(state){state.seen=false;state.from=state.circumference;if(visible(container,.28))drawRing(container);else ringObserver?.observe(container)}
 }
 function highlight(e){
  play(e,[{outlineColor:'transparent',outlineOffset:'2px'},{outlineColor:'var(--profile-accent,var(--focus))',outlineOffset:'3px'},{outlineColor:'transparent',outlineOffset:'2px'}],{duration:920,easing:'ease-out'});
 }
 sync();
 return {sync,allowed,observePanels,chart,update,section,ring,highlight};
}
