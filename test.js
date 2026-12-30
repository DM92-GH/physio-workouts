// Run: node test.js <path to physio-pack.json>
const L=require('./logic.js'),assert=require('assert'),P=JSON.parse(require('fs').readFileSync(process.argv[2]));
const o={kit:P.homeKit,hidden:[],lastDone:{},now:Date.now(),rest:60};let f;
f=L.parse('30 min glutes and hips at home');assert.deepEqual([f.minutes,f.where,f.areas],[30,'home',['Glutes','Hips','Hip flexors']]);
f=L.parse('quick core session at the gym, no quads or hamstrings');assert.deepEqual([f.minutes,f.where,f.areas,f.not],[15,'gym',['Core','Side core'],['Quads','Hamstrings']]);
f=L.parse('stretch my inner thighs and lower back for half an hour');assert.deepEqual([f.areas.sort(),f.types,f.minutes],[['Adductors','Lower back'],['Mobility'],30]);
f=L.parse('6 exercises for hip flexors with bands');assert.deepEqual([f.count,f.areas,f.kit],[6,['Hip flexors'],['Resistance band']]);
f=L.parse('45 minute leg day');assert(f.areas.includes('Quads')&&f.minutes===45);assert(!L.parse('surprise me').understood);
for(let n=0;n<300;n++)for(const q of ['30 min glutes and hips at home','45 min legs at the gym','15 min core at home','an hour at the gym','20 min mobility at home, not my hamstrings','6 exercises at home']){
 const f=L.parse(q),r=L.suggest(P.exercises,f,o);assert(r.length,q);assert.equal(new Set(r).size,r.length);
 if(f.count)assert.equal(r.length,f.count);else assert(r.length===1||r.reduce((t,x)=>t+L.seconds(x),0)<=f.minutes*60+60,q);
 for(const x of r){if(f.where==='home')assert(L.canHome(x,P.homeKit));if(f.areas.length)assert(x.areas.some(a=>f.areas.includes(a)));assert(!x.areas.some(a=>f.not.includes(a)))}}
