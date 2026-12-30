'use strict';
// Pure functions: no DOM, no storage. Used by app.js and test.js.
const Logic=(()=>{
const AREA=[['hip flexors?',['Hip flexors']],['side core|obliques?',['Side core']],['lower back',['Lower back']],['upper back|thoracic',['Upper back']],
 ['lower body|legs?',['Quads','Hamstrings','Glutes','Adductors','Calves']],['upper body',['Upper back','Chest','Shoulders']],
 ['core|trunk|abs|abdominals?|stomach',['Core','Side core']],['glutes?|gluts?|bum|butt',['Glutes']],['hips?',['Hips','Glutes','Hip flexors']],
 ['quads?|thighs?',['Quads']],['hamstrings?|hammys?|hammies',['Hamstrings']],['groin|adductors?|inner thighs?',['Adductors']],['calf|calves',['Calves']],
 ['shins?|tibs?',['Shins']],['ankles?',['Ankles']],['foot|feet|toes?',['Feet']],['chest|pecs?',['Chest']],['shoulders?',['Shoulders']],['back|spine',['Upper back','Lower back']]]
 .sort((a,b)=>(/inner/.test(b[0])?1:0)-(/inner/.test(a[0])?1:0));
const TYPE=[['stretch\\w*|mobility|loosen\\w*|flexib\\w*',['Mobility']],['strength\\w*|strong|heavy',['Strength']],['plyo\\w*|jump\\w*|hop\\w*|explosive',['Plyometric']],['isometrics?|holds?|planks?',['Isometric hold']],['balance|stability',['Balance']],['warm\\W?up',['Warm-up']]];
const KIT=[['bands?|banded',['Resistance band']],['sliders?|slide plates?|sliding',['Sliders']],['machines?',['Gym machine']],['dumbbells?',['Dumbbells']],['foam roller|roller',['Foam roller']]];
const uniq=a=>[...new Set(a)];
function parse(text){
 let s=' '+text.toLowerCase().replace(/[’']/g,"'")+' ';const f={where:null,areas:[],types:[],kit:[],not:[],minutes:null,count:null,status:null,bodyweight:false};
 const eat=(re,fn)=>{s=s.replace(new RegExp('\\b(?:'+re+')\\b','g'),(...m)=>{fn(...m);return ' '})};
 eat('no equipment|bodyweight|body weight',()=>f.bodyweight=true);
 // "not my quads or hips": everything listed after the negative word is excluded
 const names=AREA.map(a=>a[0]).join('|');
 eat('(?:no|not|avoid(?:ing)?|without|skip|except|nothing for)(?: (?:my|the|any))? ((?:'+names+')(?:(?:,| and| or|, or|, and)(?: my| the)? (?:'+names+'))*)',(m,list)=>{let l=list;for(const [re,v] of AREA)l=l.replace(new RegExp('\\b(?:'+re+')\\b','g'),()=>{f.not.push(...v);return ' '})});
 eat('(\\d+) ?(?:exercises|moves)',(m,n)=>f.count=+n);
 eat('(\\d+) ?-? ?(?:minutes?|mins?|m)',(m,n)=>f.minutes=+n);
 eat('half an hour|half hour',()=>f.minutes=30);eat('(?:an|one|1) ?(?:hour|hr)',()=>f.minutes=60);eat('quick|short',()=>f.minutes=f.minutes||15);
 eat('home|house',()=>f.where='home');eat('gym',()=>f.where='gym');
 eat('current|latest|recent',()=>f.status='current');eat('past|old|older|previous',()=>f.status='past');
 for(const [re,v] of KIT)eat(re,()=>f.kit.push(...v));for(const [re,v] of AREA)eat(re,()=>f.areas.push(...v));for(const [re,v] of TYPE)eat(re,()=>f.types.push(...v));
 f.not=uniq(f.not);f.areas=uniq(f.areas).filter(a=>!f.not.includes(a));f.types=uniq(f.types);f.kit=uniq(f.kit);
 f.understood=!!(f.where||f.areas.length||f.types.length||f.kit.length||f.not.length||f.minutes||f.count||f.status||f.bodyweight);return f}
const canHome=(x,kit)=>x.equipment.every(e=>kit.includes(e));
const rows=d=>d.sets||3;
function seconds(x,rest=60,rx=x.prescriptions[0]){const d=rx.dose,per=d.unit==='sec'?(d.hi||40):(d.hi||12)*4;return rows(d)*(per*(d.side?2:1)+rest)}
function matches(x,f,o){return !(o.hidden||[]).includes(x.id)&&!(o.held||[]).includes(x.id)&&(f.where!=='home'||canHome(x,o.kit))&&(!f.areas.length||x.areas.some(a=>f.areas.includes(a)))&&!x.areas.some(a=>(f.not||[]).includes(a))
 &&(f.types.length?f.types.includes(x.type):x.type!=='Warm-up')&&(!f.status||x.status===f.status)&&(!(f.kit||[]).length||x.equipment.some(e=>f.kit.includes(e)))
 &&(!f.bodyweight||x.equipment.every(e=>['Mat','Bench or chair','Step','Cushion'].includes(e)))}
// o: {kit, hidden, lastDone:{id:ms}, now, rest, random}
function score(x,f,o){const days=o.lastDone&&o.lastDone[x.id]?(o.now-o.lastDone[x.id])/864e5:14;
 const l=o.areaLast||{},tired=['Strength','Isometric hold'].includes(x.type)&&x.areas.slice(0,1).some(a=>l[a]&&o.now-l[a]<48*36e5);
 return (tired?-4:0)+(f.areas.includes(x.areas[0])?3:0)+(x.status==='current'?1.5:0)+Math.min(days,14)/7+(f.where==='gym'&&!canHome(x,o.kit)?2:0)+(o.random||Math.random)()*1.5}
const ORDER=['Warm-up','Plyometric','Balance','Strength','Isometric hold','Mobility'];
function suggest(all,f,o){let pool=all.filter(x=>matches(x,f,o)).map(x=>({x,s:score(x,f,o)}));const out=[],seen={};let t=0;const limit=(f.minutes||30)*60;
 while(pool.length&&(f.count?out.length<f.count:true)){
  const val=p=>{const a=f.areas.length?p.x.areas.filter(a=>f.areas.includes(a)):p.x.areas.slice(0,1);return p.s-2.5*Math.min(...a.map(k=>seen[k]||0))};
  pool.sort((a,b)=>val(b)-val(a));const i=f.count?0:pool.findIndex(p=>t+seconds(p.x,o.rest)<=limit+60||!out.length);if(i<0)break;
  const [p]=pool.splice(i,1);out.push(p.x);t+=seconds(p.x,o.rest);p.x.areas.forEach(a=>seen[a]=(seen[a]||0)+1)}
 return out.sort((a,b)=>ORDER.indexOf(a.type)-ORDER.indexOf(b.type))}
const swap=(...a)=>alternatives(...a)[0]||null;
// Exercises that share an area with x, best match first.
function alternatives(all,x,used,f,o){return all.filter(y=>!used.includes(y.id)&&y.areas.some(a=>x.areas.includes(a))&&matches(y,{...f,areas:[],types:f.types},o))
 .map(y=>({y,s:score(y,{...f,areas:x.areas},o)+(y.type===x.type?2:0)})).sort((a,b)=>b.s-a.s).map(p=>p.y)}
// Take exercise n out of a workout. Ticked sets are kept as the record; the untouched rest goes. Returns true if anything was kept.
function drop(w,n){const i=w.items[n],d=i.sets.filter(s=>s.done);if(d.length){i.sets=d;return true}w.items.splice(n,1);return false}
function lastSets(history,id,rx){for(const w of history){const it=w.items.find(i=>i.ex===id&&i.rx===rx&&i.sets.some(s=>s.done));if(it)return{date:w.start,sets:it.sets.filter(s=>s.done)}}return null}
function newItem(x,rx,history){const r=x.prescriptions.find(p=>p.date===rx)||x.prescriptions[0],l=lastSets(history,x.id,r.date),n=rows(r.dose);
 return{ex:x.id,rx:r.date,note:'',pain:false,effort:'',useW:x.load==='weight'||!!(l&&l.sets.some(s=>s.w)),sets:Array.from({length:n},(_,i)=>{const p=l&&(l.sets[i]||l.sets[l.sets.length-1]);return{v:r.dose.lo?String(r.dose.lo):'',w:p?p.w||'':'',band:p?p.band||'':'',done:false}})}}
// ---------- weekly plan
// A session is written date_time_place_minutes[_tags], e.g. 2027-01-04_2000_gym_45_quads.side-core
const slug=a=>a.toLowerCase().replace(/ /g,'-'),PLACES={home:'Home',gym:'Gym',hotel:'Hotel room',run:'Run'};
const ALL={};for(const [,v] of [...AREA,...TYPE])for(const k of v)ALL[slug(k)]=k;const TYPES=TYPE.flatMap(t=>t[1]);
function session(t){const m=/^(\d{4}-\d\d-\d\d)_([01]\d|2[0-3])([0-5]\d)_(home|gym|hotel|run)_(\d{1,3})(?:_([a-z.-]+))?$/.exec(t);if(!m||isNaN(new Date(m[1]+'T12:00'))||ymd(new Date(m[1]+'T12:00'))!==m[1])return null;
 const tags=(m[6]||'').split('.').filter(Boolean);if(tags.some(k=>!ALL[k])||+m[5]<5||+m[5]>240)return null;return{id:m[1]+'_'+m[2]+m[3],date:m[1],time:m[2]+':'+m[3],place:m[4],minutes:+m[5],tags:tags.map(k=>ALL[k]),log:null,mark:null,reason:''}}
const week=t=>{const a=String(t||'').split(',').filter(Boolean).map(session);return a.length&&a.every(Boolean)?a:null};
const ymd=d=>{d=new Date(d);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const addDays=(day,n)=>{const d=new Date(day+'T12:00');d.setDate(d.getDate()+n);return ymd(d)};
const monday=day=>addDays(day,-((new Date(day+'T12:00').getDay()+6)%7));
// A new plan replaces what was planned in the weeks it covers, but never a session already logged or marked.
function merge(plan,add){const weeks=add.map(s=>monday(s.date)),keep=plan.filter(s=>s.log||s.mark||!weeks.includes(monday(s.date)));
 return[...keep,...add.filter(s=>!keep.some(k=>k.id===s.id))].sort((a,b)=>a.id<b.id?-1:1)}
const planFilter=s=>({where:s.place==='gym'?'gym':'home',areas:s.tags.filter(t=>!TYPES.includes(t)),types:s.tags.filter(t=>TYPES.includes(t)),kit:[],not:[],minutes:s.minutes,count:null,status:null,bodyweight:false});
function status(s,history,today){const w=s.log&&history.find(h=>h.id===s.log);
 if(w){const t=w.items.reduce((n,i)=>n+i.sets.length,0),d=w.items.reduce((n,i)=>n+i.sets.filter(x=>x.done).length,0);return{key:d>=t*.8?'completed':'partial',on:ymd(w.start)}}
 if(s.mark)return{key:s.mark.key,on:s.mark.on};return{key:s.date<today?'missed':'planned',on:null}}
const STATUS={completed:'Completed',partial:'Partial',missed:'Missed',planned:'Planned'};
const statusText=(s,st)=>STATUS[st.key]+(st.on&&st.on!==s.date&&st.key!=='missed'?' (moved to '+st.on+')':'')+(st.key==='missed'&&s.reason?' ('+s.reason+')':'');
// The planned session a finished workout belongs to: the one it was opened from, else that day's first open one.
const matchPlan=(plan,w)=>plan.find(s=>s.id===w.plan&&!s.log)||plan.find(s=>s.date===ymd(w.start)&&!s.log&&!s.mark&&s.place!=='run')||null;
function areaLast(history,byId){const l={};for(const w of history)for(const i of w.items)if(byId[i.ex]&&i.sets.some(s=>s.done))for(const a of byId[i.ex].areas)l[a]=Math.max(l[a]||0,w.start);return l}
// Exercises whose latest log noted pain are left out of suggestions for 14 days.
function held(history,now){const seen={},out=[];for(const w of history)for(const i of w.items)if(!seen[i.ex]&&(i.pain||i.sets.some(s=>s.done))){seen[i.ex]=1;if(i.pain&&now-w.start<14*864e5)out.push(i.ex)}return out}
// Ready for more: the top of the rep range on every set, at one weight, in the last two sessions of the same target.
function ready(history,x,rx){const r=x.prescriptions.find(p=>p.date===rx)||x.prescriptions[0];if(x.load!=='weight'||r.dose.unit!=='reps'||!r.dose.hi)return null;const l=[];
 for(const w of history){const i=w.items.find(i=>i.ex===x.id&&i.rx===r.date&&i.sets.some(s=>s.done));if(i)l.push(i);if(l.length===2)break}
 if(l.length<2||l.some(i=>i.pain||i.sets.some(s=>!s.done||+s.v<r.dose.hi||!+s.w)))return null;const lo=i=>Math.min(...i.sets.map(s=>+s.w));return lo(l[0])>=lo(l[1])?lo(l[0]):null}
function weekText({plan,history,runs,byId,routines,now,physio}){const today=ymd(now),from=addDays(today,-13),out=['Physio app summary, '+today];
 const recent=plan.filter(s=>s.date>=from&&s.date<=addDays(today,7));out.push('','Planned sessions:');
 if(!recent.length)out.push('none');for(const s of recent)out.push(`${s.date} ${s.time} ${PLACES[s.place]} ${s.minutes} min${s.tags.length?' '+s.tags.join(', '):''}: ${statusText(s,s.date===today&&!s.log&&!s.mark?{key:'planned'}:status(s,history,today))}`);
 const extra=history.filter(w=>ymd(w.start)>=from&&!plan.some(s=>s.log===w.id));if(extra.length)out.push('','Other workouts: '+extra.map(w=>ymd(w.start)+' '+w.items.filter(i=>i.sets.some(s=>s.done)).map(i=>byId[i.ex]?byId[i.ex].name:i.name).join(', ')).join('; '));
 const l=areaLast(history,byId),all=[...new Set(Object.values(byId).flatMap(x=>x.areas))].sort();out.push('','Days since each area was trained: '+all.map(a=>a+' '+(l[a]?Math.round((new Date(today+'T12:00')-new Date(ymd(l[a])+'T12:00'))/864e5):'never')).join(', '));
 const pain=[];for(const w of history)if(ymd(w.start)>=from)for(const i of w.items)if(i.pain||i.note||i.effort==='hard')pain.push(`${ymd(w.start)} ${byId[i.ex]?byId[i.ex].name:i.name}${i.pain?' [caused pain]':''}${i.effort==='hard'?' [too hard]':''}${i.note?' '+i.note.replace(/\s+/g,' '):''}`);if(pain.length)out.push('','Pain and notes: '+pain.join('; '));
 const up=Object.values(byId).map(x=>[x,ready(history,x)]).filter(p=>p[1]);if(up.length)out.push('','Ready for a little more weight: '+up.map(([x,w])=>x.name+' (now '+w+'kg)').join(', '));
 const rp=routines.filter(r=>r.weeks).sort((a,b)=>a.date<b.date?1:-1)[0];if(rp){const n=nextRun(rp,runs);out.push('',rp.name+': '+(n?(n.done?n.done+' sessions done, next is':'not started, first is')+` week ${n.week} ${n.name}: ${n.text}`:'finished'))}
 const ap=(physio||[]).filter(a=>a.date>=today).sort((a,b)=>a.date<b.date?-1:1)[0];if(ap)out.push('','Next physio appointment: '+ap.date+(ap.time?' '+ap.time:''));
 const slots={};for(const s of plan){if(s.date<addDays(today,-56)||s.date>=today)continue;const k=new Date(s.date+'T12:00').toLocaleDateString('en-GB',{weekday:'long'})+' '+(+s.time.slice(0,2)<12?'morning':+s.time.slice(0,2)<17?'afternoon':'evening');const q=slots[k]=slots[k]||[0,0];q[1]++;if(status(s,history,today).key!=='missed')q[0]++}
 if(Object.keys(slots).length)out.push('','Last 8 weeks by slot (done or partial / planned): '+Object.entries(slots).map(([k,v])=>`${k} ${v[0]}/${v[1]}`).join(', '));return out.join('\n')}
// Plain-text summary for the physio, covering everything logged from a date.
function physioText({plan,history,runs,byId,routines,from,questions,now}){const d=x=>new Date((typeof x==='string'?x+'T12:00':x)).toLocaleDateString('en-GB',{day:'numeric',month:'short'}),nm=i=>byId[i.ex]?byId[i.ex].name:i.name,today=ymd(now);
 const H=history.filter(w=>ymd(w.start)>=from).slice().reverse(),out=[`Summary since ${d(from)}`,''],done=i=>i.sets.filter(s=>s.done),un=i=>i.unit||(byId[i.ex]?byId[i.ex].prescriptions[0].dose.unit:'reps');
 const runN=Object.values(runs).filter(t=>ymd(t)>=from).length,miss=plan.filter(s=>s.date>=from&&s.date<today&&status(s,history,today).key==='missed');
 out.push(`${H.length} ${H.length===1?'workout':'workouts'} logged${runN?`, ${runN} ${runN===1?'run':'runs'} done`:''}${miss.length?`, ${miss.length} planned ${miss.length===1?'session':'sessions'} missed`+(miss.some(s=>s.reason)?' ('+[...new Set(miss.map(s=>s.reason).filter(Boolean))].join(', ')+')':''):''}.`);
 const all=H.flatMap(w=>w.items.map(i=>({i,w}))),list=(t,f)=>{const r=all.filter(f);if(r.length)out.push('',t,...r.map(({i,w})=>`- ${nm(i)}, ${d(w.start)}${i.note?': '+i.note.replace(/\s+/g,' ').trim():''}`))};
 list('Caused pain:',({i})=>i.pain);list('Too hard:',({i})=>!i.pain&&i.effort==='hard');list('Too easy:',({i})=>!i.pain&&i.effort==='easy');list('Other notes:',({i})=>!i.pain&&!['hard','easy'].includes(i.effort)&&i.note);
 const by={};for(const {i,w} of all)if(done(i).length)(by[i.ex]=by[i.ex]||[]).push({i,w});const best=x=>{const s=done(x.i),t=s.reduce((a,b)=>(+b.w||0)>(+a.w||0)?b:a);return `${s.length} x ${setText(t,un(x.i))}`};
 if(Object.keys(by).length)out.push('','What I did:',...Object.values(by).map(l=>`- ${nm(l[0].i)} (${l.length}x): ${best(l[0])}${l.length>1&&best(l[l.length-1])!==best(l[0])?', now '+best(l[l.length-1]):''}`));
 if(questions&&questions.trim())out.push('','Questions:',questions.trim());return out.join('\n')}
function nextRun(r,runs){let done=0,n=null;for(const k of r.weeks)k.sessions.forEach((s,i)=>{const id=r.date+'/'+k.week+'/'+i;if(runs[id])done++;else if(!n)n={id,week:k.week,...s}});return n&&{...n,done}}
const left=i=>i.sets.some(s=>!s.done);
function next(w,cur){const n=w.items.length,at=k=>(cur+k)%n;if(w.mode!=='circuit'&&left(w.items[cur]))return cur;for(let k=1;k<=n;k++)if(left(w.items[at(k)]))return at(k);return -1}
function setText(s,unit){return(s.v?s.v+(unit==='sec'?' sec':' reps'):'done')+(s.w?' at '+s.w+'kg':'')+(s.band?', '+s.band+' band':'')}
function youtube(u){const m=String(u).match(/^https?:\/\/(?:www\.|m\.)?(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/))([\w-]{11})/);return m?m[1]:null}
return{parse,canHome,rows,seconds,matches,suggest,swap,alternatives,drop,lastSets,newItem,next,left,setText,youtube,session,week,ymd,addDays,monday,merge,planFilter,status,statusText,matchPlan,areaLast,held,ready,weekText,physioText,nextRun,PLACES}})();
if(typeof module!=='undefined')module.exports=Logic;
