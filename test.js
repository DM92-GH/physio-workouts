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
console.log('logic tests passed');
for(const q of ['30 min glutes and hips at home','45 min legs at the gym'])console.log(q,'=>',L.suggest(P.exercises,L.parse(q),o).map(x=>x.name));
