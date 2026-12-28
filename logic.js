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
function matches(x,f,o){return !(o.hidden||[]).includes(x.id)&&(f.where!=='home'||canHome(x,o.kit))&&(!f.areas.length||x.areas.some(a=>f.areas.includes(a)))&&!x.areas.some(a=>(f.not||[]).includes(a))
 &&(f.types.length?f.types.includes(x.type):x.type!=='Warm-up')&&(!f.status||x.status===f.status)&&(!(f.kit||[]).length||x.equipment.some(e=>f.kit.includes(e)))
 &&(!f.bodyweight||x.equipment.every(e=>['Mat','Bench or chair','Step','Cushion'].includes(e)))}
// o: {kit, hidden, lastDone:{id:ms}, now, rest, random}
function score(x,f,o){const days=o.lastDone&&o.lastDone[x.id]?(o.now-o.lastDone[x.id])/864e5:14;
 return (f.areas.includes(x.areas[0])?3:0)+(x.status==='current'?1.5:0)+Math.min(days,14)/7+(f.where==='gym'&&!canHome(x,o.kit)?2:0)+(o.random||Math.random)()*1.5}
const ORDER=['Warm-up','Plyometric','Balance','Strength','Isometric hold','Mobility'];
function suggest(all,f,o){let pool=all.filter(x=>matches(x,f,o)).map(x=>({x,s:score(x,f,o)}));const out=[],seen={};let t=0;const limit=(f.minutes||30)*60;
 while(pool.length&&(f.count?out.length<f.count:true)){
  const val=p=>{const a=f.areas.length?p.x.areas.filter(a=>f.areas.includes(a)):p.x.areas.slice(0,1);return p.s-2.5*Math.min(...a.map(k=>seen[k]||0))};
  pool.sort((a,b)=>val(b)-val(a));const i=f.count?0:pool.findIndex(p=>t+seconds(p.x,o.rest)<=limit+60||!out.length);if(i<0)break;
  const [p]=pool.splice(i,1);out.push(p.x);t+=seconds(p.x,o.rest);p.x.areas.forEach(a=>seen[a]=(seen[a]||0)+1)}
 return out.sort((a,b)=>ORDER.indexOf(a.type)-ORDER.indexOf(b.type))}
function swap(all,x,used,f,o){return all.filter(y=>!used.includes(y.id)&&y.areas.some(a=>x.areas.includes(a))&&matches(y,{...f,areas:[],types:f.types},o))
 .map(y=>({y,s:score(y,{...f,areas:x.areas},o)+(y.type===x.type?2:0)})).sort((a,b)=>b.s-a.s).map(p=>p.y)[0]||null}
function lastSets(history,id,rx){for(const w of history){const it=w.items.find(i=>i.ex===id&&i.rx===rx&&i.sets.some(s=>s.done));if(it)return{date:w.start,sets:it.sets.filter(s=>s.done)}}return null}
function newItem(x,rx,history){const r=x.prescriptions.find(p=>p.date===rx)||x.prescriptions[0],l=lastSets(history,x.id,r.date),n=rows(r.dose);
 return{ex:x.id,rx:r.date,note:'',pain:false,useW:x.load==='weight'||!!(l&&l.sets.some(s=>s.w)),sets:Array.from({length:n},(_,i)=>{const p=l&&(l.sets[i]||l.sets[l.sets.length-1]);return{v:r.dose.lo?String(r.dose.lo):'',w:p?p.w||'':'',band:p?p.band||'':'',done:false}})}}
const left=i=>i.sets.some(s=>!s.done);
function next(w,cur){const n=w.items.length,at=k=>(cur+k)%n;if(w.mode!=='circuit'&&left(w.items[cur]))return cur;for(let k=1;k<=n;k++)if(left(w.items[at(k)]))return at(k);return -1}
function setText(s,unit){return(s.v?s.v+(unit==='sec'?' sec':' reps'):'done')+(s.w?' at '+s.w+'kg':'')+(s.band?', '+s.band+' band':'')}
function youtube(u){const m=String(u).match(/^https?:\/\/(?:www\.|m\.)?(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/))([\w-]{11})/);return m?m[1]:null}
return{parse,canHome,rows,seconds,matches,suggest,swap,lastSets,newItem,next,left,setText,youtube}})();
if(typeof module!=='undefined')module.exports=Logic;