const X=n=>P.exercises.find(x=>x.name===n);assert(!L.canHome(X('Kettlebell Hip Flexion'),P.homeKit));
const w={mode:'circuit',items:[L.newItem(X('Dead Bug'),null,[]),L.newItem(X('Bird Dog'),null,[])]};w.items[0].sets[0].done=true;assert.equal(L.next(w,0),1);w.mode='straight';assert.equal(L.next(w,0),0);
const h=[{start:1,items:[{ex:X('Single Leg Press').id,rx:'2026-11-25',sets:[{v:'8',w:'40',done:true}]}]}];
assert.equal(L.newItem(X('Single Leg Press'),null,h).sets[2].w,'40');assert.equal(L.newItem(X('Single Leg Press'),'2025-11-07',h).sets[0].w,'');
assert.equal(L.youtube('https://youtu.be/dQw4w9WgXcQ?t=3'),'dQw4w9WgXcQ');assert.equal(L.youtube('https://programme.app/x'),null);
// weekly plan
const s1=L.session('2027-01-04_2000_gym_45_quads.side-core.strength');assert.deepEqual([s1.id,s1.time,s1.place,s1.minutes,s1.tags],['2027-01-04_2000','20:00','gym',45,['Quads','Side core','Strength']]);
for(const bad of ['2027-02-30_2000_gym_45','2027-01-04_2500_gym_45','2027-01-04_2000_pool_45','2027-01-04_2000_gym_45_nose','x'])assert.equal(L.session(bad),null,bad);
assert.equal(L.week('2027-01-04_2000_gym_45,junk'),null);assert.equal(L.monday('2027-01-03'),'2026-12-28');assert.equal(L.monday('2027-01-04'),'2027-01-04');
let pl=L.week('2027-01-04_2000_gym_45,2027-01-06_0700_home_20');pl[0].log=9;pl=L.merge(pl,L.week('2027-01-07_0700_home_20'));assert.deepEqual(pl.map(s=>s.id),['2027-01-04_2000','2027-01-07_0700']);
const at=(d,h=20)=>new Date(d+'T'+String(h).padStart(2,'0')+':00').getTime(),lp=X('Single Leg Press'),wk=(id,d,sets,x={})=>({id,start:at(d),end:at(d)+1,items:[{ex:lp.id,rx:'2026-11-25',note:'',pain:false,sets,...x}]}),st=(v,w,done=true)=>({v,w,done});
const H=[wk(9,'2027-01-05',[st('8','40'),st('8','40'),st('8','40'),st('8','40'),st('8','40',false)])];assert.deepEqual(L.status(pl[0],H,'2027-01-08'),{key:'completed',on:'2027-01-05'});assert.match(L.statusText(pl[0],L.status(pl[0],H,'2027-01-08')),/moved to 2027-01-05/);
assert.equal(L.status(pl[1],H,'2027-01-08').key,'missed');assert.equal(L.status(pl[1],H,'2027-01-07').key,'planned');H[0].items[0].sets[0].done=false;assert.equal(L.status(pl[0],H,'2027-01-08').key,'partial');
const full=[st('8','40'),st('8','40')];assert.equal(L.ready([wk(2,'2027-01-05',full),wk(1,'2027-01-01',full)],lp),40);assert.equal(L.ready([wk(2,'2027-01-05',full)],lp),null);assert.equal(L.ready([wk(2,'2027-01-05',full),wk(1,'2027-01-01',[st('6','40')])],lp),null);assert.equal(L.ready([wk(2,'2027-01-05',full,{pain:true}),wk(1,'2027-01-01',full)],lp),null);
const PH=[wk(2,'2027-01-05',full,{pain:true})],now=at('2027-01-06',7);assert.deepEqual(L.held(PH,now),[lp.id]);assert.deepEqual(L.held(PH,at('2027-01-25')),[]);
const byId=Object.fromEntries(P.exercises.map(x=>[x.id,x]));for(let n=0;n<100;n++){const r=L.suggest(P.exercises,L.planFilter(s1),{...o,held:[lp.id]});assert(r.length&&!r.includes(lp));const q=L.suggest(P.exercises,L.planFilter(L.session('2027-01-04_2000_hotel_20')),{...o,kit:['Resistance band','Mat']});assert(q.length&&q.every(x=>x.equipment.every(e=>['Resistance band','Mat'].includes(e))))}
const txt=L.weekText({plan:pl,history:PH,runs:{},byId,routines:P.routines,now:at('2027-01-10',18)});for(const re of [/2027-01-07 07:00 Home 20 min: Missed/,/Quads 5/,/caused pain/,/not started, first is week 1 Long run/,/Thursday morning 0\/1/])assert.match(txt,re);
const PT=[wk(3,'2027-01-08',[st('8','45'),st('8','45')],{note:'fine',effort:'easy'}),wk(2,'2027-01-05',full,{pain:true,note:'knee\nache'}),wk(1,'2026-12-01',full)];
const pt=L.physioText({plan:pl,history:PT,runs:{a:at('2027-01-06')},byId,routines:P.routines,from:'2027-01-01',questions:'Can I run?',now:at('2027-01-10',18)});
for(const re of [/^Summary since 1 Jan\n\n2 workouts logged, 1 run done, 2 planned sessions missed\./,/Caused pain:\n- Single Leg Press, 5 Jan: knee ache/,/Too easy:\n- Single Leg Press, 8 Jan: fine/,/Single Leg Press \(2x\): 2 x 8 reps at 40kg, now 2 x 8 reps at 45kg/,/Questions:\nCan I run\?$/])assert.match(pt,re);
for(const x of P.exercises){const l=L.alternatives(P.exercises,x,[x.id],{where:'gym',areas:[],types:[],kit:[],not:[]},{...o,random:()=>0});assert(!l.includes(x)&&l.every(y=>y.areas.some(a=>x.areas.includes(a))))}
const dw={items:[L.newItem(lp,null,[]),L.newItem(X('Dead Bug'),null,[])]};dw.items[0].sets[0].done=true;assert(L.drop(dw,0));assert.deepEqual([dw.items.length,dw.items[0].sets.length],[2,1]);assert(!L.drop(dw,1));assert.equal(dw.items.length,1);
const V=f=>/VERSION='(v\d+)'/.exec(require('fs').readFileSync(__dirname+'/'+f,'utf8'))[1];assert.equal(V('sw.js'),V('app.js'));
console.log('logic tests passed');
for(const q of ['30 min glutes and hips at home','45 min legs at the gym'])console.log(q,'=>',L.suggest(P.exercises,L.parse(q),o).map(x=>x.name));
