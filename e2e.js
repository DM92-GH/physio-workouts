// Run: node e2e.js <pack.json> [screenshot dir]. Needs Playwright.
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),assert=require('assert');
const [pack,shots]=process.argv.slice(2),T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webmanifest':'application/manifest+json'};
(async()=>{const srv=http.createServer((q,r)=>{let f=path.join(__dirname,q.url.split('?')[0]);if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[path.extname(f)]||'text/plain'});r.end(b)})}).listen(0);
const url='http://localhost:'+srv.address().port+'/',b=await chromium.launch(),c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,acceptDownloads:true}),p=await c.newPage();
p.setDefaultTimeout(5000);const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));p.on('dialog',d=>d.accept(d.type()==='prompt'?'Test plan':undefined));
const shot=n=>shots&&p.screenshot({path:`${shots}/${n}.png`});const act=(a,n=0)=>p.locator(`[data-act="${a}"]`).nth(n).click();
const wide=async n=>assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390,'overflow on '+n);
await p.goto(url);await p.setInputFiles('[data-file=any]',pack);await p.waitForSelector('#txt');
await p.evaluate(()=>navigator.serviceWorker.ready);await p.reload();await p.waitForFunction(()=>navigator.serviceWorker.controller);
await c.setOffline(true);srv.close();srv.closeAllConnections();await p.reload();await p.waitForSelector('#txt'); // everything below runs with no server at all
await p.fill('#txt','45 min legs at the gym');await act('describe');assert(await p.locator('[data-pick]').count()>3);await p.waitForTimeout(500);await shot('build');await wide('build');
const n0=await p.locator('[data-pick]').count();await p.locator('[data-pick]').nth(1).uncheck();const before=await p.locator('.card .open strong').nth(0).textContent();await act('swap');assert.notEqual(await p.locator('.card .open strong').nth(0).textContent(),before);
await act('savew');await act('up',1);await act('clear');await p.goto(url+'#pick');await p.fill('#lq','leg press');await act('add');await p.goto(url+'#pick');await p.fill('#lq','copenhagen');await act('add');await p.goto(url+'#pick');await p.fill('#lq','banded side');await act('add');await p.waitForTimeout(100);
await act('mode',1);await act('start');await p.waitForSelector('.set');assert.match(await p.textContent('h1'),/Single Leg Press/);
await p.fill('[data-set="0"][data-k=w]','42,5');assert.equal(await p.inputValue('[data-set="2"][data-k=w]'),'42.5');await p.waitForTimeout(150);await p.evaluate(()=>{IDBObjectStore.prototype.put=()=>{}}); // the database write never lands, as when the app is killed mid-save
await act('tick');await p.waitForSelector('#rest:not([hidden])');await shot('do');await wide('do');
await p.reload();await p.waitForSelector('.set.done');assert.equal(await p.inputValue('[data-set="0"][data-k=w]'),'42.5'); // survives the app being closed
assert.match(await p.locator('.acts .pri').textContent(),/Next: Copenhagen/);await p.locator('.acts .pri').click();await p.waitForFunction(()=>document.querySelector('h1').textContent==='Copenhagen Plank');
await act('watch');await p.waitForTimeout(2200);await act('watch');assert.equal(await p.inputValue('[data-set="0"][data-k=v]'),'2');await act('tick');await p.fill('[data-felt]','ok <b>x</b>');await p.check('#pain');
await p.goto(url+'#do/2');await p.selectOption('[data-set="0"][data-k=band]','heavy');await act('tick');await p.goto(url+'#workout');await p.waitForTimeout(100);await shot('workout');await wide('workout');await act('finish');await p.waitForSelector('[data-act=share]');
const t=await p.textContent('main');assert.match(t,/8? ?6 reps at 42.5kg/);assert.match(t,/2 sec/);assert.match(t,/heavy band/);assert.match(t,/ok <b>x<\/b>/);await shot('history');
await p.goto(url+'#pick');await p.fill('#lq','leg press');await act('add');await act('start');await p.waitForSelector('.set');assert.match(await p.textContent('main'),/Last time/);assert.equal(await p.inputValue('[data-set="1"][data-k=w]'),'42.5');
await p.goto(url+'#workout');await act('discard');await p.goto(url+'#library');await p.waitForTimeout(100);await shot('library');await wide('library');
await p.goto(url+'#ex/bird-dog');await p.fill('#lu','javascript:alert(1)');await act('addlink');assert.equal(await p.locator('[data-act=dellink]').count(),0);await p.fill('#lu','https://youtu.be/dQw4w9WgXcQ');await act('addlink');assert.equal(await p.locator('[data-act=play]').count(),1);await p.check('#hid');await p.waitForTimeout(100);await shot('exercise');await wide('exercise');
await p.goto(url+'#plans');await p.locator('summary',{hasText:'10-week'}).click();await p.locator('[data-run]:visible').first().check();await shot('plans');await wide('plans');
await p.goto(url+'#more');const [dl]=await Promise.all([p.waitForEvent('download'),act('backup')]);const f=await dl.path();const j=JSON.parse(fs.readFileSync(f));assert.equal(j.state.history.length,1);
await p.goto(url+'#h/'+j.state.history[0].id);await act('delh');await p.waitForTimeout(100);assert.match(await p.textContent('main'),/Finished workouts appear here/);
await p.goto(url+'#more');fs.copyFileSync(f,f+'.json');await p.setInputFiles('[data-file=backup]',f+'.json');await p.waitForTimeout(300);await p.setInputFiles('[data-file=pack]',pack);await p.waitForTimeout(500);await p.goto(url+'#history');await p.waitForTimeout(100);assert.equal(await p.locator('main .card').count(),1);
await p.goto(url+'#more');await p.waitForTimeout(100);await wide('more');assert.deepEqual(errs.filter(e=>!/ERR_INTERNET|ERR_CONNECTION|Failed to load|update a ServiceWorker/.test(e)),[]);console.log('browser tests passed (offline, server stopped)');await b.close()})().catch(e=>{console.error(e);process.exit(1)});
