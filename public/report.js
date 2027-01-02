import {journeyStats,periodBounds,movePeriod,historySpan,lastDays,validCustomRange,moveCustomRange} from './journey.js';
import {tr,locale,getLanguage,bindLanguage} from './i18n.js';
import {workoutTypes,workoutsForRow,workoutMarkers,workoutEntries,workoutSummary,workoutTypeOptions} from './workouts.js';
import {previousRange,recordedMetric,workoutCoverage,recoveryMetrics,metricDelta,dailyComparison,weightTrend,sportMetrics,monthCalendar,moveMonth,energyBuckets} from './analytics.js';
import {createMotion} from './motion.js';
import {compactState} from './compact.js';
import {weightTrajectory,recordedEnergyBalance,comparisonDates} from './weight.js';
'use strict';
(() => {
const $=id=>document.getElementById(id), profile=location.pathname.startsWith('/vk')?'vk':'yk';
const statuses={closed:'Закрыт',recorded:'Записано',historical:'Историческая оценка',estimate:'Оценка',open:'Предварительно',missing:'Нет данных'};
const valid=n=>typeof n==='number'&&Number.isFinite(n);
const date=s=>new Date(s+'T00:00:00Z'),iso=d=>d.toISOString().slice(0,10),shift=(d,n)=>iso(new Date(date(d).getTime()+n*86400000));
const diff=(a,b)=>Math.round((date(a)-date(b))/86400000),today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Vancouver',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()),mon=d=>shift(d,-((date(d).getUTCDay()+6)%7));
const fmt=(d,options={day:'numeric',month:'short'})=>d?date(d).toLocaleDateString(locale(),{...options,timeZone:'UTC'}):'—';
const n=(v,k=0)=>valid(v)?v.toLocaleString(locale(),{maximumFractionDigits:k}):'—',signed=(v,k=0)=>valid(v)?(v>0?'+':'')+n(v,k):'—';
const node=(t,cls,txt)=>{let e=document.createElement(t);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e};
const show=(id,t)=>{$(id).textContent=t};
const pageSize=()=>matchMedia('(max-width: 600px)').matches?14:30;
const empty=d=>({date:d,weight:null,food:null,burn:null,protein:null,balance:null,steps:null,sleepMinutes:null,estimated:[],source:{},notes:[],quality:[],status:'missing'});
let rows=[], byDate=new Map(),mode='day',anchor=today(),customRange=lastDays(today()),chartDays=0,chartEnd=null,chartSelection=null,shown=pageSize(),isDemo=false,trajectory=weightTrajectory([]),calcPoints=trajectory.points,lastLoad=null,loaded=false,workoutFilter='all',selectedWorkout=null,trendPoints=new Map(),showCalc=true,energyKind='intake',energyScale='day',recoveryKey='sleepMinutes',calendarFocus=null,calendarPeriod='',compactExpanded=false;
const row=d=>byDate.get(d)||empty(d);
const balance=recordedEnergyBalance;
const rangeLabel=(a,b,full=false)=>fmt(a,{day:'numeric',month:'short',...((full||a.slice(0,4)!==b.slice(0,4))?{year:'numeric'}:{})}).replace(/\s*[гр]\.$/,'')+' — '+fmt(b,{day:'numeric',month:'short',year:'numeric'}).replace(/\s*[гр]\.$/,'');
const historyEnd=()=>rows.at(-1)?.date>today()?today():rows.at(-1)?.date;
const historyDuration=(start=rows[0]?.date,end=historyEnd())=>{const span=historySpan(start,end);if(!span)return '';const plural=new Intl.PluralRules(locale());const word=(value,one,few,many)=>({one,few,many,other:many})[plural.select(value)];const calendar=n(span.days)+' '+word(span.days,tr('календарный день'),tr('календарных дня'),tr('календарных дней'));return span.years>0?span.years+' '+word(span.years,tr('год'),tr('года'),tr('лет'))+(span.months?' '+span.months+tr(' мес.'):'')+' · '+calendar:calendar};
const dateList=(a,b)=>Array.from({length:Math.max(0,Math.min(10000,diff(b,a)+1))},(_,i)=>shift(a,i));
const inPeriod=()=>{if(mode==='all')return rows.length?dateList(rows[0].date,rows.at(-1).date>today()?today():rows.at(-1).date):[];if(mode==='custom')return dateList(...customRange);const [start,end]=periodBounds(mode,anchor);return dateList(start,end>today()?today():end)};
const chartDates=()=>showCalc?comparisonDates(inPeriod(),trajectory,mode):inPeriod();
const labels={day:'День',week:'Неделя',month:'Месяц',custom:'Произвольный период',year:'Год',all:'Вся история'};
const tabIds={day:'daily',week:'weekly',month:'monthly',custom:'customPeriod',year:'yearly',all:'allTime'};
function periodTitle(){if(mode==='all')return rows.length?rangeLabel(rows[0].date,historyEnd(),true):tr('Вся история');if(mode==='custom')return rangeLabel(...customRange,true);if(mode==='day')return fmt(anchor,{day:'numeric',month:'long',year:'numeric'});if(mode==='week'){const [a,b]=periodBounds(mode,anchor);return rangeLabel(a,b)}if(mode==='month'){const str=fmt(anchor,{month:'long',year:'numeric'});return str[0].toUpperCase()+str.slice(1)}return anchor.slice(0,4)+(getLanguage()==='en'?'':tr(' год'))}
const nextAllowed=()=>mode==='custom'?customRange[1]<today():mode!=='all'&&periodBounds(mode,movePeriod(mode,anchor,1))[0]<=today();
const prevAllowed=()=>mode==='custom'?(!rows.length||customRange[0]>rows[0].date):mode!=='all'&&(!rows.length||periodBounds(mode,anchor)[0]>periodBounds(mode,rows[0].date)[0]);
const average=(a,k)=>{const vs=a.map(x=>x[k]).filter(valid);return vs.length?vs.reduce((s,v)=>s+v,0)/vs.length:null};
const total=(a,k)=>{const vs=a.map(x=>x[k]).filter(valid);return vs.length?vs.reduce((s,v)=>s+v,0):null};
const duration=minutes=>{if(!valid(minutes))return '—';const m=Math.round(minutes);return m>=60?Math.floor(m/60)+tr(' ч')+(m%60?' '+m%60+tr(' мин'):''):m+tr(' мин')};
function prepare(data){
  rows=Array.isArray(data)?data.filter(r=>r&&typeof r.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(r.date)).sort((a,b)=>a.date.localeCompare(b.date)):[];
  byDate=new Map(rows.map(r=>[r.date,r]));
  trajectory=weightTrajectory(rows);calcPoints=trajectory.points;trendPoints=weightTrend(rows);
  chartEnd=null;chartSelection=null;shown=pageSize();render();
}
let sourceDescriptor=['Загрузка',''],noticeDescriptor=null;
function sourceState(label,cls=''){
 sourceDescriptor=[label,cls];const e=$('sourceState');e.className='source-state '+cls;
 e.replaceChildren(node('i'),node('span','source-label',tr(label)));e.setAttribute('aria-label',tr(label));e.title=tr(label);
}
function notice(title,text,demo=false,retry=demo){
 noticeDescriptor=[title,text,demo,retry];$('notice').hidden=false;show('noticeTitle',tr(title));show('noticeText',tr(text)+(demo?tr(' Можно посмотреть интерфейс на вымышленных данных.'):''));
 $('demo').hidden=!demo;$('retry').hidden=!retry;$('retry').textContent=tr(isDemo?'Подключить данные':'Повторить попытку');
}
function hideNotice(){$('notice').hidden=true;noticeDescriptor=null}
async function load(){
  const wasDemo=isDemo;isDemo=false;$('retry').disabled=true;document.body.classList.add('syncing');sourceState('Загрузка');hideNotice();if(wasDemo){loaded=false;prepare([])}
  try{
    const res=await fetch('/api/v1/'+profile+'/report',{credentials:'same-origin',cache:'no-store',redirect:'error'});
    let data;try{data=await res.json()}catch{throw Error('access')}
    if(!res.ok||data.profile!==profile)throw Error(data.error||'source_unavailable');
    lastLoad=data.generatedAt;loaded=true;prepare(data.rows);sourceState('Google Sheets','ready');
    if(!rows.length)notice('Нет записей','Таблица подключена, но доступные показатели пока отсутствуют.');
  }catch(err){
    lastLoad=null;loaded=false;prepare([]);sourceState('Нет подключения','error');
    const msg=err.message==='not_configured'?'Доступ к таблице и Cloudflare Access ещё не настроены.':err.message==='forbidden'||err.message==='access'?'Нет разрешения на просмотр этого профиля. Войдите под разрешённым аккаунтом.':'Не удалось получить данные из Google Sheets. Повторите попытку.';
    notice('Данные недоступны',msg,true)
  }finally{$('retry').disabled=false;document.body.classList.remove('syncing');if(!loaded)render()}
}
function demo(){
  isDemo=true;loaded=true;lastLoad=null;let out=[],end=shift(today(),-1);
  for(let i=0;i<60;i++){
    let d=shift(end,i-59),r=empty(d);r.status=i%13===0?'estimate':'recorded';
    if(i%3!==1)r.weight=82-0.025*i+Math.sin(i*.75)*.8;
    r.burn=2150+Math.round(150*Math.sin(i*.62));r.steps=6500+Math.round(2400*Math.sin(i*.4));r.sleepMinutes=440+Math.round(35*Math.cos(i*.5));
    if(i%6===2){const type=profile==='vk'?(Math.floor(i/6)%2===0?'running':'elliptical'):'cycling',duration=45+i%10,distance=type==='elliptical'?null:type==='running'?5+i%3:12+i%8;r.workoutCount=1;r.workouts=[{type,duration,distance,startMinutes:510,avgHR:120,maxHR:140,source:'Demo'}];r.activityMinutes=duration;}
    if(profile==='yk'){if(i%8!==0){r.food=2100+Math.round(200*Math.cos(i*.7));r.protein=100+Math.round(14*Math.sin(i));r.balance=r.burn-r.food;r.estimated=r.status==='estimate'?['food']:[];r.hrv=40+Math.round(8*Math.cos(i*.3))}}
    out.push(r)
  }
  notice('Демонстрационные данные','Все значения на странице вымышлены и не относятся к вашему здоровью. Можно повторно подключиться к Google Sheets.',false,true);
  sourceState('Демо','demo');prepare(out)
}
function metric(label,value,unit,desc,accent=false){
  const div=node('article','metric'+(accent?' accent':''));div.append(node('span','metric-label',tr(label)));
  const v=node('div','metric-value',value);if(unit&&value!=='—')v.append(node('small','', ' '+tr(unit)));div.append(v,node('span','metric-note',tr(desc)));return div;
}
const dayLabels=[['weight','Вес','кг',2],['balance','Баланс энергии','ккал'],['food','Питание','ккал'],['burn','Расход энергии','ккал'],['protein','Белок','г',1],['steps','Шаги',''],['sleepMinutes','Сон','duration'],['active','Активная энергия','ккал'],['activityMinutes','Активность','duration'],['partialBurn','Неполный расход','ккал'],['fat','Жиры','г',1],['carbs','Углеводы','г',1],['sleepScore','Оценка сна',''],['hrv','HRV','мс'],['restingHR','Пульс покоя','уд/мин'],['stress','Стресс',''],['bodyBattery','Body Battery',''],['saunaMinutes','Сауна','duration'],['cyclingCount','Велопоездки',''],['cyclingKm','Велосипед · дистанция','км',1],['cyclingMinutes','Велосипед · время','duration']];
function getDayValue(r,k,unit,decimals){return valid(r[k])?(r.estimated?.includes(k)?'≈ ':'')+(unit==='duration'?duration(r[k]):n(r[k],decimals)):'—'}
function appendDailyComparison(element,r,prior,key,unit,digits=0){
 const c=dailyComparison(r,prior,key,digits,today()),section=node('div','daily-compare');
 const old=displayMetric(c.previous.value,unit,digits),prefix=c.previous.estimated||c.previous.incomplete?'≈ ':'';
 section.append(node('span','daily-prev',fmt(prior.date)+': '+prefix+old));
 if(valid(c.delta)){
  const diff=(c.estimated?'≈ ':'')+(unit==='duration'?(c.delta>0?'+':c.delta<0?'−':'')+duration(Math.abs(c.delta)):signed(c.delta,digits)+(unit?' '+tr(unit):''));
  const badge=node('span','daily-delta',diff);badge.setAttribute('aria-label',tr('Изменение: ')+diff);section.append(badge);
 }else if(c.incomplete)section.append(node('small','daily-compare-note',tr('Неполный день')));
 element.append(section);
}
function renderDaily(){
 const r=row(anchor),prior=row(shift(anchor,-1)),has=r.status!=='missing';
 $('dayComparisonDate').hidden=!has;
 show('dayComparisonDate',tr('Сравнение с: ')+fmt(prior.date,{day:'numeric',month:'long',year:'numeric'})+(prior.status==='missing'?' · '+tr('Нет данных'):''));
 show('dayHeading',anchor===today()?tr('Сегодня'):fmt(anchor,{weekday:'long',day:'numeric',month:'long'}));
 show('daySubtitle',has?(isDemo?tr('Демонстрационные данные · '):tr('Данные Google Sheets · '))+fmt(anchor,{day:'numeric',month:'long',year:'numeric'}):tr('Записей на выбранную дату пока нет'));
 const status=$('dayStatus');status.className='quality-pill '+r.status;status.textContent=tr(statuses[r.status]||'Записано');
 const primary=profile==='yk'?['weight','food','burn','protein','sleepMinutes','steps']:['weight','steps','sleepMinutes','activityMinutes','active','burn'];
 const chosen=primary.map(k=>dayLabels.find(l=>l[0]===k)).filter(Boolean);
 $('dailyHighlights').replaceChildren(...(has?chosen.map(([k,label,unit,decimals])=>{
  const card=metric(label,getDayValue(r,k,unit,decimals),unit==='duration'?'':unit,valid(r[k])?r.source?.[k]||tr('Записано'):tr('Нет данных'),k==='weight');
  appendDailyComparison(card,r,prior,k,unit,decimals);return card
 }):[]));
 if(!has){
   const empty=node('div','day-empty');empty.append(node('strong','',loaded?tr('На эту дату нет записей'):document.body.classList.contains('syncing')?tr('Загрузка дневника…'):tr('Записи пока недоступны')),node('p','sub',loaded?tr('Перейди на другую дату стрелками или через календарь.'):document.body.classList.contains('syncing')?tr('Получаем актуальные записи.'):tr('Повтори попытку подключения.')));$('dailyFields').replaceChildren(empty);
 }else{
   const other=dayLabels.filter(([k])=>!primary.includes(k)&&valid(r[k])&&!(k.startsWith('cycling')&&workoutsForRow(r).length));
   const details=other.map(([k,label,unit,decimals])=>{
    const e=node('div','daily-field'),current=node('div','daily-field-current');
    current.append(node('span','',tr(label)),node('strong','',getDayValue(r,k,unit,decimals)+(unit&&unit!=='duration'?' '+tr(unit):'')));
    e.append(current);appendDailyComparison(e,r,prior,k,unit,decimals);return e
   });
   $('dailyFields').replaceChildren(...details)
 }
 const notes=[...(r.notes||[]),...(r.quality||[]).map(v=>tr(v))];$('dailyNotes').hidden=!notes.length;$('dailyNotes').textContent=notes.join(' · ');
 const workouts=workoutEntries([r]);$('dailyWorkouts').hidden=!workouts.length;$('dailyWorkoutList').replaceChildren(...workouts.map(w=>workoutEntry(w)));
}
function openDayPage(d){mode='day';anchor=d>today()?today():d;resetCharts();render();window.scrollTo({top:0,behavior:'auto'})}
function renderJourney(rs){
 const focus=mode==='all'?today():mode==='custom'?customRange[1]:anchor,weekStart=mon(focus),target=Number($('journeyGoal').value)||5;
 const j=journeyStats(rows,weekStart,today(),target),ready=loaded||isDemo;
 show('journeyDate',rangeLabel(weekStart,shift(weekStart,6)));show('journeyCount',ready?String(j.recorded):'—');show('journeyTarget','/ '+j.target);
 show('journeyPercent',ready?Math.round(j.progress*100)+'%':'—');const ringOffset=320.442*(1-j.progress);$('ringProgress').setAttribute('stroke-dashoffset',String(ringOffset));if(ready)motion.ring($('journeyRing'),weekStart+'|'+j.target+'|'+j.recorded,ringOffset,320.442);
 $('journeyRing').setAttribute('aria-label',ready?j.recorded+tr(' дней с данными из цели ')+j.target:tr('Данные пока не загружены'));
 show('journeyMessage',!ready?tr('Данные пока недоступны.'):j.recorded>=j.target?tr('Цель отметок достигнута. Отлично!'):j.recorded>0?tr('Каждая отметка — часть твоей истории.'):tr('Начни с любой доступной записи. Пропуски в порядке вещей.'));
 $('journey').classList.toggle('goal-complete',ready&&j.recorded>=j.target);
 const dayNames=[tr('Пн'),tr('Вт'),tr('Ср'),tr('Чт'),tr('Пт'),tr('Сб'),tr('Вс')];
 $('routeDays').replaceChildren(...j.days.map((d,i)=>{
  const state=ready?d.state:'empty',b=node('button','route-day '+state);
  b.type='button';b.disabled=state==='future'||!ready;b.setAttribute('aria-label',fmt(d.date,{weekday:'long',day:'numeric',month:'long'})+' · '+(state==='observed'?tr('день с наблюдениями'):state==='partial'?tr('оценочная запись'):state==='future'?tr('будущий день'):tr('нет данных')));
  b.setAttribute('aria-pressed',String(mode==='day'&&d.date===anchor));b.append(node('span','route-weekday',dayNames[i]),node('span','route-point',state==='observed'?'✓':state==='partial'?'≈':state==='future'?'·':String(Number(d.date.slice(-2)))),node('span','route-date',d.date===today()?tr('сегодня'):String(Number(d.date.slice(-2)))));
  if(ready&&d.workouts.length){const {group,label}=sportMarkers(d.workouts,'route');b.append(group);b.setAttribute('aria-label',b.getAttribute('aria-label')+' · '+label);b.title=label;}
  b.onclick=()=>openDayPage(d.date);return b
 }));

 const coverage=j.coverage.filter(c=>c.id!=='food'||profile==='yk'||c.days>0);
 $('coverage').replaceChildren(...coverage.map(c=>{const e=node('div','coverage-item'),p=node('progress');p.max=7;p.value=ready?c.days:0;p.setAttribute('aria-label',tr(c.label)+': '+c.days+tr(' дней'));e.append(node('span','',tr(c.label)),p,node('strong','',ready?String(c.days):'—'));return e}));
 renderWorkoutCard(rs);
}
const workoutLabel=type=>tr(workoutTypes[type]||workoutTypes.other);
function workoutIcon(type){
 const g=svg('svg',{viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':1.65,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'});
 const paths={
  cycling:['M5 17l5-9 5 9H5m10 0l4-11 1 11M8 8h4m5-2h4','M5 21a4 4 0 1 0 0-8 4 4 0 0 0 0 8m15 0a4 4 0 1 0 0-8 4 4 0 0 0 0 8'],
  running:['M15 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4M9 8l4 1 3 3 4 1M13 9l-3 6 5 3 2 3M10 15l-4 4H3'],
  treadmill:['M14 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4M9 9l4-1 3 4 4 1m-7-5-3 6 4 3m-4-3-5 4M3 20h17l1-3m-4-2 3-5h2'],
  walking:['M13 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4m-3 6 3-1 3 4 3 1m-6-5-2 7 4 6m-4-6-4 6'],
  hiking:['M2 20 8 9l4 6 4-12 6 17H2m6-11 2 4'],
  swimming:['M2 17c2-2 4-2 6 0s4 2 6 0 4-2 8 0M2 21c2-2 4-2 6 0s4 2 6 0 4-2 8 0M8 13l4-4 4 3m2-6a2 2 0 1 0 0 4 2 2 0 0 0 0-4'],
  elliptical:['M3 19h17M7 19l3-9 6 9m-6-9-3-6m3 6 7-6m1 0v15M5 16h4m5 0h4'],
  rowing:['M3 20h18M6 15h7l-2-5 6-2m-4 7 4 5m-7-10 3-4m6-3a2 2 0 1 0 0 4 2 2 0 0 0 0-4'],
  strength:['M5 7v10m14-10v10M2 9v6m20-6v6M5 12h14'],
  pilates:['M3 20h18m-15-3 6-9 5 9m-5-9V4m-3 5-5 4m11-4 5 4'],
  yoga:['M12 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4m0 6v6m-8-3 8 3 8-3m-8 3-4 5H2m10-5 4 5h6'],
  breathwork:['M3 7h12c4 0 4-4 0-4M3 12h16c4 0 4 4 0 4h-3m-13 1h8c4 0 4 4 0 4'],
  all:['M2 12h5l3-7 4 14 3-7h5']
 };
 for(const d of paths[type]||paths.all)g.append(svg('path',{d}));
 return g;
}
function sportMarkers(workouts,context){
 const markers=workoutMarkers(workouts),group=node('span','sport-markers '+context+'-sports'+(markers.length===1?' single':' multiple'));
 group.setAttribute('aria-hidden','true');
 const label=markers.map(w=>workoutLabel(w.type)+(w.count>1?' ×'+w.count:'')).join(' · ');
 for(const w of markers){
  const badge=node('span','sport-marker');badge.dataset.sport=w.type;
  badge.title=workoutLabel(w.type)+(w.count>1?' ×'+w.count:'');
  badge.append(workoutIcon(w.type));group.append(badge);
 }
 return {group,label};
}
function startClock(w){
 return valid(w.startMinutes)?new Intl.DateTimeFormat(locale(),{hour:'2-digit',minute:'2-digit',timeZone:'UTC'}).format(new Date(Date.UTC(2000,0,1,0,w.startMinutes))):'';
}
function workoutDate(w){const time=startClock(w);return fmt(w.date,{day:'numeric',month:'short',year:'numeric'})+(time?' · '+time:'')}
function workoutEntry(w){
 const b=node('button','workout-entry');b.type='button';
 const icon=node('span','workout-entry-icon');icon.append(workoutIcon(w.type));
 const text=node('span','workout-entry-copy');
 text.append(node('strong','',workoutLabel(w.type)),node('small','',workoutDate(w)));
 const metrics=node('span','workout-entry-values');
 metrics.append(node('strong','',valid(w.duration)?duration(w.duration):'—'));
 if(valid(w.distance)&&w.distance>0)metrics.append(node('small','',n(w.distance,1)+tr(' км')));
 b.append(icon,text,metrics,node('span','workout-chevron','›'));b.onclick=()=>openWorkout(w);return b;
}
function renderWorkoutCard(rs){
 const ready=loaded||isDemo;
 const available=workoutTypeOptions(rs,rs,profile).filter(o=>o.id==='all'||o.count>0);
 if(!available.some(o=>o.id===workoutFilter))workoutFilter='all';
 const b=sportMetrics(rs,workoutFilter),historical=workoutSummary(rows,workoutFilter),options=available;
 $('workoutFilters').replaceChildren(...options.map(o=>{
  const button=node('button','workout-filter');button.type='button';button.setAttribute('aria-pressed',String(o.id===workoutFilter));
  const icon=workoutIcon(o.id);button.append(icon,node('span','',workoutLabel(o.id)),node('small','',ready?String(o.count):'—'));
  button.onclick=()=>{workoutFilter=o.id;renderWorkoutCard(rs)};return button
 }));
 $('workoutHeroIcon').replaceChildren(workoutIcon(workoutFilter==='all'?(profile==='vk'?'running':'cycling'):workoutFilter));
 show('bikePeriod',periodTitle());show('bikeCount',ready?String(b.count):'—');
 show('workoutCountLabel',workoutFilter==='cycling'?tr('поездок с записью'):tr('тренировок с записью'));
 const mixed=workoutFilter==='all'||['elliptical','strength','pilates','yoga','breathwork','other'].includes(workoutFilter)&&b.distance.known===0;
 show('workoutDistanceLabel',mixed?tr('Дней с тренировками'):tr('Километры'));
 show('bikeKm',!ready?'—':mixed?String(b.days):b.distance.value==null?'—':n(b.distance.value,1)+tr(' км'));
 show('bikeTime',b.duration.value==null?'—':duration(b.duration.value));
 show('bikeKmNote',!mixed&&b.count&&b.distance.known<b.count?tr('Дистанция: ')+b.distance.known+tr(' из ')+b.count:'');
 show('bikeTimeNote',b.count&&b.duration.known<b.count?tr('Время: ')+b.duration.known+tr(' из ')+b.count:'');
 $('recentWorkouts').replaceChildren(...(ready?b.entries.slice(0,3).map(workoutEntry):[]));
 renderSportAnalytics(rs,b,ready);
 show('bikeNote',!ready?tr('Ожидаем данные.'):b.count?tr('По записям тренировок.'):historical.count?tr('В выбранном периоде нет тренировок этого вида.'):tr('В истории пока нет записей этого вида.'));
 const latest=b.latest||historical.latest;$('bikeLatest').hidden=!ready||!latest;
 show('bikeLatest',workoutFilter==='cycling'?(b.latest?tr('К последней поездке →'):tr('Последняя поездка в истории →')):(b.latest?tr('К последней тренировке →'):tr('Последняя тренировка в истории →')));
 $('bikeLatest').onclick=()=>{if(latest)openWorkout(latest)};
 $('cycling').classList.toggle('has-ride',ready&&b.count>0);
}
function renderWorkoutDetail(w){
 show('workoutDetailTitle',workoutLabel(w.type));show('workoutDetailDate',workoutDate(w));
 $('workoutDetailName').hidden=!w.name&&!w.rawType;
 show('workoutDetailName',w.name||w.rawType||'');
 const fields=[
  [tr('Длительность'),w.duration, '',true],
  [tr('Дистанция'),w.distance,tr('км')],
  [tr('Средний пульс'),w.avgHR,tr('уд/мин')],
  [tr('Максимальный пульс'),w.maxHR,tr('уд/мин')],
  [tr('Набор высоты'),w.elevation,tr('м')],
  [tr('Расход за тренировку'),w.calories,tr('ккал')]
 ];
 const cards=fields.filter(([,v])=>valid(v)).map(([label,v,unit,isDuration])=>{
  const e=node('div');e.append(node('span','',label),node('strong','',isDuration?duration(v):n(v,1)+(unit?' '+unit:'')));return e
 });
 if(w.indoor!=null){const e=node('div');e.append(node('span','',tr('В помещении')),node('strong','',w.indoor?tr('Да'):tr('Нет')));cards.push(e)}
 $('workoutDetailMetrics').replaceChildren(...cards);
 if(!cards.length)$('workoutDetailMetrics').append(node('p','caption',tr('Дополнительные показатели не записаны.')));
 show('workoutDetailSource',w.individual?tr('Источник: ')+(w.source||'Google Sheets'):tr('Дневная сводка: исходные подробности отдельной тренировки недоступны.'));
}
function openWorkout(w){selectedWorkout=w;renderWorkoutDetail(w);if(!$('workoutDialog').open)$('workoutDialog').showModal()}
$('closeWorkout').onclick=()=>$('workoutDialog').close();
$('workoutOpenDay').onclick=()=>{if(selectedWorkout){$('workoutDialog').close();openDayPage(selectedWorkout.date)}};
function sparkline(values){
 if(values.filter(valid).length<2)return null;
 const W=108,H=29,pad=3,known=values.filter(valid);
 let lo=Math.min(...known),hi=Math.max(...known);if(lo===hi){lo-=1;hi+=1}
 const x=i=>pad+(W-2*pad)*i/Math.max(1,values.length-1),y=v=>pad+(H-2*pad)*(hi-v)/(hi-lo),g=svg('svg',{viewBox:'0 0 '+W+' '+H,'aria-hidden':'true',focusable:'false'});
 let d='',last=null;
 values.forEach((v,i)=>{if(valid(v)){const point=x(i).toFixed(1)+','+y(v).toFixed(1);d+=(i>0&&valid(values[i-1])?'L':'M')+point+' ';last={i,v};}});
 g.append(svg('line',{x1:pad,x2:W-pad,y1:H-pad,y2:H-pad,stroke:'var(--line)','stroke-dasharray':'2 3'}),svg('path',{d,fill:'none',stroke:'currentColor','stroke-width':1.8,'stroke-linecap':'round','stroke-linejoin':'round'}));
 if(last)g.append(svg('circle',{cx:x(last.i),cy:y(last.v),r:2.1,fill:'currentColor'}));
 // Isolated measurements remain visible instead of fabricating a connecting line.
 values.forEach((v,i)=>{if(valid(v)&&!valid(values[i-1])&&!valid(values[i+1]))g.append(svg('circle',{cx:x(i),cy:y(v),r:1.5,fill:'currentColor'}))});
 return g;
}
function addSpark(card,values,label,onClick){
 const spark=sparkline(values);if(!spark)return;
 const visual=node(onClick?'button':'span','metric-sparkline');visual.title=tr('Динамика за период')+' · '+tr(label);
 if(onClick){visual.type='button';visual.setAttribute('aria-label',tr('Показать динамику: ')+tr(label));visual.onclick=onClick}
 else visual.setAttribute('aria-hidden','true');
 visual.append(spark);
 if(onClick)visual.append(node('span','spark-arrow','›'));
 card.append(visual);
}
function jumpPanel(id,focus=false){
 const target=$(id);if(!target||target.hidden||!target.getClientRects().length)return;
 const header=document.querySelector('.top'),bar=document.querySelector('.period-bar'),offset=header.getBoundingClientRect().height+bar.getBoundingClientRect().height+12;
 window.scrollTo({top:Math.max(0,target.getBoundingClientRect().top+scrollY-offset),behavior:'auto'});
 if(focus){target.tabIndex=-1;target.focus({preventScroll:true})}
 
}
function updateQuickNav(){
 for(const b of document.querySelectorAll('[data-section]')){
  const id=b.dataset.section==='overview'?(mode==='day'?'dailyView':'metrics'):b.dataset.section,target=$(id);
  b.hidden=!target||!target.getClientRects().length;
  if(b.tagName==='A')b.href='#'+id;
  b.onclick=e=>{e.preventDefault();jumpPanel(id,b.tagName==='A')};
 }
}
function renderMetrics(rs){
  const seen=rs.filter(r=>r.status!=='missing'),balances=rs.map(balance).filter(valid),sum=balances.length?balances.reduce((a,b)=>a+b,0):null;
  const weights=rs.filter(r=>valid(r.weight)),latest=weights.at(-1),first=weights[0];
  const delta=weights.length>1?latest.weight-first.weight:null;
  const avgProtein=average(rs.filter(r=>!r.estimated?.includes('protein')),'protein');
  const hasNutrition=rs.some(r=>valid(r.food)||valid(r.protein)),showActivity=profile==='vk'&&!hasNutrition&&!balances.length,workouts=workoutSummary(rs);
  const m=[metric(tr('Последний вес'),n(latest?.weight,2),tr('кг'),latest?tr('На ')+fmt(latest.date):tr('Нет измерений'),true),
    metric(tr('Изменение веса'),signed(delta,2),tr('кг'),first&&latest&&first!==latest?fmt(first.date)+' — '+fmt(latest.date):tr('По измерениям периода')),
    showActivity?metric('Время тренировок',duration(workouts.duration.value),'',workouts.duration.known+' '+tr('из')+' '+workouts.count+' '+tr('тренировок')):metric(tr('Баланс периода'),signed(sum),tr('ккал'),balances.length?balances.length+tr(' учтённых дней')+' · '+tr(sum===0?'Нулевой баланс':sum>0?'Дефицит':'Профицит'):tr('Недостаточно данных')),
    hasNutrition?metric(tr('Средний белок'),n(avgProtein,1),tr('г'),tr('Без неполных записей')):metric(tr('Средние шаги'),n(average(seen,'steps')),'',tr('По доступным дням'))];
  addSpark(m[0],rs.map(r=>recordedMetric([r],'weight').value),'Вес',()=>jumpPanel('weightPanel'));
  addSpark(m[1],rs.map(r=>trendPoints.get(r.date)?.value),'Среднее за 7 дней',()=>jumpPanel('weightPanel'));
  if(showActivity)addSpark(m[2],rs.map(r=>workoutSummary([r]).duration.value),'Время тренировок',()=>jumpPanel('cycling'));
  else addSpark(m[2],rs.map(balance),'Баланс',()=>{energyKind='balance';renderEnergy(rs);jumpPanel('energyPanel')});
  if(hasNutrition)addSpark(m[3],rs.map(r=>recordedMetric([r],'protein').value),'Белок',()=>{energyKind='protein';renderEnergy(rs);jumpPanel('energyPanel')});
  else addSpark(m[3],rs.map(r=>recordedMetric([r],'steps').value),'Шаги');
  $('metrics').replaceChildren(...m);
}
function renderSummary(rs){
  let sum=rs.map(balance).filter(valid),value=sum.length?sum.reduce((a,b)=>a+b,0):null;
  const fields=[
    [tr('Питание'),total(rs,'food'),tr('ккал'),rs.filter(r=>valid(r.food)).length],
    [tr('Расход'),total(rs,'burn'),tr('ккал'),rs.filter(r=>valid(r.burn)).length],
    [tr('Накопленный баланс'),value,tr('ккал'),sum.length,true],
    [tr('Средний баланс'),sum.length?value/sum.length:null,tr('ккал/день'),null,true],
    [tr('Средний сон'),average(rs,'sleepMinutes'),'duration',null],
    [tr('Дней с данными'),rs.filter(r=>r.status!=='missing').length,tr('из ')+rs.length,null],
    [tr('Предварительные / оценки'),rs.filter(r=>['open','estimate','historical'].includes(r.status)).length,tr('дней'),null]
  ];
  $('summary').replaceChildren(...fields.map(([label,v,unit,count,sign])=>{
    const div=node('div','summary-row');if(count!=null)label+=' · '+count+tr(' дн.');
    div.append(node('span','',label),node('strong','',unit==='duration'?duration(v):valid(v)?(sign?signed(v):n(v))+' '+unit:'—'));return div
  }));
}
const ns='http://www.w3.org/2000/svg';
function svg(t,attrs={},txt){const e=document.createElementNS(ns,t);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(txt!==undefined)e.textContent=txt;return e}
function chartEmpty(container,message){container.replaceChildren(node('div','empty-chart',message))}
const color={ink:'var(--muted)',grid:'var(--chart-grid)',actual:'var(--green)',calc:'var(--blue)',paper:'var(--paper)'};
const graph=(width,height,aria)=>svg('svg',{viewBox:'0 0 '+width+' '+height,role:'img','aria-label':aria});
function renderWeight(ds){
  $('calcToggle').hidden=!trajectory.points.size;$('calcLegend').hidden=$('calcReadout').hidden=$('deltaReadout').hidden=!showCalc||!trajectory.points.size;document.querySelector('.chart-nav').hidden=chartDays===0;
  if(!ds.length){chartEmpty($('weightChart'),tr('Нет измерений за выбранный период'));show('chartRange','—');updateReadout(null);$('chartPrev').disabled=$('chartNext').disabled=$('scrub').disabled=true;return}
  const fullStart=ds[0],fullEnd=ds.at(-1);
  if(!chartEnd||chartEnd>fullEnd||chartEnd<fullStart)chartEnd=fullEnd;
  const d0=chartDays?shift(chartEnd,-chartDays+1):fullStart,start=d0<fullStart?fullStart:d0,end=chartDays?chartEnd:fullEnd;
  const visible=dateList(start,end);
  show('chartRange',rangeLabel(start,end));$('chartPrev').disabled=!chartDays||start===fullStart;$('chartNext').disabled=!chartDays||end===fullEnd;
  if(!chartSelection||chartSelection<start||chartSelection>end)chartSelection=visible.filter(d=>valid(row(d).weight)).at(-1)||visible.filter(d=>calcPoints.has(d)).at(-1)||end;
  const measurements=visible.map((d,i)=>({i,d,v:row(d).weight})).filter(p=>valid(p.v)),calcs=showCalc?visible.map((d,i)=>({i,d,v:calcPoints.get(d)?.weight})).filter(p=>valid(p.v)):[],trends=visible.map((d,i)=>({i,d,v:trendPoints.get(d)?.value})).filter(p=>valid(p.v));
  const values=[...measurements.map(p=>p.v),...calcs.map(p=>p.v),...trends.map(p=>p.v)];
  const slider=$('scrub');slider.max=String(visible.length-1);slider.value=String(Math.max(0,visible.indexOf(chartSelection)));slider.disabled=visible.length<2;
  slider.oninput=()=>{chartSelection=visible[Number(slider.value)];renderWeight(ds)};
  updateReadout(chartSelection);
  if(!values.length){chartEmpty($('weightChart'),tr('Нет измерений за выбранный отрезок'));return}
  const W=Math.max(320,Math.round($('weightChart').clientWidth)),H=W<500?236:295,L=46,R=12,T=12,B=29;
  let lo=Math.min(...values),hi=Math.max(...values),pad=Math.max(.35,(hi-lo)*.12);lo-=pad;hi+=pad;
  const x=i=>L+(W-L-R)*(visible.length===1?.5:i/(visible.length-1)),y=v=>T+(H-T-B)*(hi-v)/(hi-lo);
  const g=graph(W,H,tr('Динамика веса'));
  for(let i=0;i<=4;i++){const v=lo+(hi-lo)*i/4,yy=y(v);g.append(svg('line',{x1:L,y1:yy,x2:W-R,y2:yy,stroke:color.grid,'stroke-dasharray':'3 4'}),svg('text',{x:L-7,y:yy+4,'text-anchor':'end',fill:color.ink,'font-size':11},n(v,1)))}
  const ticks=Math.min(W<500?4:7,visible.length),indices=new Set(Array.from({length:ticks},(_,i)=>Math.round(i*(visible.length-1)/Math.max(1,ticks-1))));
  for(const i of indices)g.append(svg('text',{x:x(i),y:H-7,fill:color.ink,'font-size':11,'text-anchor':i===0?'start':i===visible.length-1?'end':'middle'},fmt(visible[i])));
  function series(points,stroke,calculated,isTrend=false){
    // Measurement gaps may be joined with a dotted connector. Calculated
    // values are never connected across an unknown or open day's balance.
    let path='',gap='';
    for(let i=1;i<points.length;i++){
      const prev=points[i-1],next=points[i],segment='M'+x(prev.i)+','+y(prev.v)+' L'+x(next.i)+','+y(next.v)+' ';
      if(next.i-prev.i===1)path+=segment;else if(!calculated)gap+=segment;
    }
    if(path)g.append(svg('path',{d:path,fill:'none',stroke,'stroke-width':isTrend?3.1:calculated?2.3:2.2,'stroke-linecap':'round',...(calculated?{'stroke-dasharray':'6 5'}:{})}));
    if(gap)g.append(svg('path',{d:gap,fill:'none',stroke,'stroke-width':2.2,'stroke-dasharray':'3 5','stroke-linecap':'round',opacity:.8}));
    for(const p of points)if((!isTrend&&(!calculated||points.length<60))||p.d===chartSelection)g.append(svg('circle',{cx:x(p.i),cy:y(p.v),r:p.d===chartSelection?4.2:2.6,fill:stroke,stroke:color.paper,'stroke-width':1}));
  }
  series(calcs,color.calc,true);series(measurements,color.actual,false);series(trends,'var(--profile-accent,var(--ink))',false,true);
  const i=visible.indexOf(chartSelection);if(i>=0)g.append(svg('line',{x1:x(i),x2:x(i),y1:T,y2:H-B,stroke:color.ink,'stroke-dasharray':'2 4'}));
  g.append(svg('rect',{x:L,y:T,width:W-L-R,height:H-T-B,fill:'transparent',class:'hit'}));
  // Convert pointer to a selected calendar day; slider provides a keyboard/touch equivalent.
  g.addEventListener('pointerdown',event=>{const rect=g.getBoundingClientRect(),px=(event.clientX-rect.left)*W/rect.width;const i=Math.min(visible.length-1,Math.max(0,Math.round((px-L)/(W-L-R)*(visible.length-1))));chartSelection=visible[i];renderWeight(ds)});
  $('weightChart').replaceChildren(g);
}
function updateReadout(d){
  show('weightDate',d?fmt(d,{day:'numeric',month:'short',year:'numeric'}):'—');
  const w=d?row(d).weight:null,c=d?calcPoints.get(d):null,trend=d?trendPoints.get(d):null;show('selectedTrend',trend?n(trend.value,2)+tr(' кг'):'—');$('selectedTrend').title=trend?trend.count+' '+tr('измерений за 7 календарных дней'):'';show('selectedWeight',valid(w)?n(w,2)+tr(' кг'):'—');
  show('selectedCalc',c?n(c.weight,2)+tr(' кг'):'—');show('selectedDelta',valid(w)&&c?signed(w-c.weight,2)+tr(' кг'):'—');
  const base=trajectory.baseline;
  const start=base?tr('Исходное измерение: ')+fmt(base.date,{day:'numeric',month:'long',year:'numeric'})+' · '+n(base.weight,2)+tr(' кг. '):tr('Расчёт недоступен: нет исходного измерения в периоде учёта питания. ');
  show('weightNote',tr('Среднее за 7 дней: не менее двух фактических измерений; пропуски не заменяются. ') +(showCalc&&trajectory.points.size?start+(c?tr('Учтено дней: ')+c.count+(c.missing?tr(' · Пропуски: ')+c.missing:'')+(c.estimated?tr(' · Оценки: ')+c.estimated:'')+'. ':'')+tr('Расчётная линия — арифметическая иллюстрация, не прогноз и не цель.') :''));
}
function renderEnergy(rs){
 const keys=energyKind==='intake'?['food','burn']:[energyKind],weekly=energyScale==='week'||rs.length>90;
 const points=energyBuckets(rs,weekly),labels={food:'Питание',burn:'Расход',balance:'Баланс',protein:'Белок'};
 show('energyHeading',tr(energyKind==='intake'?'Питание и расход':energyKind==='balance'?'Энергетический баланс':'Потребление белка'));
 show('energyUnit',tr(energyKind==='protein'?(weekly?'Средние г/день':'Граммы по дням'):(weekly?'Средние ккал/день':'Ккал по дням')));
 $('energyLegend').hidden=energyKind!=='intake';$('energyReadout').hidden=true;
 for(const b of document.querySelectorAll('[data-energy]')){const active=b.dataset.energy===energyKind;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))}
 for(const b of document.querySelectorAll('[data-scale]')){const active=b.dataset.scale===(weekly?'week':'day');b.disabled=b.dataset.scale==='day'&&rs.length>90;b.title=b.disabled?tr('Для длинного периода доступна недельная группировка.'):'';b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))}
 const values=points.flatMap(p=>keys.map(k=>p[k].value).filter(valid));
 if(!values.length){chartEmpty($('energyChart'),tr('Нет данных за период'));show('energyNote',energyKind==='balance'?tr('Баланс = расход − питание: + дефицит, − профицит.'):tr('Показатель пока не записан в источнике.'));return}
 const W=Math.max(320,Math.round($('energyChart').clientWidth)),H=230,L=47,R=12,T=13,B=29,g=graph(W,H,tr(energyKind==='intake'?'Питание и расход энергии':labels[energyKind]));
 const rounding=energyKind==='protein'?25:500,hi=Math.max(rounding,Math.ceil(Math.max(...values,0)/rounding)*rounding),lo=Math.min(0,Math.floor(Math.min(...values,0)/rounding)*rounding);
 const y=v=>T+(H-T-B)*(hi-v)/(hi-lo),step=(W-L-R)/points.length,bar=Math.min(keys.length===2?12:22,step*.8/keys.length);
 for(let i=0;i<=4;i++){const v=lo+(hi-lo)*i/4;g.append(svg('line',{x1:L,y1:y(v),x2:W-R,y2:y(v),stroke:color.grid,'stroke-dasharray':'3 4'}),svg('text',{x:L-7,y:y(v)+4,'text-anchor':'end',fill:color.ink,'font-size':10},n(v)))}
 if(lo<0)g.append(svg('line',{x1:L,y1:y(0),x2:W-R,y2:y(0),stroke:color.ink,'stroke-width':1}));
 const unit=energyKind==='protein'?tr('г'):tr('ккал');
 function select(p){show('energyReadout',fmt(p.date,{day:'numeric',month:'short',year:'numeric'})+' · '+keys.map(k=>tr(labels[k])+': '+(valid(p[k].value)?(k==='balance'?signed(p[k].value):n(p[k].value,1))+' '+unit+' · '+p[k].count+tr(' дн.'):'—')).join(' / '));$('energyReadout').hidden=false}
 points.forEach((p,i)=>{
  const center=L+step*(i+.5);
  keys.forEach((k,j)=>{const v=p[k];if(valid(v.value)){const fill=k==='food'?color.calc:k==='burn'?color.actual:k==='protein'?'var(--profile-accent,var(--blue))':v.value>=0?'var(--blue)':'var(--muted)',rect=svg('rect',{x:center-bar*keys.length/2+j*bar,y:Math.min(y(0),y(v.value)),width:Math.max(1,bar-1),height:Math.max(1,Math.abs(y(0)-y(v.value))),fill,rx:1,opacity:v.estimated?.65:1});rect.append(svg('title',{},fmt(p.date)+': '+tr(labels[k])+' '+n(v.value,1)+' '+unit+' · '+v.count+tr(' дн.')));g.append(rect)}});
  const skip=Math.max(1,Math.ceil(points.length/(W<500?5:8)));if(i%skip===0)g.append(svg('text',{x:center,y:H-7,fill:color.ink,'font-size':10,'text-anchor':'middle'},fmt(p.date)));
 });
 g.addEventListener('pointerdown',e=>{const box=g.getBoundingClientRect(),i=Math.min(points.length-1,Math.max(0,Math.floor(((e.clientX-box.left)*W/box.width-L)/step)));select(points[i])});$('energyChart').replaceChildren(g);
 const coverage=keys.map(k=>tr(labels[k])+': '+points.reduce((a,p)=>a+p[k].count,0)+tr(' дн.')).join(' · ');
 show('energyNote',(weekly?tr('Средние по неделям / группам недель. '):tr('По дням. '))+coverage+'. '+tr('Уменьшенная непрозрачность обозначает оценочные данные.')+(energyKind==='balance'?' '+tr('Баланс = расход − питание: + дефицит, − профицит. Предварительные дни исключены.'):''));
}
const recoveryFields=[
 ['sleepMinutes','Средний сон','duration',0],['hrv','HRV','мс',1],['restingHR','Пульс покоя','уд/мин',0],
 ['sleepScore','Оценка сна','',0],['bodyBattery','Body Battery','',0],['stress','Стресс','',0]
];
function displayMetric(v,unit,decimals=0){return !valid(v)?'—':unit==='duration'?duration(v):n(v,decimals)+(unit?' '+tr(unit):'')}
const countNote=(count,days)=>count+' '+tr('из')+' '+days+' '+tr('дней');
function renderComparison(ds,rs){
 const panel=$('comparisonPanel');panel.hidden=mode==='day'||mode==='all'||!ds.length;if(panel.hidden)return;
 const previous=previousRange(ds),before=dateList(...previous).map(row),coverage=rs.filter(r=>r.status!=='missing').length,priorCoverage=before.filter(r=>r.status!=='missing').length;
 show('comparisonRange',rangeLabel(ds[0],ds.at(-1),true)+' / '+rangeLabel(...previous,true));
 const fields=[['weight','Средний вес','кг',1],['steps','Средние шаги','',0],['sleepMinutes','Средний сон','duration',0],['restingHR','Пульс покоя','уд/мин',0],['hrv','HRV','мс',1]];
 const metrics=fields.map(([key,label,unit,digits])=>({label,unit,digits,a:recordedMetric(rs,key),b:recordedMetric(before,key)}));
 const a=workoutCoverage(rs),b=workoutCoverage(before);
 metrics.push({label:'Тренировки',unit:'',digits:0,a:{value:coverage?a.count:null,count:coverage},b:{value:priorCoverage?b.count:null,count:priorCoverage}},
 {label:'Время тренировок',unit:'duration',digits:0,a:{value:a.duration.value,count:a.duration.known},b:{value:b.duration.value,count:b.duration.known},session:true});
 $('comparisonGrid').replaceChildren(...metrics.map(({label,unit,digits,a,b,session})=>{
  const card=node('article','comparison-metric'),head=node('span','comparison-label',tr(label));
  const delta=metricDelta(a.value,b.value,digits);
  const change=valid(delta)?(unit==='duration'?(delta>0?'+':delta<0?'−':'')+duration(Math.abs(delta)):signed(delta,digits)+(unit?' '+tr(unit):'')):'—';
  const value=node('strong','comparison-value',displayMetric(a.value,unit,digits)),prev=node('span','comparison-prev',tr('Ранее: ')+displayMetric(b.value,unit,digits));
  const diff=node('span','comparison-change',change);
  diff.setAttribute('aria-label',tr('Изменение: ')+change);card.append(head,value,prev,diff,node('small','comparison-coverage',session?a.count+' / '+b.count+' '+tr('тренировок с длительностью'):tr('Записей: ')+a.count+'/'+ds.length+' · '+tr('ранее ')+b.count+'/'+before.length));return card
 }));
 show('comparisonNote',tr('Предыдущий интервал такой же длительности. Сравниваются только записанные значения; ± не означает успех или неудачу.'));
}
function miniLine(container,points,label,format,accent='var(--profile-accent,var(--green))',select=null){
 const values=points.map(p=>p.v).filter(valid);if(!values.length){chartEmpty(container,tr('Нет данных за период'));return}
 const W=Math.max(300,Math.round(container.clientWidth||330)),H=155,L=47,R=10,T=11,B=25,g=graph(W,H,label);
 let lo=Math.min(...values),hi=Math.max(...values),pad=Math.max((hi-lo)*.16,Math.abs(hi)*.025,.1);lo-=pad;hi+=pad;
 const x=i=>L+(W-L-R)*(points.length===1?.5:i/(points.length-1)),y=v=>T+(H-T-B)*(hi-v)/(hi-lo);
 for(let i=0;i<3;i++){const v=lo+(hi-lo)*i/2;g.append(svg('line',{x1:L,y1:y(v),x2:W-R,y2:y(v),stroke:color.grid,'stroke-dasharray':'3 4'}),svg('text',{x:L-5,y:y(v)+3,'font-size':10,'text-anchor':'end',fill:color.ink},format(v)))}
 let path='';points.forEach((p,i)=>{if(!valid(p.v))return;if(i>0&&valid(points[i-1].v))path+='M'+x(i-1)+','+y(points[i-1].v)+'L'+x(i)+','+y(p.v)+' ';});
 if(path)g.append(svg('path',{d:path,stroke:accent,'stroke-width':2.3,fill:'none','stroke-linecap':'round'}));
 points.forEach((p,i)=>{if(valid(p.v)){const dot=svg('circle',{cx:x(i),cy:y(p.v),r:points.length>120?1.4:2.8,fill:accent});dot.append(svg('title',{},fmt(p.date)+': '+format(p.v)));g.append(dot)}if(p.workouts)g.append(svg('circle',{cx:x(i),cy:H-B+4,r:2.2,fill:'var(--blue)'}));});
 const ticks=new Set(Array.from({length:Math.min(points.length,W<500?4:6)},(_,i)=>Math.round(i*(points.length-1)/Math.max(1,Math.min(points.length,W<500?4:6)-1))));
 for(const i of ticks)g.append(svg('text',{x:x(i),y:H-5,fill:color.ink,'font-size':10,'text-anchor':i===0?'start':i===points.length-1?'end':'middle'},fmt(points[i].date)));
 if(select)g.addEventListener('pointerdown',e=>{const box=g.getBoundingClientRect(),i=Math.min(points.length-1,Math.max(0,Math.round(((e.clientX-box.left)*W/box.width-L)/(W-L-R)*(points.length-1))));select(points[i])});
 container.replaceChildren(g);
}
function renderRecovery(ds,rs){
 const ready=loaded||isDemo,days=ds.length;
 const previous=mode==='all'?null:previousRange(ds),prior=previous?dateList(...previous).map(row):[];
 const current=recoveryMetrics(rs),reference=recoveryMetrics(prior);
 show('recoveryRange',periodTitle());show('recoveryPrevious',previous?tr('Сравнение с: ')+rangeLabel(...previous,true):tr('Для всей истории предыдущий период недоступен.'));
 const fields=recoveryFields.filter(([key],i)=>i<3||rows.some(r=>valid(r[key])));
 const makeCard=(key,label,unit,digits,accent=false)=>{
  const a=current[key],b=reference[key],daysNote=key==='withoutWorkout'?tr('Из дней с данными: ')+a.count:countNote(a.count,days);
  const c=metric(label,unit==='duration'?displayMetric(a.value,unit):n(a.value,digits),unit==='duration'?'':unit,ready?daysNote:tr('Ожидаем данные.'),accent);
  if(ready&&fields.some(([k])=>k===key))addSpark(c,rs.map(r=>recordedMetric([r],key).value),label,()=>{
    recoveryKey=key;renderRecovery(ds,rs);jumpPanel('recoveryTrend');
  });
  if(previous&&ready){
    const section=node('div','recovery-compare'),diff=metricDelta(a.value,b.value,digits);
    const previousText=node('span','recovery-previous-value',tr('Ранее: ')+displayMetric(b.value,unit,digits));
    section.append(previousText,node('small','recovery-previous-coverage',countNote(b.count,prior.length)));
    if(valid(diff)){
      const label=unit==='duration'?(diff>0?'+':diff<0?'−':'')+duration(Math.abs(diff)):signed(diff,digits)+(unit?' '+tr(unit):'');
      const chip=node('span','recovery-delta',label);chip.setAttribute('aria-label',tr('Изменение: ')+label);section.append(chip);
    }
    c.append(section);
  }
  return c;
 };
 const cards=fields.map(([key,label,unit,digits])=>makeCard(key,label,unit,digits,key==='sleepMinutes'));
 cards.push(makeCard('withoutWorkout','Без записи тренировки','',0));
 if(rows.some(r=>valid(r.saunaMinutes)))cards.push(makeCard('saunaMinutes','Сауна','duration',0));
 $('recoveryGrid').replaceChildren(...cards);
 const options=fields.filter(([key])=>rs.some(r=>valid(r[key])&&!r.estimated?.includes(key)));
 $('recoveryTrend').hidden=days<2||!options.length;
 if(!$('recoveryTrend').hidden){
  if(!options.some(([key])=>key===recoveryKey))recoveryKey=options[0][0];
  $('recoverySelect').replaceChildren(...options.map(([key,label])=>{const o=node('option','',tr(label));o.value=key;return o}));$('recoverySelect').value=recoveryKey;
  const [key,label,unit,digits]=options.find(([key])=>key===recoveryKey),points=rs.map(r=>({date:r.date,v:recordedMetric([r],key).value,workouts:workoutsForRow(r).length}));
  const f=v=>unit==='duration'?n(v/60,1)+tr(' ч'):n(v,digits||1);
  show('recoveryNote',tr('Точки под графиком — дни с записанными тренировками. Нажмите на график для просмотра значения.'));
  miniLine($('recoveryChart'),points,tr(label),f,'var(--profile-accent,var(--green))',p=>show('recoveryNote',fmt(p.date,{day:'numeric',month:'short',year:'numeric'})+' · '+displayMetric(p.v,unit,digits)+(p.workouts?' · '+tr('Тренировка'):'')));
 }
 show('recoveryCoverage',tr('Только записанные показатели. Отсутствие записи о тренировке не подтверждает день отдыха. Сравнение с личной историей, не медицинская оценка.'));
}
function renderSportAnalytics(rs,b,ready){
 const dist=$('workoutDistribution'),stats=$('sportStats'),trend=$('sportTrend');
 dist.replaceChildren();stats.replaceChildren();trend.hidden=true;
 if(!ready||!b.count)return;
 if(workoutFilter==='all'){
  const heading=node('h3','',tr('Распределение тренировок'));dist.append(heading);
  for(const item of b.distribution){
   const button=node('button','sport-distribution-row'),icon=workoutIcon(item.type),progress=node('progress');progress.max=b.count;progress.value=item.count;
   progress.setAttribute('aria-label',workoutLabel(item.type)+': '+item.count);button.type='button';button.append(icon,node('span','',workoutLabel(item.type)),progress,node('strong','',item.count));button.onclick=()=>{workoutFilter=item.type;renderWorkoutCard(rs)};dist.append(button)
  }
  return;
 }
 const paceTypes=['running','treadmill','walking','hiking'],speedTypes=['cycling','rowing','swimming'];
 const pace=v=>!valid(v)?'—':Math.floor(Math.round(v*60)/60)+':'+String(Math.round(v*60)%60).padStart(2,'0')+' '+tr('мин/км');
 const items=[];
 if(paceTypes.includes(workoutFilter))items.push(['Средний темп',pace(b.pace),b.paired]);
 if(speedTypes.includes(workoutFilter))items.push(['Средняя скорость',displayMetric(b.speed,'км/ч',1),b.paired]);
 if(b.hr.known)items.push(['Средний пульс',displayMetric(b.hr.value,'уд/мин',0),b.hr.known]);
 if(b.elevation.known)items.push(['Набор высоты',displayMetric(b.elevation.value,'м',0),b.elevation.known]);
 stats.replaceChildren(...items.map(([label,value,count])=>{const e=node('div','sport-stat');e.append(node('span','',tr(label)),node('strong','',value),node('small','',count+' '+tr('из')+' '+b.count+' '+tr('тренировок')));return e}));
 const speed=speedTypes.includes(workoutFilter),isPace=paceTypes.includes(workoutFilter);
 const label=isPace?'Динамика темпа':speed?'Динамика скорости':'Длительность тренировок';
 const entries=b.entries.filter(w=>w.individual).slice().reverse(),points=entries.map(w=>({date:w.date,v:isPace||speed?valid(w.distance)&&w.distance>0&&valid(w.duration)&&w.duration>0?(isPace?w.duration/w.distance:w.distance/w.duration*60):null:w.duration}));
 if(points.filter(p=>valid(p.v)).length>=2){
  trend.hidden=false;show('sportTrendTitle',tr(label));const formatter=isPace?v=>pace(v).split(' ')[0]:v=>n(v,1);
  const unit=isPace?tr('мин/км'):speed?tr('км/ч'):tr('мин');
  show('sportTrendNote',unit+' · '+points.filter(p=>valid(p.v)).length+' '+tr('из')+' '+b.count+' '+tr('тренировок'));
  miniLine($('sportChart'),points,tr(label),formatter,'#c7e7fd',p=>show('sportTrendNote',fmt(p.date)+' · '+(valid(p.v)?formatter(p.v)+' '+unit:'—')));
 }
}
function renderCalendar(ds){
 const rangeKey=ds.length?ds[0]+'|'+ds.at(-1):today();
 if(rangeKey!==calendarPeriod||!calendarFocus){calendarPeriod=rangeKey;calendarFocus=(ds.at(-1)||today()).slice(0,7)+'-01'}
 const {start,end,cells}=monthCalendar(calendarFocus),selected=new Set(ds),ready=loaded||isDemo;
 const label=fmt(start,{month:'long',year:'numeric'});show('calendarMonth',label.charAt(0).toUpperCase()+label.slice(1));
 $('calendarPrev').disabled=!rows.length||start<=rows[0].date.slice(0,7)+'-01';$('calendarNext').disabled=end>=today().slice(0,7)+'-01';
 $('calendarWeekdays').replaceChildren(...['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(x=>node('span','',tr(x))));
 let workouts=0,observations=0;
 $('calendarDays').replaceChildren(...cells.map(d=>{
  if(!d)return node('span','calendar-blank');
  const r=row(d),w=ready?workoutsForRow(r):[],has=ready&&r.status!=='missing';
  if(has)observations++;if(w.length)workouts++;
  const button=node('button','calendar-day'+(has?' has-data':'')+(w.length?' has-sport':'')+(selected.has(d)?' selected-period':'')+(d===today()?' calendar-today':''));
  button.type='button';button.disabled=!ready||d>today();button.append(node('span','calendar-date',String(Number(d.slice(-2)))));
  let label=fmt(d,{weekday:'long',day:'numeric',month:'long',year:'numeric'})+' · '+tr(has?'День с данными':'Нет данных');
  if(w.length){const markers=sportMarkers(w,'calendar');button.append(markers.group);label+=' · '+markers.label}
  button.setAttribute('aria-label',label);button.title=label;button.onclick=()=>openDayPage(d);return button
 }));
 
 show('calendarNote',ready?workouts+' '+tr('дней с записанными тренировками')+' · '+observations+' '+tr('дней с данными')+'. '+tr('Подсвечен выбранный период.'):tr('Ожидаем данные.'));
}

function qualityCell(r,k,decimals=0){
  if(k==='burn'&&!valid(r.burn)&&valid(r.partialBurn)){const td=node('td','estimated','≈ '+n(r.partialBurn)+tr(' (част.)'));td.title=tr('Неполный расход Apple, не входит в баланс');return td}
  const v=r[k],td=node('td',r.estimated?.includes(k)?'estimated':'',valid(v)?(r.estimated?.includes(k)?'≈ ':'')+n(v,decimals):'—');
  if(r.source?.[k])td.title=tr(r.source[k]);return td;
}
function renderTable(ds){
  const all=ds.slice().reverse(),list=all.slice(0,shown);
  const trs=list.map(d=>{
    const r=row(d),tableRow=node('tr'),dateCell=node('td'),btn=node('button','date-link',fmt(d,{day:'numeric',month:'short',year:'numeric'}));
    btn.type='button';dateCell.append(btn);
    const workouts=workoutsForRow(r);
    if(workouts.length){const {group,label}=sportMarkers(workouts,'history');btn.append(group);btn.setAttribute('aria-label',btn.textContent+' · '+label);btn.title=label;}
    tableRow.append(dateCell,qualityCell(r,'weight',2),qualityCell(r,'food'),qualityCell(r,'burn'),qualityCell(r,'protein',1));
    tableRow.append(node('td',r.status==='open'||r.estimated?.some(k=>['food','burn'].includes(k))?'estimated':'',valid(r.balance)?(r.status==='open'||r.estimated?.some(k=>['food','burn'].includes(k))?'≈ ':'')+signed(r.balance):'—'));
    const headings=['Вес, кг','Питание, ккал','Расход, ккал','Белок, г','Баланс, ккал'];headings.forEach((h,i)=>tableRow.children[i+1].setAttribute('data-label',tr(h)));
    const s=node('td'),pill=node('span','quality-pill '+r.status,tr(r.status==='open'?'Предв.':statuses[r.status]||statuses.recorded));pill.title=tr(statuses[r.status]||statuses.recorded);s.append(pill);tableRow.append(s);
    tableRow.onclick=()=>openDayPage(d);btn.onclick=event=>{event.stopPropagation();openDayPage(d)};return tableRow
  });
  if(!trs.length){const tableRow=node('tr','empty-row'),td=node('td','caption',tr('Нет записей за период.'));td.colSpan=7;tableRow.append(td);trs.push(tableRow)}
  $('tableRows').replaceChildren(...trs);show('tableCount',all.length?tr('Показано ')+list.length+tr(' из ')+all.length+tr(' дней'):tr('Нет записей'));$('moreRows').hidden=list.length===all.length
}
function openDay(d){
  const r=row(d);show('dialogDate',fmt(d,{day:'numeric',month:'long',year:'numeric'}));
  const labels=[['weight',tr('Вес, кг'),2],['food',tr('Питание, ккал')],['burn',tr('Расход, ккал')],['partialBurn',tr('Неполный расход, ккал')],['protein',tr('Белок, г'),1],['fat',tr('Жиры, г'),1],['carbs',tr('Углеводы, г'),1],['steps',tr('Шаги')],['sleepMinutes',tr('Сон')],['sleepScore',tr('Оценка сна')],['hrv',tr('HRV, мс')],['restingHR',tr('Пульс покоя')],['stress',tr('Стресс')],['bodyBattery','Body Battery'],['activityMinutes',tr('Тренировки, мин')],['saunaMinutes',tr('Сауна, мин')],['cyclingCount',tr('Велопоездки')],['cyclingKm',tr('Велосипед, км'),1],['cyclingMinutes',tr('Велосипед, мин')]];
  $('dayMetrics').replaceChildren(...labels.filter(([k])=>valid(r[k])).map(([k,label,decimals])=>{
    const e=node('div');e.append(node('span','',label),node('strong','', (r.estimated?.includes(k)?'≈ ':'')+(k==='sleepMinutes'?duration(r[k]):n(r[k],decimals))),node('small','',tr(r.source?.[k]||'')));return e
  }));
  if(!$('dayMetrics').children.length)$('dayMetrics').append(node('p','caption',tr('Нет измерений.')));
  const details=[tr(statuses[r.status]||'Нет данных'),...(r.notes||[]),...(r.quality||[]).map(v=>tr(v))].filter(Boolean);
  $('dayDetails').replaceChildren(node('p','notes',details.join('\n')));$('dayDialog').showModal()
}
function resetCharts(){chartEnd=null;chartSelection=null;shown=pageSize()}
function render(){
  const ds=inPeriod(),rs=ds.map(row),isDay=mode==='day';
  show('periodLabel',isDay?(anchor===today()?tr('Сегодня · Данные дня'):tr('Дневной отчёт')):(mode==='custom'&&customRange[1]===today()&&historySpan(...customRange).days===30?tr('Последние 30 дней'):tr(labels[mode]))+tr(' · Обзор данных'));show('rangeLabel',periodTitle());
  $('periodNav').classList.toggle('all-history',mode==='all');const span=mode==='all'?historyDuration():mode==='custom'?historyDuration(...customRange):'';show('rangeDuration',span);$('rangeDuration').hidden=!span;
  for(const [key,id] of Object.entries(tabIds)){const el=$(id);el.classList.toggle('active',mode===key);el.setAttribute('aria-pressed',String(mode===key))}
  $('prev').disabled=!prevAllowed();$('next').disabled=!nextAllowed();$('periodTools').hidden=mode==='all'||mode==='custom';$('customTools').hidden=mode!=='custom';$('customFrom').value=customRange[0];$('customTo').value=customRange[1];$('customFrom').max=$('customTo').max=today();$('customError').hidden=true;for(const id of ['customFrom','customTo'])$(id).removeAttribute('aria-invalid');show('customPeriod',historySpan(...customRange).days===30?tr('30 дней'):tr('Период'));$('datePicker').value=anchor;$('datePicker').max=today();
  $('today').textContent={day:tr('Сегодня'),week:tr('Эта неделя'),month:tr('Этот месяц'),year:tr('Этот год')}[mode]||tr('Сегодня');
  $('dailyView').hidden=!isDay;$('analysisView').hidden=isDay;$('metrics').hidden=isDay;$('weightPanel').hidden=isDay;
  if(isDay)renderDaily();else{renderMetrics(rs);renderSummary(rs);renderWeight(chartDates());renderEnergy(rs);renderTable(ds)}
  renderJourney(rs);renderComparison(ds,rs);renderRecovery(ds,rs);renderCalendar(ds);updateCompact();updateQuickNav();
  
  show('footerSource',isDemo?tr('Вымышленные данные · Демо'):lastLoad?tr('Google Sheets · Обновлено ')+new Date(lastLoad).toLocaleString(locale(),{timeZone:'America/Vancouver'}):tr('Google Sheets · Только чтение'))
}
function switchMode(m){mode=m;chartDays=0;for(const el of document.querySelectorAll('[data-days]'))el.classList.toggle('active',el.dataset.days==='0');resetCharts();render()}
function navigate(step){if(mode==='all'||(step>0&&!nextAllowed())||(step<0&&!prevAllowed()))return;if(mode==='custom'){customRange=moveCustomRange(customRange,step,today());resetCharts();render();return}const d=movePeriod(mode,anchor,step);anchor=d>today()?today():d;resetCharts();render()}
function jumpTo(d){if(!/^\d{4}-\d{2}-\d{2}$/.test(d))return;anchor=d>today()?today():d;resetCharts();render()}
$('nav'+(profile==='yk'?'Yk':'Vk')).setAttribute('aria-current','page');document.body.dataset.profile=profile;
function profileText(){show('profileLabel',profile.toUpperCase()+tr(' · Личный дневник'));document.title=profile.toUpperCase()+tr(' · Health — Дневник здоровья')}profileText();
for(const [key,id] of Object.entries(tabIds))$(id).onclick=()=>switchMode(key);
$('prev').onclick=()=>navigate(-1);$('next').onclick=()=>navigate(1);$('today').onclick=()=>jumpTo(today());$('datePicker').onchange=e=>{if(e.target.value)jumpTo(e.target.value)};
function applyCustomRange(){
  const start=$('customFrom').value,end=$('customTo').value;
  if(!validCustomRange(start,end,today())){
    const text=start&&end&&start>end?tr('Дата начала должна быть не позже окончания.'):end>today()||start>today()?tr('Выбери даты не позднее сегодняшней.'):tr('Укажи корректный диапазон (до 10 000 дней).');
    show('customError',text);$('customError').hidden=false;
    for(const id of ['customFrom','customTo'])$(id).setAttribute('aria-invalid','true');return;
  }
  customRange=[start,end];resetCharts();render();
}
$('customFrom').onchange=$('customTo').onchange=applyCustomRange;
$('last30Reset').onclick=()=>{customRange=lastDays(today());resetCharts();render()};
try{const saved=localStorage.getItem('health-ui-theme');if(saved==='dark'||saved==='light')document.documentElement.dataset.theme=saved;const goal=localStorage.getItem('health-ui-weekly-goal-'+profile);if(['3','5','7'].includes(goal))$('journeyGoal').value=goal}catch{}
function syncTheme(){const dark=(document.documentElement.dataset.theme|| (matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'))==='dark';$('themeToggle').textContent=dark?'☀︎':'☾';$('themeToggle').setAttribute('aria-label',dark?tr('Включить светлую тему'):tr('Включить тёмную тему'));$('themeToggle').title=$('themeToggle').getAttribute('aria-label')}
syncTheme();$('themeToggle').onclick=()=>{const dark=(document.documentElement.dataset.theme||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'))==='dark';document.documentElement.dataset.theme=dark?'light':'dark';try{localStorage.setItem('health-ui-theme',document.documentElement.dataset.theme)}catch{}syncTheme()};
$('journeyGoal').onchange=()=>{try{localStorage.setItem('health-ui-weekly-goal-'+profile,$('journeyGoal').value)}catch{}renderJourney(inPeriod().map(row))};
for(const b of document.querySelectorAll('[data-days]'))b.onclick=()=>{chartDays=Number(b.dataset.days);chartEnd=null;chartSelection=null;for(const peer of document.querySelectorAll('[data-days]'))peer.classList.toggle('active',peer===b);renderWeight(chartDates())};
$('chartPrev').onclick=()=>{chartEnd=shift(chartEnd,-chartDays);if(chartEnd<chartDates()[0])chartEnd=chartDates()[0];chartSelection=null;renderWeight(chartDates())};
$('chartNext').onclick=()=>{chartEnd=shift(chartEnd,chartDays);if(chartEnd>chartDates().at(-1))chartEnd=chartDates().at(-1);chartSelection=null;renderWeight(chartDates())};
$('moreRows').onclick=()=>{shown+=pageSize();renderTable(inPeriod())};$('closeDialog').onclick=()=>$('dayDialog').close();$('print').onclick=()=>window.print();$('retry').onclick=load;$('demo').onclick=demo;
$('showCalculated').onchange=()=>{showCalc=$('showCalculated').checked;chartEnd=null;chartSelection=null;renderWeight(chartDates())};
for(const b of document.querySelectorAll('[data-energy]'))b.onclick=()=>{energyKind=b.dataset.energy;renderEnergy(inPeriod().map(row))};
for(const b of document.querySelectorAll('[data-scale]'))b.onclick=()=>{energyScale=b.dataset.scale;renderEnergy(inPeriod().map(row))};
$('recoverySelect').onchange=()=>{recoveryKey=$('recoverySelect').value;renderRecovery(inPeriod(),inPeriod().map(row))};
$('calendarPrev').onclick=()=>{calendarFocus=moveMonth(calendarFocus,-1);renderCalendar(inPeriod())};
$('calendarNext').onclick=()=>{calendarFocus=moveMonth(calendarFocus,1);renderCalendar(inPeriod())};
$('footerTop').onclick=()=>{window.scrollTo({top:0,behavior:'auto'});document.querySelector('.top .brand').focus({preventScroll:true})};
$('compactDates').onclick=()=>{compactExpanded=!compactExpanded;updateCompact()};
function updateCompact(){
 const bar=document.querySelector('.period-bar'),mobile=matchMedia('(max-width:760px)').matches;
 const previous=bar.classList.contains('compact'),stuck=compactState(previous,mobile,$('periodTrigger').getBoundingClientRect().top,document.querySelector('.top').getBoundingClientRect().bottom);
 if(!stuck||mode==='all')compactExpanded=false;
 else if(!previous&&document.activeElement?.closest('#periodTools,#customTools'))compactExpanded=true;
 // Do not write text or attributes again on every scroll frame.
 if(previous!==stuck)bar.classList.toggle('compact',stuck);
 if(bar.classList.contains('dates-expanded')!==compactExpanded)bar.classList.toggle('dates-expanded',compactExpanded);
 const toggle=$('compactDates'),hidden=!stuck||mode==='all',expanded=String(compactExpanded),label=tr(compactExpanded?'Даты ▴':'Даты ▾');
 if(toggle.hidden!==hidden)toggle.hidden=hidden;
 if(toggle.getAttribute('aria-expanded')!==expanded)toggle.setAttribute('aria-expanded',expanded);
 if(toggle.textContent!==label)toggle.textContent=label;
}
let scrollPending=false;window.addEventListener('scroll',()=>{if(!scrollPending){scrollPending=true;requestAnimationFrame(()=>{scrollPending=false;updateCompact()})}},{passive:true});
let resize;window.addEventListener('resize',()=>{clearTimeout(resize);resize=setTimeout(()=>{const ds=inPeriod(),rs=ds.map(row);updateCompact();if(mode!=='day'){renderWeight(chartDates());renderEnergy(rs);renderTable(ds)}renderRecovery(ds,rs);renderSportAnalytics(rs,sportMetrics(rs,workoutFilter),loaded||isDemo)},120)});
const topBar=document.querySelector('.top');
const setHeaderHeight=()=>document.documentElement.style.setProperty('--health-header-height',Math.ceil(topBar.getBoundingClientRect().height)+'px');
setHeaderHeight();if(typeof ResizeObserver!=='undefined')new ResizeObserver(setHeaderHeight).observe(topBar);else window.addEventListener('resize',setHeaderHeight);
const motion=createMotion();

bindLanguage(()=>{profileText();sourceState(...sourceDescriptor);if(noticeDescriptor)notice(...noticeDescriptor);syncTheme();render();if($('workoutDialog').open&&selectedWorkout)renderWorkoutDetail(selectedWorkout)});profileText();sourceState(...sourceDescriptor);syncTheme();
document.body.classList.add('syncing');render();load();
})();
