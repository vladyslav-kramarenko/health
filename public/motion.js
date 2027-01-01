// Decorative motion is opt-out and respects the system preference. It never
// changes data, blocks controls, or leaves content hidden if animation fails.
export function createMotion(button,translate){
 const root=document.documentElement,media=matchMedia('(prefers-reduced-motion: reduce)');
 let preference=true;try{preference=localStorage.getItem('health-ui-motion')!=='off'}catch{}
 const active=new Set(),chartKeys=new WeakMap(),observed=new WeakSet(),chartPending=new WeakMap(),sectionKeys=new WeakMap(),running=new WeakMap();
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
  button.setAttribute('aria-label',button.title);button.querySelector('.motion-status').textContent=translate(preference&&!media.matches?'Эффекты вкл.':'Эффекты выкл.');
  if(!allowed())cancel();
 }
 button.addEventListener('click',()=>{if(media.matches)return;preference=!preference;try{localStorage.setItem('health-ui-motion',preference?'on':'off')}catch{}sync()});
 if(media.addEventListener)media.addEventListener('change',sync);else media.addListener(sync);
 const visible=e=>{const b=e.getBoundingClientRect();return b.width>0&&b.height>0&&b.top<innerHeight&&b.bottom>0};
 const reveal=e=>play(e,[{opacity:.72,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0)'}],{duration:360,easing:'cubic-bezier(.2,.72,.2,1)'});
 function draw(container){
  const g=container.querySelector('svg');if(!g)return;
  play(g,[{opacity:.52},{opacity:1}],{duration:280,easing:'ease-out'});
  // Only undashed factual trend paths are drawn in. Dashed estimated or gap
  // connectors keep their meaning and unchanged stroke semantics.
  for(const p of g.querySelectorAll('path[data-draw]')){
   play(p,[{strokeDasharray:'1',strokeDashoffset:'1'},{strokeDasharray:'1',strokeDashoffset:'0'}],{duration:520,easing:'cubic-bezier(.22,.7,.26,1)'});
  }
 }
 const revealObserver=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.isIntersecting){revealObserver.unobserve(entry.target);reveal(entry.target)}
 },{threshold:.04});
 const chartObserver=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.isIntersecting){chartObserver.unobserve(entry.target);if(chartPending.has(entry.target)){chartPending.delete(entry.target);draw(entry.target)}}
 },{threshold:.14});
 function observePanels(elements){for(const e of elements)if(!observed.has(e)){observed.add(e);if(revealObserver)revealObserver.observe(e);else if(visible(e))reveal(e)}}
 function chart(container,key){
  if(!container?.querySelector('svg')||chartKeys.get(container)===key)return;
  chartKeys.set(container,key);
  if(!allowed())return;
  if(visible(container))draw(container);else if(chartObserver){chartPending.set(container,key);chartObserver.observe(container)}
 }
 function update(key,elements){
  if(dataKey===key)return;
  dataKey=key;
  if(!allowed())return;
  for(const e of elements)if(visible(e))play(e,[{opacity:.68,transform:'translateY(3px)'},{opacity:1,transform:'translateY(0)'}],{duration:240,easing:'ease-out'});
 }
 function section(element,key){
  if(sectionKeys.get(element)===key)return;
  sectionKeys.set(element,key);if(visible(element))play(element,[{opacity:.62,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}],{duration:250,easing:'ease-out'});
 }
 function highlight(e){
  play(e,[{outlineColor:'transparent',outlineOffset:'2px'},{outlineColor:'var(--profile-accent,var(--focus))',outlineOffset:'3px'},{outlineColor:'transparent',outlineOffset:'2px'}],{duration:800,easing:'ease-out'});
 }
 sync();
 return {sync,allowed,observePanels,chart,update,section,highlight};
}
