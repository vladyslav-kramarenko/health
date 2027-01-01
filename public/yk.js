'use strict';
const $ = id => document.getElementById(id);
const KEY = 'health.yk.reports.v1';
const fields = [
  ['resting','Расход в покое, ккал',1e5,.1],['active','Активный расход, ккал',1e5,.1],
  ['food','Питание, ккал',1e5,.1],['weight','Вес, кг',1000,.01],
  ['protein','Белки, г',1e4,.1],['fat','Жиры, г',1e4,.1],['carbs','Углеводы, г',1e4,.1],
  ['steps','Шаги',1e6,1],['sleepMinutes','Сон, минут',1440,1],['sleepScore','Оценка сна',100,1],
  ['restingHR','Пульс покоя, уд/мин',300,1],['hrv','HRV, мс',1000,1],['stress','Стресс',100,1]
];
const validDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s+'T00:00:00Z')) && new Date(s+'T00:00:00Z').toISOString().slice(0,10) === s;
const dayDate = d => new Date(d+'T00:00:00Z');
const offset = (d,n) => {const x=dayDate(d);x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};
const monday = d => offset(d,-((dayDate(d).getUTCDay()+6)%7));
const localToday = () => {const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
const formatDate = (d,options) => dayDate(d).toLocaleDateString('ru-RU',{timeZone:'UTC',...options});
const n = (x,digits=1) => Number.isFinite(x)? x.toLocaleString('ru-RU',{maximumFractionDigits:digits}):'—';
const signed = x => Number.isFinite(x)? (x>0?'+':'')+n(x):'—';
const num = x => typeof x === 'number' && Number.isFinite(x);
const expense = r => r && num(r.resting) && num(r.active) ? r.resting+r.active : null;
const balance = r => r && num(expense(r)) && num(r.food) ? expense(r)-r.food : null;
const safeNotes = x => typeof x==='string'?x.slice(0,10000):'';
function normalize(input){
  if(!input || typeof input!=='object' || !validDate(input.date))throw Error('Неверная или отсутствующая дата записи.');
  const r={date:input.date,dayClosed:input.dayClosed===true,notes:safeNotes(input.notes)};
  for(const [k,label,max] of fields){
    const v=input[k];
    if(v===null || v===undefined || v===''){r[k]=null;continue}
    if(!num(v)||v<0||v>max)throw Error('Неверное значение: '+label+'.');
    r[k]=v;
  }
  if(input.weekCompleteThroughDate===true && r.dayClosed && input.weekStart===monday(r.date) && num(input.weeklyDeficit)){
    r.weekStart=input.weekStart;r.weekCompleteThroughDate=true;r.weeklyDeficit=input.weeklyDeficit
  }
  return r;
}
let records=Object.create(null), selected=localToday();
function feedback(message,error=false,id='feedback'){const e=$(id);e.textContent=message;e.classList.toggle('error',error)}
try{
  const raw=localStorage.getItem(KEY);
  if(raw){const data=JSON.parse(raw);if(!Array.isArray(data))throw Error('Неверный формат сохранения.');for(const r of data){const clean=normalize(r);records[clean.date]=clean}}
}catch(e){feedback('Не удалось прочитать сохранённые записи. Проверьте настройки браузера.',true)}
function save(next){
  try{localStorage.setItem(KEY,JSON.stringify(Object.values(next)));records=next;return true}
  catch(e){return false}
}
function choose(date){if(!validDate(date))return;selected=date;render()}
function el(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e}
function show(id,value){$(id).textContent=value}
function weekInfo(date){
  const start=monday(date), dates=Array.from({length:7},(_,i)=>offset(start,i));
  const through=dates.filter(d=>d<=date);
  const closed=through.filter(d=>records[d]?.dayClosed && num(balance(records[d])));
  const complete=closed.length===through.length;
  const total=closed.length?closed.reduce((a,d)=>a+balance(records[d]),0):null;
  const imported=records[date];
  const archived=!complete&&imported?.weekCompleteThroughDate===true&&imported.dayClosed&&num(imported.weeklyDeficit);
  return {start,dates,closed,complete,total:archived?imported.weeklyDeficit:total,archived,count:archived?through.length:closed.length}
}
function render(){
  const r=records[selected], b=balance(r), e=expense(r);
  $('datePicker').value=selected;
  const headingDate=formatDate(selected,{weekday:'long',day:'numeric',month:'long',year:'numeric'});show('dateHeading',headingDate.charAt(0).toUpperCase()+headingDate.slice(1));
  $('status').className='status'+(r?(r.dayClosed?' closed':' draft'):'');
  show('statusText',r?(r.dayClosed?'День закрыт':'Предварительно'):'Нет записи');
  show('editButton',r?'Редактировать':'＋ Добавить запись');
  show('exp',n(e));show('food',n(r?.food));show('deficit',n(num(b)?Math.abs(b):null));
  show('balanceLabel',num(b)?b>0?'Дефицит':b<0?'Профицит':'Баланс':'Баланс');
  show('balanceDetail','Расход − питание');
  show('expDetail',num(e)?n(r.resting)+' + '+n(r.active):'Покой + активность');
  $('energyNote').hidden=!!r && r.dayClosed && num(b);
  show('energyNote',!r?'Нет записи за выбранную дату.':!num(b)?'Для расчёта нужны расход в покое, активный расход и питание.':'День ещё не закрыт — данные предварительные.');
  const w=weekInfo(selected);
  show('weekPeriod',formatDate(w.start,{day:'numeric',month:'short'})+' — '+formatDate(w.dates[6],{day:'numeric',month:'short'}));
  show('weekCount',w.count+' / 7 дней');show('weekly',num(w.total)?signed(w.total)+' ккал':'—');
  show('average',w.count&&num(w.total)?signed(w.total/w.count)+' ккал':'—');
  show('weekSource',w.archived?'Из импортированного отчёта':w.count?'По закрытым дням':'Нет закрытых дней');
  show('weekNote',w.archived?'Недельный итог указан в исходном отчёте; отдельных записей за все дни пока нет.':w.complete?'Учтены все дни до выбранной даты.':'Пропуски и предварительные дни не считаются нулём и не входят в итог.');
  $('weekDays').replaceChildren(...w.dates.map(date=>{
    const day=records[date], bal=balance(day);
    const btn=el('button','day-cell'+(date===selected?' selected':'')+(day?.dayClosed&&num(bal)?' confirmed':day?' draft':''));
    btn.type='button';btn.setAttribute('aria-label',formatDate(date,{weekday:'long',day:'numeric',month:'long'})+(day?', '+(day.dayClosed?'закрыт':'предварительно'):''));
    if(date===selected)btn.setAttribute('aria-current','date');
    btn.append(el('span','',formatDate(date,{weekday:'short'})),el('b','',String(dayDate(date).getUTCDate())),el('span','day-value',num(bal)?signed(bal):'—'));
    btn.addEventListener('click',()=>choose(date));return btn;
  }));
  for(const k of ['steps','sleepScore','restingHR','hrv','stress','weight','protein','fat','carbs']){
    const unit={restingHR:' уд/мин',hrv:' мс'}[k]||'';
    show(k,num(r?.[k])?n(r[k],k==='weight'?2:1)+unit:'—');
  }
  show('sleep',num(r?.sleepMinutes)?Math.floor(r.sleepMinutes/60)+' ч '+r.sleepMinutes%60+' мин':'—');
  show('notesText',r?.notes||'Нет заметок.');
  const sorted=Object.values(records).sort((a,b)=>b.date.localeCompare(a.date));
  show('historyCount',sorted.length?String(sorted.length):'');
  $('historyList').replaceChildren(...(sorted.length?sorted.slice(0,14).map(item=>{
    const btn=el('button','history-row'+(item.date===selected?' selected':''));btn.type='button';
    btn.append(el('span','',formatDate(item.date,{day:'numeric',month:'long',year:'numeric'})),el('span','',item.dayClosed?'Закрыт':'Предварительно'));btn.addEventListener('click',()=>choose(item.date));return btn
  }):[el('p','history-empty','История появится после добавления или импорта первой записи.')]));
  $('exportButton').disabled=!sorted.length;
}
const form=$('editForm');
for(const [key,label,max,step] of fields){
  const l=el('label','',label);const input=document.createElement('input');input.name=key;input.type='number';input.min='0';input.max=String(max);input.step=String(step);input.inputMode=step===1?'numeric':'decimal';input.placeholder='—';l.append(input);$('formFields').append(l)
}
let editing;
$('editButton').addEventListener('click',()=>{
  editing=selected;const r=records[editing];show('editDate',formatDate(editing,{weekday:'long',day:'numeric',month:'long',year:'numeric'}));
  for(const [key] of fields)form.elements[key].value=r?.[key]??'';
  form.elements.dayClosed.checked=r?.dayClosed===true;form.elements.notes.value=r?.notes||'';
  $('deleteButton').hidden=!r;feedback('',false,'formFeedback');$('editDialog').showModal();
});
$('closeDialog').addEventListener('click',()=>$('editDialog').close());
form.addEventListener('submit',event=>{
  event.preventDefault();
  try{
    const r={date:editing,dayClosed:form.elements.dayClosed.checked,notes:form.elements.notes.value};
    for(const [key] of fields)r[key]=form.elements[key].value===''?null:form.elements[key].valueAsNumber;
    const previous=records[editing];
    if(previous?.weekCompleteThroughDate && r.dayClosed && r.resting===previous.resting && r.active===previous.active && r.food===previous.food){
      Object.assign(r,{weekStart:previous.weekStart,weekCompleteThroughDate:true,weeklyDeficit:previous.weeklyDeficit});
    }
    const clean=normalize(r);
    if(!save(Object.assign(Object.create(null),records,{[editing]:clean})))throw Error('Не удалось сохранить запись в браузере.');
    $('editDialog').close();feedback('Запись сохранена.');choose(editing);
  }catch(e){feedback(e.message,true,'formFeedback')}
});
$('deleteButton').addEventListener('click',()=>{
  if(!confirm('Удалить запись за выбранную дату?'))return;
  const next=Object.assign(Object.create(null),records);delete next[editing];
  if(!save(next)){feedback('Не удалось удалить запись.',true,'formFeedback');return}
  $('editDialog').close();feedback('Запись удалена.');render();
});
$('prev').addEventListener('click',()=>choose(offset(selected,-1)));
$('next').addEventListener('click',()=>choose(offset(selected,1)));
$('today').addEventListener('click',()=>choose(localToday()));
$('datePicker').addEventListener('change',e=>choose(e.target.value));
$('importButton').addEventListener('click',()=>$('importFile').click());
$('importFile').addEventListener('change',async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  try{
    if(file.size>5e6)throw Error('Файл слишком большой (до 5 МБ).');
    const text=await file.text();
    let data;
    if(/\.html?$/i.test(file.name) || text.trim().startsWith('<')){
      const doc=new DOMParser().parseFromString(text,'text/html'), source=doc.getElementById('report-data');
      if(!source)throw Error('В HTML не найден блок report-data.');
      data=JSON.parse(source.textContent);
    } else data=JSON.parse(text);
    const incoming=Array.isArray(data)?data:Array.isArray(data?.reports)?data.reports:[data];
    if(!incoming.length)throw Error('Файл не содержит записей.');
    const clean=incoming.map(normalize),conflicts=clean.filter(r=>records[r.date]);
    if(conflicts.length && !confirm('Импорт заменит '+conflicts.length+' существующих записей. Продолжить?'))return;
    const next=Object.assign(Object.create(null),records);for(const r of clean)next[r.date]=r;
    if(!save(next))throw Error('Не удалось сохранить импортированные записи.');
    feedback('Импортировано записей: '+clean.length+'.');choose(clean.map(r=>r.date).sort().at(-1));
  }catch(err){feedback('Импорт не выполнен: '+err.message,true)}
});
$('exportButton').addEventListener('click',()=>{
  const data={version:1,profile:'yk',reports:Object.values(records).sort((a,b)=>a.date.localeCompare(b.date))};
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=document.createElement('a');
  a.href=url;a.download='yk-health-'+localToday()+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
render();
