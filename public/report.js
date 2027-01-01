import {stats, pairedEnergy, trailingWeight, priorPeriod, coverage, cyclingSummary} from './analytics.js';
'use strict';
(() => {
const $=id=>document.getElementById(id), profile=location.pathname.startsWith('/vk')?'vk':'yk';
const statuses={closed:'Закрыт',recorded:'Записано',historical:'Историческая оценка',estimate:'Оценка',open:'Предварительно',missing:'Нет данных'};
const valid=n=>typeof n==='number'&&Number.isFinite(n);
const date=s=>new Date(s+'T00:00:00Z'),iso=d=>d.toISOString().slice(0,10),shift=(d,n)=>iso(new Date(date(d).getTime()+n*86400000));
const diff=(a,b)=>Math.round((date(a)-date(b))/86400000),today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Vancouver',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()),mon=d=>shift(d,-((date(d).getUTCDay()+6)%7));
const fmt=(d,options={day:'numeric',month:'short'})=>d?date(d).toLocaleDateString('ru-RU',{...options,timeZone:'UTC'}):'—';
const n=(v,k=0)=>valid(v)?v.toLocaleString('ru-RU',{maximumFractionDigits:k}):'—',signed=(v,k=0)=>valid(v)?(v>0?'+':'')+n(v,k):'—';
const node=(t,cls,txt)=>{let e=document.createElement(t);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e};
const show=(id,t)=>{$(id).textContent=t};
const pageSize=()=>matchMedia('(max-width: 600px)').matches?14:30;
const empty=d=>({date:d,weight:null,food:null,burn:null,protein:null,balance:null,steps:null,sleepMinutes:null,estimated:[],source:{},notes:[],quality:[],status:'missing'});
let tableMode='main', selectedIndicator=null, indicatorDay=null, cyclingData=null, cyclingYear=Number(today().slice(0,4)), cyclingGoal=1000;
let rows=[], byDate=new Map(),mode='all',week=mon(today()),chartDays=0,chartEnd=null,chartSelection=null,shown=pageSize(),isDemo=false,calcPoints=new Map(),lastLoad=null;
const row=d=>byDate.get(d)||empty(d);
const balance=r=>r.status!=='open'&&r.status!=='missing'&&valid(r.balance)?r.balance:null;
const rangeLabel=(a,b)=>fmt(a,{day:'numeric',month:'short'})+' — '+fmt(b,{day:'numeric',month:'short',year:'numeric'});
const dateList=(a,b)=>Array.from({length:Math.max(0,Math.min(10000,diff(b,a)+1))},(_,i)=>shift(a,i));
const inPeriod=()=>{const end=today();if(mode==='week')return dateList(week,shift(week,6)>end?end:shift(week,6));if(mode==='30'||mode==='90')return dateList(shift(end,1-Number(mode)),end);return rows.length?dateList(rows[0].date,rows.at(-1).date):[]};
const average=(a,k)=>{const vs=a.map(x=>x[k]).filter(valid);return vs.length?vs.reduce((s,v)=>s+v,0)/vs.length:null};
const total=(a,k)=>{const vs=a.map(x=>x[k]).filter(valid);return vs.length?vs.reduce((s,v)=>s+v,0):null};
const duration=minutes=>valid(minutes)?Math.floor(minutes/60)+' ч '+Math.round(minutes%60)+' мин':'—';
function prepare(data){
  rows=Array.isArray(data)?data.filter(r=>r&&typeof r.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(r.date)).sort((a,b)=>a.date.localeCompare(b.date)):[];
  byDate=new Map(rows.map(r=>[r.date,r]));calcPoints=new Map();
  const first=rows.find(r=>valid(r.weight));
  if(first&&rows.some(r=>r.date>=first.date&&balance(r)!=null)){
    let cumulative=0,count=0,missing=0;calcPoints.set(first.date,{weight:first.weight,count,missing});
    for(const d of dateList(shift(first.date,1),rows.at(-1).date)){const v=balance(row(d));if(v==null)missing++;else{cumulative+=v;count++;calcPoints.set(d,{weight:first.weight-cumulative/7700,count,missing})}}
  }
  if(rows.length&&mode==='week'&&!inPeriod().some(d=>byDate.has(d)))week=mon(rows.at(-1).date);
  chartEnd=null;chartSelection=null;shown=pageSize();render();
}
function sourceState(label,cls=''){const e=$('sourceState');e.className='source-state '+cls;e.replaceChildren(node('i'),document.createTextNode(label))}
function notice(title,text,demo=false){$('notice').hidden=false;show('noticeTitle',title);show('noticeText',text);$('demo').hidden=!demo}
function hideNotice(){$('notice').hidden=true}
async function load(){
  isDemo=false;$('refresh').disabled=true;sourceState('Загрузка');hideNotice();
  try{
    const res=await fetch('/api/v1/'+profile+'/report',{credentials:'same-origin',cache:'no-store',redirect:'error'});
    let data;try{data=await res.json()}catch{throw Error('access')}
    if(!res.ok||data.profile!==profile)throw Error(data.error||'source_unavailable');
    lastLoad=data.generatedAt;cyclingData=Array.isArray(data.cycling?.rides)?data.cycling:null;prepare(data.rows);sourceState('Google Sheets','ready');
    if(!rows.length)notice('Нет записей','Таблица подключена, но доступные показатели пока отсутствуют.');
  }catch(err){
    lastLoad=null;cyclingData=null;prepare([]);sourceState('Нет подключения','error');
    const msg=err.message==='not_configured'?'Доступ к таблице и Cloudflare Access ещё не настроены.':err.message==='forbidden'||err.message==='access'?'Нет разрешения на просмотр этого профиля. Войдите под разрешённым аккаунтом.':'Не удалось получить данные из Google Sheets. Повторите попытку.';
    notice('Данные недоступны',msg+' Можно посмотреть интерфейс на вымышленных данных.',true)
  }finally{$('refresh').disabled=false}
}
function demo(){
  isDemo=true;lastLoad=null;let out=[],end=shift(today(),-1);
  for(let i=0;i<60;i++){
    let d=shift(end,i-59),r=empty(d);r.status=i%13===0?'estimate':'recorded';
    if(i%3!==1)r.weight=82-0.025*i+Math.sin(i*.75)*.8;
    r.burn=2150+Math.round(150*Math.sin(i*.62));r.steps=6500+Math.round(2400*Math.sin(i*.4));r.sleepMinutes=440+Math.round(35*Math.cos(i*.5));
    if(profile==='yk'){if(i%8!==0){r.food=2100+Math.round(200*Math.cos(i*.7));r.protein=100+Math.round(14*Math.sin(i));r.balance=r.burn-r.food;r.estimated=r.status==='estimate'?['food']:[];r.hrv=40+Math.round(8*Math.cos(i*.3))}}
    out.push(r)
  }
  notice('Демонстрационные данные','Все значения на странице вымышлены и не относятся к вашему здоровью. Обновите отчёт, чтобы вернуться к подключению.');
  sourceState('Демо','demo');cyclingData=profile==='yk'?demoCycling():null;if(cyclingData)cyclingYear=Number(cyclingData.rides[0].date.slice(0,4));prepare(out)
}
function metric(label,value,unit,desc,accent=false){
  const div=node('article','metric'+(accent?' accent':''));div.append(node('span','metric-label',label));
  const v=node('div','metric-value',value);if(unit&&value!=='—')v.append(node('small','', ' '+unit));div.append(v,node('span','metric-note',desc));return div;
}
function renderMetrics(rs){
  const seen=rs.filter(r=>r.status!=='missing'),balances=rs.map(balance).filter(valid),sum=balances.length?balances.reduce((a,b)=>a+b,0):null;
  const weights=rs.filter(r=>valid(r.weight)),latest=weights.at(-1),first=weights[0];
  const delta=weights.length>1?latest.weight-first.weight:null;
  const avgProtein=average(rs.filter(r=>!r.estimated?.includes('protein')),'protein');
  const hasNutrition=rs.some(r=>valid(r.food)||valid(r.protein));
  const m=[metric('Последний вес',n(latest?.weight,2),'кг',latest?'На '+fmt(latest.date):'Нет измерений',true),
    metric('Изменение веса',signed(delta,2),'кг',first&&latest&&first!==latest?fmt(first.date)+' — '+fmt(latest.date):'По измерениям периода'),
    metric('Баланс периода',signed(sum),'ккал',balances.length?balances.length+' учтённых дней':'Недостаточно данных'),
    hasNutrition?metric('Средний белок',n(avgProtein,1),'г','Без неполных записей'):metric('Средние шаги',n(average(seen,'steps')),'','По доступным дням')];
  $('metrics').replaceChildren(...m);
}
function renderSummary(rs){
  let sum=rs.map(balance).filter(valid),value=sum.length?sum.reduce((a,b)=>a+b,0):null;
  const fields=[
    ['Питание',total(rs,'food'),'ккал',rs.filter(r=>valid(r.food)).length],
    ['Расход',total(rs,'burn'),'ккал',rs.filter(r=>valid(r.burn)).length],
    ['Накопленный баланс',value,'ккал',sum.length,true],
    ['Средний баланс',sum.length?value/sum.length:null,'ккал/день',null,true],
    ['Средний сон',average(rs,'sleepMinutes'),'duration',null],
    ['Дней с данными',rs.filter(r=>r.status!=='missing').length,'из '+rs.length,null],
    ['Предварительные / оценки',rs.filter(r=>['open','estimate','historical'].includes(r.status)).length,'дней',null]
  ];
  $('summary').replaceChildren(...fields.map(([label,v,unit,count,sign])=>{
    const div=node('div','summary-row');if(count!=null)label+=' · '+count+' дн.';
    div.append(node('span','',label),node('strong','',unit==='duration'?duration(v):valid(v)?(sign?signed(v):n(v))+' '+unit:'—'));return div
  }));
}
const ns='http://www.w3.org/2000/svg';
function svg(t,attrs={},txt){const e=document.createElementNS(ns,t);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(txt!==undefined)e.textContent=txt;return e}
function chartEmpty(container,message){container.replaceChildren(node('div','empty-chart',message))}
const color={ink:'var(--muted)',grid:'var(--chart-grid)',actual:'var(--green)',calc:'var(--blue)',paper:'var(--paper)'};
const graph=(width,height,aria)=>svg('svg',{viewBox:'0 0 '+width+' '+height,role:'img','aria-label':aria});
function renderWeight(ds){
  if(!ds.length){chartEmpty($('weightChart'),'Нет измерений за выбранный период');show('chartRange','—');updateReadout(null);$('chartPrev').disabled=$('chartNext').disabled=$('scrub').disabled=true;return}
  const fullStart=ds[0],fullEnd=ds.at(-1);
  if(!chartEnd||chartEnd>fullEnd||chartEnd<fullStart)chartEnd=fullEnd;
  const d0=chartDays?shift(chartEnd,-chartDays+1):fullStart,start=d0<fullStart?fullStart:d0,end=chartDays?chartEnd:fullEnd;
  const visible=dateList(start,end);
  show('chartRange',rangeLabel(start,end));$('chartPrev').disabled=!chartDays||start===fullStart;$('chartNext').disabled=!chartDays||end===fullEnd;
  if(!chartSelection||chartSelection<start||chartSelection>end)chartSelection=visible.filter(d=>valid(row(d).weight)).at(-1)||end;
  const measurements=visible.map((d,i)=>({i,d,v:row(d).weight})).filter(p=>valid(p.v)),calcs=visible.map((d,i)=>({i,d,v:calcPoints.get(d)?.weight})).filter(p=>valid(p.v));
  const trends=visible.map((d,i)=>({i,d,...trailingWeight(d,row)})).map(p=>({...p,v:p.value})).filter(p=>valid(p.v));
  const values=[...measurements.map(p=>p.v),...calcs.map(p=>p.v),...trends.map(p=>p.v)];
  const slider=$('scrub');slider.max=String(visible.length-1);slider.value=String(Math.max(0,visible.indexOf(chartSelection)));slider.disabled=visible.length<2;
  slider.oninput=()=>{chartSelection=visible[Number(slider.value)];renderWeight(ds)};
  updateReadout(chartSelection);
  if(!values.length){chartEmpty($('weightChart'),'Нет измерений за выбранный отрезок');return}
  const W=Math.max(320,Math.round($('weightChart').clientWidth)),H=W<500?236:295,L=46,R=12,T=12,B=29;
  let lo=Math.min(...values),hi=Math.max(...values),pad=Math.max(.35,(hi-lo)*.12);lo-=pad;hi+=pad;
  const x=i=>L+(W-L-R)*(visible.length===1?.5:i/(visible.length-1)),y=v=>T+(H-T-B)*(hi-v)/(hi-lo);
  const g=graph(W,H,'Фактический и расчётный вес');
  for(let i=0;i<=4;i++){const v=lo+(hi-lo)*i/4,yy=y(v);g.append(svg('line',{x1:L,y1:yy,x2:W-R,y2:yy,stroke:color.grid,'stroke-dasharray':'3 4'}),svg('text',{x:L-7,y:yy+4,'text-anchor':'end',fill:color.ink,'font-size':11},n(v,1)))}
  const ticks=Math.min(W<500?4:7,visible.length),indices=new Set(Array.from({length:ticks},(_,i)=>Math.round(i*(visible.length-1)/Math.max(1,ticks-1))));
  for(const i of indices)g.append(svg('text',{x:x(i),y:H-7,fill:color.ink,'font-size':11,'text-anchor':i===0?'start':i===visible.length-1?'end':'middle'},fmt(visible[i])));
  function series(points,stroke,dashed){
    if(points.length>1)g.append(svg('polyline',{points:points.map(p=>x(p.i)+','+y(p.v)).join(' '),fill:'none',stroke,'stroke-width':2.5,'stroke-linejoin':'round','stroke-linecap':'round',...(dashed?{'stroke-dasharray':'6 5'}:{})}));
    for(const p of points)if(points.length<60||p.d===chartSelection)g.append(svg('circle',{cx:x(p.i),cy:y(p.v),r:p.d===chartSelection?4.2:2.5,fill:stroke,stroke:color.paper,'stroke-width':1}));
  }
  series(calcs,color.calc,true);series(measurements,color.actual,false);series(trends,'var(--trend)',false);
  const i=visible.indexOf(chartSelection);if(i>=0)g.append(svg('line',{x1:x(i),x2:x(i),y1:T,y2:H-B,stroke:color.ink,'stroke-dasharray':'2 4'}));
  g.append(svg('rect',{x:L,y:T,width:W-L-R,height:H-T-B,fill:'transparent',class:'hit'}));
  // Convert pointer to a selected calendar day; slider provides a keyboard/touch equivalent.
  g.addEventListener('pointerdown',event=>{const rect=g.getBoundingClientRect(),px=(event.clientX-rect.left)*W/rect.width;const i=Math.min(visible.length-1,Math.max(0,Math.round((px-L)/(W-L-R)*(visible.length-1))));chartSelection=visible[i];renderWeight(ds)});
  $('weightChart').replaceChildren(g);
}
function updateReadout(d){
  show('weightDate',d?fmt(d,{day:'numeric',month:'short',year:'numeric'}):'—');
  const w=d?row(d).weight:null,c=d?calcPoints.get(d):null;show('selectedWeight',valid(w)?n(w,2)+' кг':'—');
  show('selectedCalc',c?n(c.weight,2)+' кг':'—');show('selectedDelta',valid(w)&&c?signed(w-c.weight,2)+' кг':'—');
  const trend=d?trailingWeight(d,row):null;show('selectedTrend',valid(trend?.value)?n(trend.value,2)+' кг · '+trend.count+'/7':'—');
  show('weightNote','Среднее за 7 календарных дней показано при наличии ≥3 измерений. Расчётный вес ≈ историческая энергетическая иллюстрация, не прогноз состава тела.'+(c&&c.missing?' До выбранной даты есть пропуски баланса: '+c.missing+'.':''))
}
function renderEnergy(rs){
  const pair=pairedEnergy(rs),paired=$('pairedEnergy');paired.replaceChildren();if(pair.count){paired.append(node('strong','','Сопоставимые дни · '+pair.count),node('span','','Среднее питание '+n(pair.food)+' ккал · расход '+n(pair.burn)+' ккал'+(pair.estimated?' · оценки: '+pair.estimated:'')))}else paired.append(node('span','','Нет завершённых / записанных дней с обоими показателями.'));
  const present=rs.filter(r=>valid(r.food)||valid(r.burn));if(!present.length){chartEmpty($('energyChart'),'Нет данных о питании или расходе');show('energyNote','');return}
  // Bucket long time ranges by calendar week; use per-measure averages of available days instead of treating missing as zero.
  let points=rs.map(r=>({label:fmt(r.date),food:r.food,burn:r.burn,estimated:r.estimated?.some(k=>k==='food'||k==='burn')}));
  let bucket=false;if(points.length>35){bucket=true;let groups=new Map();for(const r of rs){let k=mon(r.date);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r)}points=[...groups].map(([d,group])=>({label:fmt(d),food:average(group,'food'),burn:average(group,'burn'),raw:group,estimated:group.some(r=>r.estimated?.some(k=>k==='food'||k==='burn'))}))}
  if(points.length>90){const size=Math.ceil(points.length/90),chunk=[];for(let i=0;i<points.length;i+=size){const a=points.slice(i,i+size);const raw=a.flatMap(p=>p.raw||[]);chunk.push({label:a[0].label,food:average(raw,'food'),burn:average(raw,'burn'),estimated:a.some(r=>r.estimated)})}points=chunk}
  const W=Math.max(320,Math.round($('energyChart').clientWidth)),H=230,L=45,R=8,T=10,B=28,g=graph(W,H,'Питание и расход энергии'),max=Math.max(100,...points.flatMap(p=>[p.food,p.burn].filter(valid))),ceil=Math.ceil(max/500)*500;
  const y=v=>H-B-(H-T-B)*v/ceil,step=(W-L-R)/Math.max(1,points.length),bar=Math.min(12,step*.38);
  for(let i=0;i<=4;i++){const v=ceil*i/4;g.append(svg('line',{x1:L,y1:y(v),x2:W-R,y2:y(v),stroke:color.grid,'stroke-dasharray':'3 4'}),svg('text',{x:L-8,y:y(v)+4,'text-anchor':'end',fill:color.ink,'font-size':10},n(v)))}
  points.forEach((p,i)=>{const center=L+step*(i+.5);
    for(const [key,fill,x0] of [['food',color.calc,center-bar],['burn',color.actual,center]]){if(valid(p[key])){const rect=svg('rect',{x:x0,y:y(p[key]),width:Math.max(1,bar-1),height:Math.max(0,H-B-y(p[key])),fill,rx:1,opacity:p.estimated ? .65 : 1});rect.append(svg('title',{},p.label+': '+n(p[key])+' ккал'));g.append(rect)}}
    const skip=Math.max(1,Math.ceil(points.length/(W<500?5:8)));if(i%skip===0)g.append(svg('text',{x:center,y:H-8,fill:color.ink,'font-size':10,'text-anchor':'middle'},p.label))
  });
  $('energyChart').replaceChildren(g);show('energyNote',(bucket?'Средние по неделям / группам недель. Дни питания и расхода могут различаться; ниже — парное сравнение. ':'По дням. ')+'Питание: '+rs.filter(r=>valid(r.food)).length+' дн. · Расход: '+rs.filter(r=>valid(r.burn)).length+' дн. Уменьшенная непрозрачность обозначает оценочные данные.')
}
function qualityCell(r,k,decimals=0){
  if(k==='burn'&&!valid(r.burn)&&valid(r.partialBurn)){const td=node('td','estimated','≈ '+n(r.partialBurn)+' (част.)');td.title='Неполный расход Apple, не входит в баланс';return td}
  const v=r[k],td=node('td',r.estimated?.includes(k)?'estimated':'',valid(v)?(r.estimated?.includes(k)?'≈ ':'')+n(v,decimals):'—');
  if(r.source?.[k])td.title=r.source[k];return td;
}
const tableColumns={
 main:[['weight','Вес, кг',2],['food','Питание, ккал'],['burn','Расход, ккал'],['protein','Белок, г',1],['balance','Баланс, ккал']],
 activity:[['steps','Шаги'],['activityMinutes','Тренировки, мин'],['active','Активный расход, ккал'],['resting','Расход покоя, ккал'],['burn','Расход, ккал'],['saunaMinutes','Сауна, мин']],
 recovery:[['sleepMinutes','Сон, мин'],['sleepScore','Оценка сна'],['hrv','HRV, мс'],['restingHR','Пульс покоя'],['stress','Стресс'],['bodyBattery','Body Battery']],
 nutrition:[['food','Питание, ккал'],['protein','Белок, г',1],['fat','Жиры, г',1],['carbs','Углеводы, г',1],['balance','Баланс, ккал']]
};
function renderTable(ds){
  const columns=tableColumns[tableMode],all=ds.slice().reverse(),list=all.slice(0,shown);
  $('tableHeader').replaceChildren(node('th','','Дата'),...columns.map(c=>node('th','',c[1])),node('th','','Статус'));
  for(const b of document.querySelectorAll('[data-table]')){b.classList.toggle('active',b.dataset.table===tableMode);b.setAttribute('aria-pressed',String(b.dataset.table===tableMode))}
  const trs=list.map(d=>{
    const r=row(d),tr=node('tr'),dateCell=node('td'),btn=node('button','date-link',fmt(d,{day:'numeric',month:'short',year:'numeric'}));
    btn.type='button';dateCell.append(btn);tr.append(dateCell);
    for(const [k,label,decimals] of columns){const td=k==='balance'?node('td',r.status==='open'||r.estimated?.some(k=>['food','burn'].includes(k))?'estimated':'',valid(r.balance)?(r.status==='open'||r.estimated?.some(k=>['food','burn'].includes(k))?'≈ ':'')+signed(r.balance):'—'):qualityCell(r,k,decimals||0);td.dataset.label=label;tr.append(td)}
    const st=node('td');st.append(node('span','quality-pill '+r.status,statuses[r.status]||statuses.recorded));tr.append(st);
    tr.onclick=()=>openDay(d);return tr
  });
  if(!trs.length){const tr=node('tr','empty-row'),td=node('td','caption','Нет записей за период.');td.colSpan=columns.length+2;tr.append(td);trs.push(tr)}
  $('tableRows').replaceChildren(...trs);show('tableCount',all.length?'Показано '+list.length+' из '+all.length+' дней':'Нет записей');$('moreRows').hidden=list.length===all.length
}
function openDay(d){
  const r=row(d);show('dialogDate',fmt(d,{day:'numeric',month:'long',year:'numeric'}));
  const labels=[['weight','Вес, кг',2],['food','Питание, ккал'],['burn','Расход, ккал'],['partialBurn','Неполный расход, ккал'],['protein','Белок, г',1],['fat','Жиры, г',1],['carbs','Углеводы, г',1],['balance','Баланс, ккал'],['resting','Расход покоя, ккал'],['active','Активный расход, ккал'],['steps','Шаги'],['sleepMinutes','Сон'],['sleepScore','Оценка сна'],['hrv','HRV, мс'],['restingHR','Пульс покоя'],['stress','Стресс'],['bodyBattery','Body Battery'],['activityMinutes','Тренировки, мин'],['saunaMinutes','Сауна, мин']];
  $('dayMetrics').replaceChildren(...labels.filter(([k])=>valid(r[k])).map(([k,label,decimals])=>{
    const e=node('div');e.append(node('span','',label),node('strong','', (r.estimated?.includes(k)?'≈ ':'')+(k==='sleepMinutes'?duration(r[k]):n(r[k],decimals))),node('small','',r.source?.[k]||''));return e
  }));
  if(!$('dayMetrics').children.length)$('dayMetrics').append(node('p','caption','Нет измерений.'));
  const details=[statuses[r.status]||'Нет данных',...(r.notes||[]),...(r.quality||[])].filter(Boolean);
  $('dayDetails').replaceChildren(node('p','notes',details.join('\n')));$('dayDialog').showModal()
}
const indicators=[['steps','Шаги','',0],['sleepMinutes','Сон','мин',0],['hrv','HRV','мс',0],['activityMinutes','Тренировки','мин',0],['active','Активный расход','ккал',0],['resting','Расход покоя','ккал',0],['protein','Белок','г',1],['fat','Жиры','г',1],['carbs','Углеводы','г',1],['restingHR','Пульс покоя','уд/мин',0],['sleepScore','Оценка сна','',0],['stress','Стресс','',0],['bodyBattery','Body Battery','',0],['saunaMinutes','Сауна','мин',0],['food','Питание','ккал',0],['burn','Общий расход','ккал',0]];
const indicatorValue=(v,m)=>valid(v)?m[0]==='sleepMinutes'?duration(v):n(v,m[3])+(m[2]?' '+m[2]:''):'—';
function renderIndicators(ds){
  const rs=ds.map(row),prior=mode==='all'?[]:priorPeriod(ds),prev=prior.map(row);
  show('compareLabel',prior.length?'Предыдущий период: '+rangeLabel(prior[0],prior.at(-1)):'Средние значения по доступным дням');
  const available=indicators.filter(m=>rows.some(r=>valid(r[m[0]])));
  if(!available.length){$('indicator').replaceChildren(node('option','','Нет данных'));$('indicator').disabled=true;$('indicatorCards').replaceChildren();selectedIndicator=null;renderIndicatorChart(ds);return}
  if(!available.some(m=>m[0]===selectedIndicator))selectedIndicator=available[0][0];
  $('indicator').disabled=false;$('indicator').replaceChildren(...available.map(m=>{const o=node('option','',m[1]);o.value=m[0];return o}));$('indicator').value=selectedIndicator;
  const list=available.slice(0,4);if(!list.some(m=>m[0]===selectedIndicator))list[list.length-1]=available.find(m=>m[0]===selectedIndicator);
  $('indicatorCards').replaceChildren(...list.map(m=>{
    const a=stats(rs,m[0]),b=stats(prev,m[0]);const c=node('button','indicator-card'+(m[0]===selectedIndicator?' active':''));c.setAttribute('aria-pressed',String(m[0]===selectedIndicator));
    c.append(node('span','',m[1]),node('strong','',indicatorValue(a.average,m)),node('small','',a.count+' / '+rs.length+' дн.'));
    if(prior.length)c.append(node('small','',valid(a.average)&&valid(b.average)?'Δ '+signed(a.average-b.average,m[3])+(m[2]?' '+m[2]:'')+' · пред. '+b.count+'/'+prev.length+' дн.':'Нет сравнимых записей'));
    c.onclick=()=>{selectedIndicator=m[0];indicatorDay=null;renderIndicators(ds)};return c
  }));renderIndicatorChart(ds)
}
function renderIndicatorChart(ds){
  const m=indicators.find(x=>x[0]===selectedIndicator),el=$('indicatorChart');show('indicatorHeading',m?m[1]:'Показатели');
  if(!m||!ds.length){show('indicatorReadout','—');chartEmpty(el,'Нет данных за выбранный период');return}
  const p=ds.map((d,i)=>({d,i,v:row(d)[m[0]],estimate:row(d).status==='open'||row(d).estimated?.includes(m[0])})).filter(x=>valid(x.v));
  if(!p.length){show('indicatorReadout','—');chartEmpty(el,'Нет измерений за выбранный период');return}
  const selected=p.find(x=>x.d===indicatorDay)||p.at(-1);indicatorDay=selected.d;show('indicatorReadout',fmt(selected.d)+' · '+(selected.estimate?'≈ ':'')+indicatorValue(selected.v,m));
  const W=Math.max(280,Math.round(el.clientWidth)),H=180,L=45,R=10,T=10,B=27,hi=Math.max(...p.map(x=>x.v)),lo=Math.min(...p.map(x=>x.v)),pad=Math.max((hi-lo)*.1,1),x=i=>L+(W-L-R)*(ds.length===1?.5:i/(ds.length-1)),y=v=>T+(H-T-B)*(hi+pad-v)/(hi-lo+2*pad),g=graph(W,H,m[1]+' по дням');
  for(let i=0;i<4;i++){const v=lo-pad+(hi-lo+2*pad)*i/3;g.append(svg('line',{x1:L,x2:W-R,y1:y(v),y2:y(v),stroke:color.grid,'stroke-dasharray':'3 4'}),svg('text',{x:L-6,y:y(v)+4,'text-anchor':'end',fill:color.ink,'font-size':10},n(v,m[3])))}
  for(let i=1;i<p.length;i++)if(p[i].i===p[i-1].i+1)g.append(svg('line',{x1:x(p[i-1].i),x2:x(p[i].i),y1:y(p[i-1].v),y2:y(p[i].v),stroke:color.actual,'stroke-width':1.5}));
  for(const q of p){const c=svg('circle',{cx:x(q.i),cy:y(q.v),r:q.d===selected.d?4:2.5,fill:q.estimate?'var(--provisional)':color.actual});c.append(svg('title',{},fmt(q.d)+' · '+indicatorValue(q.v,m)));g.append(c)}
  const ticks=Math.min(ds.length,W<450?4:7);for(const i of new Set(Array.from({length:ticks},(_,j)=>Math.round(j*(ds.length-1)/Math.max(1,ticks-1)))))g.append(svg('text',{x:x(i),y:H-8,'font-size':10,fill:color.ink,'text-anchor':i===0?'start':i===ds.length-1?'end':'middle'},fmt(ds[i])));
  g.append(svg('rect',{x:L,y:T,width:W-L-R,height:H-T-B,fill:'transparent',class:'hit'}));g.onclick=e=>{const rect=g.getBoundingClientRect(),at=Math.round(((e.clientX-rect.left)*W/rect.width-L)/(W-L-R)*(ds.length-1));const q=p.reduce((a,b)=>Math.abs(b.i-at)<Math.abs(a.i-at)?b:a);indicatorDay=q.d;renderIndicatorChart(ds)};el.replaceChildren(g)
}
function renderCoverage(rs){
  show('coverageDays',rs.length+' календарных дней');const keys=[['weight','Вес'],['food','Питание'],['burn','Расход'],['protein','Белок'],['steps','Шаги'],['sleepMinutes','Сон'],['hrv','HRV'],['activityMinutes','Тренировки']];
  const fields=keys.filter(([k])=>rows.some(r=>valid(r[k]))||['weight','steps','sleepMinutes'].includes(k)||(profile==='yk'&&['food','burn','protein','hrv'].includes(k)));
  $('coverageRows').replaceChildren(...fields.map(([key,label])=>{const c=coverage(rs,key),e=node('div','coverage-row'),line=node('div','coverage-label'),bar=node('div','coverage-bar');line.append(node('span','',label),node('span','',c.count+' / '+c.total+(c.provisional?' · ≈ '+c.provisional:'')));bar.setAttribute('aria-label',label+': '+c.count+' записей, '+c.provisional+' предварительных или оценок');for(const [cls,count] of [['observed',c.count-c.provisional],['provisional',c.provisional]]){const item=node('i',cls);item.style.width=(c.total?100*count/c.total:0)+'%';bar.append(item)}e.append(line,bar);return e}))
}
function demoCycling(){const year=Number(today().slice(0,4))-1;return {rides:Array.from({length:36},(_,i)=>({date:year+'-'+String(1+Math.floor(i/6)).padStart(2,'0')+'-'+String(3+(i%6)*4).padStart(2,'0'),distanceKm:12+i%9,durationMinutes:50+i%7*10,elevationGainM:100+i%6*35})),coverageStart:year+'-01-01',coverageEnd:year+'-12-31'}}
function renderCycling(){
  const panel=$('cycling');if(!panel)return;panel.hidden=profile!=='yk';if(profile!=='yk')return;
  const current=Number(today().slice(0,4)),all=cyclingData?.rides?.filter(r=>/^\d{4}-\d{2}-\d{2}$/.test(r.date))||[],years=[...new Set([current,...all.map(r=>Number(r.date.slice(0,4)))])].sort((a,b)=>b-a);
  
  if(!years.includes(cyclingYear))cyclingYear=current;const select=$('bikeYear');select.replaceChildren(...years.map(y=>{const a=node('option','',String(y));a.value=y;return a}));select.value=String(cyclingYear);select.disabled=!cyclingData;
  const summary=cyclingSummary(all,cyclingYear),rides=summary.rides,distance=summary.distance.total,meters=summary.elevation.total,minutes=summary.duration.total,longest=summary.distance.max;
  $('bikeMetrics').replaceChildren(metric('Дистанция',n(distance,1),'км',cyclingData?summary.distance.count+' поездок с дистанцией':'Данные не подключены',true),metric('Поездки',cyclingData?n(rides.length):'—','','Записи за год'),metric('Набор высоты',n(meters),'м',cyclingData?summary.elevation.count+' поездок с высотой':'Данные не подключены'),metric('Время в седле',valid(minutes)?duration(minutes):'—','','По записям поездок'));
  const milestones=[100,250,500,750,cyclingGoal].filter(x=>x<=cyclingGoal).sort((a,b)=>a-b),marks=[...new Set(milestones)];show('bikeGoalReadout',valid(distance)?n(distance,1)+' / '+n(cyclingGoal)+' км':'— / '+n(cyclingGoal)+' км');$('bikeProgress').max=cyclingGoal;$('bikeProgress').value=valid(distance)?Math.min(cyclingGoal,distance):0;$('bikeProgress').hidden=!valid(distance);$('bikeMilestones').replaceChildren(...marks.map(v=>{const item=node('div','bike-milestone'+(valid(distance)&&distance>=v?' reached':''));item.append(node('strong','',n(v)+' км'),node('small','',valid(distance)?(distance>=v?'Достигнуто':'Впереди'):'Нет данных'));return item}));
  const months=Array.from({length:12},(_,i)=>({label:new Date(Date.UTC(cyclingYear,i,1)).toLocaleDateString('ru-RU',{month:'short',timeZone:'UTC'}),value:summary.months[i].total}));
  const list=$('bikeRideRows');list.replaceChildren();$('bikeRideDetails').hidden=!cyclingData||!rides.length;for(const r of rides.slice().sort((a,b)=>b.date.localeCompare(a.date))){const tr=node('tr');tr.append(node('td','',fmt(r.date,{day:'numeric',month:'short',year:'numeric'})));for(const [key,label,decimals] of [['distanceKm','Дистанция, км',1],['durationMinutes','Время, мин',0],['elevationGainM','Набор, м',0],['averageHr','Пульс, уд/мин',0]]){const td=node('td','',valid(r[key])&&r[key]>=0?n(r[key],decimals):'—');td.dataset.label=label;tr.append(td)}list.append(tr)};
  const el=$('bikeMonths');el.replaceChildren();if(!cyclingData){show('bikeNote','Детальные велопоездки пока не передаются API. Километраж, набор высоты и вехи появятся после подключения записей тренировок.');chartEmpty(el,'Нет подключённых данных о поездках');return}
  show('bikeNote','Самая длинная записанная поездка: '+(valid(longest)?n(longest,1)+' км':'—')+' · средняя дистанция '+n(summary.distance.mean,1)+' км · наибольший набор '+n(summary.elevation.max)+' м. '+(cyclingData.coverageStart&&cyclingData.coverageEnd?'Доступный архив: '+cyclingData.coverageStart+' — '+cyclingData.coverageEnd+'. ':'Полнота истории неизвестна. ')+'Пропуски не считаются нулём; поездки вне архива не учитываются.');
  const max=Math.max(1,...months.map(m=>m.value).filter(valid));for(const m of months){const e=node('div','bike-month'),b=node('div','bike-month-track'),fill=node('i');fill.style.height=(valid(m.value)?100*m.value/max:0)+'%';b.append(fill);e.append(node('strong','',valid(m.value)?n(m.value,0):'—'),b,node('span','',m.label));el.append(e)}
}

function render(){
  const ds=inPeriod(),rs=ds.map(row);show('periodLabel',mode==='all'?'Обзор всего периода':mode==='week'?'Недельный отчёт':'Последние '+mode+' дней');show('rangeLabel',ds.length?rangeLabel(ds[0],ds.at(-1)):'Нет доступного периода');
  $('allTime').classList.toggle('active',mode==='all');$('weekly').classList.toggle('active',mode==='week');$('last30').classList.toggle('active',mode==='30');$('last90').classList.toggle('active',mode==='90');$('weekControls').hidden=mode!=='week';$('datePicker').value=week;
  $('chartPrev').disabled=!chartDays;$('chartNext').disabled=!chartDays;
  renderMetrics(rs);renderSummary(rs);renderWeight(ds);renderEnergy(rs);renderIndicators(ds);renderCoverage(rs);renderCycling();renderTable(ds);
  show('footerSource',isDemo?'Вымышленные данные · Демо':lastLoad?'Google Sheets · Обновлено '+new Date(lastLoad).toLocaleString('ru-RU',{timeZone:'America/Vancouver'}):'Google Sheets · Только чтение')
}
function switchMode(m){mode=m;indicatorDay=null;if(m==='week')week=mon(rows.at(-1)?.date||today());chartEnd=null;chartSelection=null;shown=pageSize();render()}
function updateWeek(d){indicatorDay=null;week=mon(d);mode='week';chartEnd=null;chartSelection=null;shown=pageSize();render()}
$('nav'+(profile==='yk'?'Yk':'Vk')).setAttribute('aria-current','page');show('profileLabel',profile.toUpperCase()+' · Личный отчёт');document.title=profile.toUpperCase()+' · Health — Динамика веса';
$('allTime').onclick=()=>switchMode('all');$('weekly').onclick=()=>switchMode('week');$('last30').onclick=()=>switchMode('30');$('last90').onclick=()=>switchMode('90');for(const b of document.querySelectorAll('[data-table]'))b.onclick=()=>{tableMode=b.dataset.table;renderTable(inPeriod())};$('indicator').onchange=e=>{selectedIndicator=e.target.value;indicatorDay=null;renderIndicators(inPeriod())};if($('bikeYear')){$('bikeYear').onchange=e=>{cyclingYear=Number(e.target.value);renderCycling()};$('bikeGoal').onchange=e=>{const v=Number(e.target.value);if(Number.isFinite(v)&&v>=100&&v<=100000){cyclingGoal=v;renderCycling()}else e.target.value=cyclingGoal}};$('prev').onclick=()=>updateWeek(shift(week,-7));$('next').onclick=()=>updateWeek(shift(week,7));$('today').onclick=()=>updateWeek(today());$('datePicker').onchange=e=>{if(e.target.value)updateWeek(e.target.value)};
for(const b of document.querySelectorAll('[data-days]'))b.onclick=()=>{chartDays=Number(b.dataset.days);chartEnd=null;chartSelection=null;for(const peer of document.querySelectorAll('[data-days]'))peer.classList.toggle('active',peer===b);renderWeight(inPeriod())};
$('chartPrev').onclick=()=>{chartEnd=shift(chartEnd,-chartDays);if(chartEnd<inPeriod()[0])chartEnd=inPeriod()[0];chartSelection=null;renderWeight(inPeriod())};
$('chartNext').onclick=()=>{chartEnd=shift(chartEnd,chartDays);if(chartEnd>inPeriod().at(-1))chartEnd=inPeriod().at(-1);chartSelection=null;renderWeight(inPeriod())};
$('moreRows').onclick=()=>{shown+=pageSize();renderTable(inPeriod())};$('closeDialog').onclick=()=>$('dayDialog').close();$('print').onclick=()=>window.print();$('refresh').onclick=load;$('demo').onclick=demo;
let resize;window.addEventListener('resize',()=>{clearTimeout(resize);resize=setTimeout(()=>{renderWeight(inPeriod());renderEnergy(inPeriod().map(row));renderIndicatorChart(inPeriod());renderCycling();renderTable(inPeriod())},120)});
render();load();
})();
