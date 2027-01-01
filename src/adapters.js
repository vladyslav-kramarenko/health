export const ranges = {
  yk: {
    daily:"'Daily'!A:P", nutrition:"'Nutrition - Daily'!A:E",
    foods:"'Nutrition - Foods'!A:K", audit:"'Nutrition - Audit'!A:G",
    weight:"'Weight'!A:I", archive:"'Weight - Chat Archive'!A:D",
    sleep:"'Sleep'!A:I", hrv:"'HRV'!A:D", activities:"'Activities'!A:K",
    sauna:"'Sauna'!A:K", appleDaily:"'Apple Daily'!A:Z"
  },
  vk: {
    daily:"'Daily Activity'!A:F", weight:"'Weight'!A:F",
    renpho:"'RENPHO Daily'!A:O", sleep:"'Sleep Nights'!A:Q", activities:"'Workouts'!A:L"
  }
};
export function dateKey(v){
  if(typeof v==='number'&&Number.isFinite(v)&&v>30000&&v<80000)
    return new Date(Date.UTC(1899,11,30)+Math.floor(v)*86400000).toISOString().slice(0,10);
  if(typeof v!=='string')return null;
  let s=v.trim().match(/^(\d{4})-(\d{2})-(\d{2})(?:$|[T ])/);
  if(!s){const m=v.trim().match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})$/);if(m)s=[null,m[3],m[2].padStart(2,'0'),m[1].padStart(2,'0')]}
  if(!s)return null;const d=s.slice(1).join('-'),parsed=Date.parse(d+'T00:00:00Z');return Number.isFinite(parsed)&&new Date(parsed).toISOString().slice(0,10)===d?d:null;
}
export const shiftDate=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
export function number(v,negative=false){
  if(v===null||v===undefined||typeof v==='boolean'||String(v).trim()==='')return null;
  const n=Number(String(v).replace(/\s/g,'').replace(',','.'));return Number.isFinite(n)&&(negative||n>=0)?n:null;
}
const txt=v=>typeof v==='string'?v.trim().slice(0,4000):'';
const norm=s=>String(s??'').trim().toLowerCase();
function table(data){
  if(!Array.isArray(data)||!data.length)return [];
  const names=data[0].map(norm);return data.slice(1).map(row=>Object.fromEntries(names.map((n,i)=>[n,row[i]??null])));
}
const get=(r,...names)=>{for(const n of names){const v=r[norm(n)];if(v!==null&&v!==undefined&&v!=='')return v}return null};
const val=(r,...names)=>number(get(r,...names));
const statusText=(...values)=>values.map(txt).join(' ').toLowerCase();
const localToday=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Vancouver',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
function base(date){return {date,weight:null,food:null,burn:null,partialBurn:null,protein:null,fat:null,carbs:null,recordedBalance:null,resting:null,active:null,steps:null,sleepMinutes:null,sleepScore:null,hrv:null,restingHR:null,stress:null,bodyBattery:null,activityMinutes:null,workoutCount:null,workouts:[],cyclingCount:null,cyclingMinutes:null,cyclingMinutesCount:null,cyclingKm:null,cyclingKmCount:null,saunaMinutes:null,status:'missing',estimated:[],source:{},notes:[],quality:[]}}
function mapTable(t){return Object.fromEntries(Object.entries(t).map(([k,v])=>[k,table(v)]))}
function assign(r,k,v,source){if(v!==null&&v!==undefined){r[k]=v;r.source[k]=source}}
function addNote(r,s){const x=txt(s);if(x&&!r.notes.includes(x))r.notes.push(x)}
function mark(r,k){if(!r.estimated.includes(k))r.estimated.push(k)}
export function normalize(profile,input,{today=localToday(),start=null}={}){
  const t=mapTable(input), rows=new Map();
  const row=d=>{if(!d)return null;if(!rows.has(d))rows.set(d,base(d));return rows.get(d)};
  const each=(name,dateFields,fn)=>{for(const x of t[name]||[]){let d=dateKey(get(x,...dateFields));if(d)fn(row(d),x)}};
  const macro=new Map(), audits=new Map(), actualWeight=new Set(), seenWorkouts=new Set();
  const typeMap={
    cycling:['cycling','road biking','mountain biking','indoor cycling','virtual cycling','gravel cycling','biking','bike','ride','road cycling','e bike','ebike','velosport','велосипед','велоспорт','велопрогулка'],
    running:['running','run','trail running','indoor running','track running','virtual running','бег','біг'],
    treadmill:['treadmill','treadmill running','treadmill walking','running treadmill','walking treadmill','беговая дорожка','бігова доріжка'],
    elliptical:['elliptical','elliptical trainer','cross trainer','elliptical machine','эллипс','эллиптический тренажер','еліптичний тренажер'],
    walking:['walking','walk','indoor walking','ходьба','ходіння'],
    hiking:['hiking','hike','trekking','поход','похід'],
    swimming:['swimming','lap swimming','pool swimming','open water swimming','плавание','плавання'],
    strength:['strength','strength training','traditional strength training','functional strength training','weight training','weightlifting','силовая тренировка','силове тренування'],
    rowing:['rowing','indoor rowing','rowing machine','rower','гребля','веслування'],
    pilates:['pilates','пилатес','пілатес'],yoga:['yoga','йога'],breathwork:['breathwork','breathing exercise','дыхательная практика','дихальна практика']
  };
  const normalizedType=v=>norm(v).replace(/[_-]+/g,' ').replace(/\s+/g,' ');
  const classify=(type,name)=>{
    const t=normalizedType(type),n=normalizedType(name);
    // Explicit machine naming is meaningful; "indoor" alone does not imply treadmill.
    if(/\btreadmill\b|беговая дорожка|бігова доріжка/.test(t+' '+n))return 'treadmill';
    if(/\belliptical\b|\bcross trainer\b|эллиптический тренаж/.test(t+' '+n))return 'elliptical';
    for(const [key,values] of Object.entries(typeMap))if(values.includes(t))return key;
    return 'other';
  };
  const localStart=v=>{
    if(typeof v==='number'&&Number.isFinite(v)&&v>=0)return Math.min(1439,Math.round((v%1)*1440));
    const match=String(v??'').match(/(?:^|[T ])(\d{1,2}):(\d{2})(?::\d{2})?(?:$|[ .+Z-])/);
    return match&&Number(match[1])<24&&Number(match[2])<60?Number(match[1])*60+Number(match[2]):null;
  };
  const addWorkout=(r,x,source,typeField,idField)=>{
    const raw=txt(get(x,typeField)),name=source==='Activities'?txt(get(x,'activity name')):'';
    if(!raw&&!name)return;const normalized=normalizedType(raw);
    if(['motorcycling','motorcycle','driving','car driving'].includes(normalized))return;
    const id=get(x,idField),key=id==null?null:source+':'+String(id);
    if(key&&seenWorkouts.has(key))return;
    if(key)seenWorkouts.add(key);
    const type=classify(raw,name),duration=val(x,'duration (min)'),distance=val(x,'distance (km)'),indoorValue=norm(get(x,'indoor'));
    const workout={type,name:name.slice(0,180)||null,rawType:type==='other'?raw.slice(0,80)||null:null,
      startMinutes:localStart(get(x,source==='Activities'?'start local':'start')),duration,distance,
      calories:val(x,'calories (kcal)'),avgHR:val(x,'average hr (bpm)','avg hr (bpm)'),maxHR:val(x,'max hr (bpm)'),
      elevation:val(x,'elevation gain (m)'),indoor:['yes','true','1','да','так'].includes(indoorValue)?true:['no','false','0','нет','ні'].includes(indoorValue)?false:null,source};
    r.workouts.push(workout);assign(r,'workoutCount',r.workouts.length,source);
    if(duration!=null)assign(r,'activityMinutes',(r.activityMinutes??0)+duration,source);
    // Preserve legacy cycling fields for compatible consumers; do not double count rides.
    if(type==='cycling'){
      assign(r,'cyclingCount',(r.cyclingCount??0)+1,source);
      for(const [metric,known,v] of [['cyclingMinutes','cyclingMinutesCount',duration],['cyclingKm','cyclingKmCount',distance]])if(v!=null){
        assign(r,metric,(r[metric]??0)+v,source);assign(r,known,(r[known]??0)+1,source)
      }
    }
  };
  if(profile==='yk'){
    // Imported Garmin totals and reported energy expenditure are distinct. Never add exercise calories to totals.
    each('daily',['date'],(r,x)=>{
      const keys={steps:'steps',burn:'total calories (kcal)',resting:'resting calories (kcal)',active:'active calories (kcal)',restingHR:'resting hr (bpm)',stress:'average stress',bodyBattery:'body battery latest'};
      for(const [k,h] of Object.entries(keys))assign(r,k,val(x,h),'Garmin Daily');
      if(r.burn==null&&r.resting!=null&&r.active!=null)assign(r,'burn',r.resting+r.active,'Garmin Daily · покой + активность');
    });
    // Only fill a missing expense from Apple when both components are present; don't double-count simultaneous device sources.
    const appleByDate=new Map();
    for(const x of t.appleDaily||[]){
      const d=dateKey(get(x,'date'));if(!d)continue;const a=val(x,'basalenergyburned sum (cal)'),b=val(x,'activeenergyburned sum (cal)');
      if(a!=null&&a>0&&b!=null&&b>0){const old=appleByDate.get(d);if(!old||a+b>old.total)appleByDate.set(d,{a,b,total:a+b})}
    }
    for(const [d,v] of appleByDate){const r=row(d);if(r.burn==null){r.partialBurn=v.total;r.source.partialBurn='Apple Daily · непроверенный итог';r.quality.push('Историческая запись Apple: полнота расхода не подтверждена. Не включена в дневной баланс.')}}
    each('nutrition',['date'],(r,x)=>{
      assign(r,'food',val(x,'food kcal'),'Nutrition - Daily');assign(r,'burn',val(x,'expenditure kcal'),'Nutrition - Daily');
      assign(r,'recordedBalance',number(get(x,'deficit kcal (+) / surplus (-)'),true),'Nutrition - Daily');
      if(r.burn==null&&r.food!=null&&r.recordedBalance!=null&&r.food+r.recordedBalance>=0){r.burn=r.food+r.recordedBalance;r.source.burn='Арифметически из питания и сохранённого баланса';mark(r,'burn')}
      if(r.burn!=null)r.partialBurn=null;
      const note=get(x,'notes');addNote(r,note);const s=statusText(note);
      if(/placeholder|estimate|оценоч|плейсхолдер|приблиз/.test(s)){r.status='estimate';mark(r,'food');mark(r,'burn')}
      else if(/closed|закрыт|подтвержд/.test(s))r.status='closed';
      if(/open day|не закрыт|открыт|предварит/.test(s))r.status='open';
      // The historical balance can be used to reconstruct missing intake, clearly marked as derived.
      if(r.food==null&&r.burn!=null&&r.recordedBalance!=null&&r.burn-r.recordedBalance>=0){
        r.food=r.burn-r.recordedBalance;r.source.food='Арифметически из сохранённого баланса';mark(r,'food')
      }
    });
    each('foods',['date'],(r,x)=>{
      const m=macro.get(r.date)||{count:0,food:0,foodCount:0,protein:0,proteinCount:0,fat:0,fatCount:0,carbs:0,carbsCount:0};
      if(!get(x,'food / drink'))return;m.count++;
      for(const [k,h] of Object.entries({food:'calories (kcal)',protein:'protein (g)',fat:'fat (g)',carbs:'carbs (g)'})){const v=val(x,h);if(v!=null){m[k]+=v;m[k+'Count']++}}
      macro.set(r.date,m)
    });
    each('audit',['date'],(r,x)=>{audits.set(r.date,{status:statusText(get(x,'status')),coverage:statusText(get(x,'coverage')),delta:number(get(x,'difference'),true)});addNote(r,get(x,'review note'))});
    for(const [d,m] of macro){const r=row(d),a=audits.get(d);
      const partial=(a&&(/partial|неполн|incomplete|missing/.test(a.status+' '+a.coverage)||(a.delta!=null&&Math.abs(a.delta)>1)))||
        (r.food!=null&&m.foodCount===m.count&&Math.abs(m.food-r.food)>Math.max(3,r.food*.05));
      for(const k of ['protein','fat','carbs'])if(m[k+'Count']>0){
        assign(r,k,m[k],'Nutrition - Foods');if(partial||m[k+'Count']!==m.count||r.food==null){mark(r,k);r.quality.push(k==='protein'?'Белок: неполная детализация рациона.':k==='fat'?'Жиры: неполная детализация рациона.':'Углеводы: неполная детализация рациона.')}
      }
      if(r.food==null&&m.foodCount===m.count&&m.count){assign(r,'food',m.food,'Nutrition - Foods · сумма записей');mark(r,'food')}
    }
    // First listed measurement within a date is preferred, archive is fallback.
    each('weight',['date'],(r,x)=>{const v=val(x,'weight (kg)');if(v!=null&&!actualWeight.has(r.date)){assign(r,'weight',v,'Weight');actualWeight.add(r.date)}});
    each('archive',['date'],(r,x)=>{if(r.weight==null)assign(r,'weight',val(x,'weight kg'),'Weight - Chat Archive')});
    each('sleep',['date (wake day)'],(r,x)=>{const h=val(x,'sleep (hours)');if(h!=null)assign(r,'sleepMinutes',h*60,'Garmin Sleep');assign(r,'sleepScore',val(x,'sleep score'),'Garmin Sleep')});
    each('hrv',['date'],(r,x)=>assign(r,'hrv',val(x,'last night hrv (ms)'),'Garmin HRV'));
    each('activities',['date'],(r,x)=>addWorkout(r,x,'Activities','activity type','activity id'));
    each('sauna',['date'],(r,x)=>{const v=val(x,'total visit time (min)');if(v!=null)assign(r,'saunaMinutes',(r.saunaMinutes??0)+v,'Sauna')});
  }else if(profile==='vk'){
    each('daily',['date'],(r,x)=>{assign(r,'steps',val(x,'steps'),'Daily Activity');assign(r,'active',val(x,'active energy (kcal)'),'Daily Activity');assign(r,'burn',val(x,'total energy (kcal)'),'Daily Activity');addNote(r,get(x,'quality flags'))});
    each('renpho',['date'],(r,x)=>assign(r,'weight',val(x,'weight (kg)'),'RENPHO Daily · выбранное измерение'));
    each('weight',['date'],(r,x)=>{if(r.weight==null)assign(r,'weight',val(x,'weight (kg)'),'Weight')});
    for(const x of t.sleep||[]){const d=dateKey(get(x,'date (night of)'));if(!d)continue;const v=val(x,'asleep (min)');if(v==null)continue;const r=row(shiftDate(d,1));if(r.sleepMinutes==null||v>r.sleepMinutes)assign(r,'sleepMinutes',v,'Sleep Nights · день пробуждения')}
    each('activities',['date'],(r,x)=>addWorkout(r,x,'Workouts','activity','source record id'));
  }else throw Error('Unknown profile');
  for(const r of rows.values()){
    const audit=audits.get(r.date);
    if(r.status==='missing'){
      if(r.date>=today&&[r.food,r.burn].some(v=>v!=null))r.status='open';
      else if(audit&&/^(closed|закрыт|confirmed|подтверждён|подтвержден)$/.test(audit.status))r.status='closed';
      else if(r.recordedBalance!=null&&r.food==null&&r.burn==null)r.status='historical';
      else if(r.estimated.some(k=>['food','burn'].includes(k)))r.status='estimate';
      else if([r.food,r.burn,r.partialBurn,r.weight,r.steps,r.sleepMinutes,r.hrv,r.activityMinutes,r.workoutCount,r.cyclingCount,r.saunaMinutes].some(v=>v!=null))r.status='recorded';
    }
    // A recorded balance is not a closing confirmation. Today's preliminary values remain separate.
    if(r.date>=today&&r.status==='recorded'&&r.food!=null)r.status='open';
    if(r.burn!=null&&r.food!=null&&r.recordedBalance!=null&&Math.abs((r.burn-r.food)-r.recordedBalance)>2){r.quality.push('Записанный баланс отличается от расхода минус питание.');if(r.status==='closed')r.status='recorded'}
    r.balance=r.burn!=null&&r.food!=null?r.burn-r.food:r.recordedBalance;
  }
  return [...rows.values()].filter(r=>(!start||r.date>=start)&&r.date<=today&&r.status!=='missing').sort((a,b)=>a.date.localeCompare(b.date));
}
