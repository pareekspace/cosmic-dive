// node controls.mjs <temp> <out>: typed dates with real key events, and the controls after history back without the page cache.
import {writeFileSync} from 'node:fs';import {start,log} from './app.mjs';
process.env.CHROME_ARGS='--disable-features=BackForwardCache'; // As when the browser has dropped the page.
const [T,out]=process.argv.slice(2),{say,need,end}=log(),b=await start(T,{before:"{const F=window.fetch.bind(window);window.hold='';window.fetch=async(u,o)=>{if(hold&&String(u).endsWith(hold))await new Promise(r=>window.release=r);return F(u,o)}}"});
const key=async(k,pause=60)=>{const n={Enter:13,Escape:27,Tab:9,ArrowUp:38}[k]??k.charCodeAt(0),text=k==='Enter'?'\r':k.length>1?undefined:k;
 await b.send('Input.dispatchKeyEvent',{type:'keyDown',key:k,code:k,windowsVirtualKeyCode:n,...(text?{text}:{})});await b.send('Input.dispatchKeyEvent',{type:'keyUp',key:k,code:k,windowsVirtualKeyCode:n});await b.sleep(pause)};
const set=async v=>{await b.run(`{const e=document.getElementById('date');document.getElementById('speed').focus();e.value='${v}';e.dispatchEvent(new Event('change'))}`);await b.until(`document.getElementById('status').hidden&&document.getElementById('credit').textContent.endsWith('${utc(v)}')`)};
// Leave as a person does: Tab passes the calendar icon inside the field first.
const leave=async how=>{await key(how);if(how==='Tab')await key('Tab')},home=()=>b.run("document.getElementById('speed').focus()");
// The clock itself, from its UTC text: midnight TDB is 23:58:50 UTC on the day before.
const utc=z=>{const d=new Date(Date.parse(z)-864e5);return d.getUTCDate()+' '+d.toLocaleString('en-US',{month:'short',timeZone:'UTC'}).toUpperCase()+' '+d.getUTCFullYear()+' 23:58:50 UTC'};
const credit=()=>b.text('credit'),field=()=>b.run("document.getElementById('date').value");
// The order of day and month in this browser, found with a field that the application does not touch.
await b.run("{const e=document.createElement('input');e.type='date';e.id='plain';document.body.append(e);e.focus()}");for(const d of '03042027')await key(d,20);
const plain=await b.run("document.getElementById('plain').value");need(['2027-04-03','2027-03-04'].includes(plain),'field order '+plain);const dmy=plain==='2027-04-03';await b.run("document.getElementById('plain').remove()");
const type=async(iso,pause)=>{const [y,m,d]=iso.split('-');await b.run("document.getElementById('date').focus()");for(const x of (dmy?d+m:m+d)+y)await key(x,pause)};
const cases=[['2027-01-10','2027-03-29'],['2027-03-20','2027-03-29'],['2027-01-10','2027-02-21'],['2026-12-29','2027-02-15'],['2027-03-05','2027-03-12'],['2027-02-10','2027-03-25']];
for(const pause of [60,250])for(const [a,z] of cases)for(const how of ['Enter','Tab']){
 await set(a);const before=await credit();await type(z,pause);need(await credit()===before,`${a} to ${z}: the clock moved while typing`);need(await field()===z,`${a} to ${z}: field ${await field()}`);
 await leave(how);await b.until(`document.getElementById('credit').textContent.endsWith('${utc(z)}')`,8000);need(await b.date()===z+' 00:00:00'&&await b.run("document.getElementById('status').hidden"),`${a} to ${z}, ${how}: ${await b.date()}`);await home()}
for(const how of ['Enter','Tab']){await set('2027-02-15');const before=await credit();await type('2028-05-01',250);await leave(how);need(/^No data for 1 May 2028/.test(await b.text('status')),'refusal '+await b.text('status'));await home();await b.sleep(100);
 need(await credit()===before&&await b.date()==='2027-02-15 00:00:00',how+': a refused date moved the clock '+await b.date());if(how==='Tab'){await b.sleep(8300);need(await b.run("document.getElementById('status').hidden"),'the reason stays')}}
await set('2027-02-15');await b.run("document.getElementById('date').focus()");await key(dmy?'2':'0');await key('Escape');need(await field()==='2027-02-15','Escape');
await home();await b.run("document.getElementById('date').focus()");await key('ArrowUp',300);const up=await b.date();need(up===(dmy?'2027-02-16':'2027-03-15')+' 00:00:00','arrow '+up);say('typed dates done, field order',dmy?'day first':'month first');
// Review findings. 1: a real click on Pause after typing during playback.
await home();await set('2027-03-20');await b.click('play');await type('2027-03-22',60);{const r=await b.run("{const r=document.getElementById('play').getBoundingClientRect();({x:r.x+r.width/2,y:r.y+r.height/2})}");
 await b.mouse('mouseMoved',r.x,r.y);await b.mouse('mousePressed',r.x,r.y,{button:'left',clickCount:1});await b.sleep(60);await b.mouse('mouseReleased',r.x,r.y,{button:'left',clickCount:1})}
await b.sleep(200);{const c=await credit();await b.sleep(600);need(/^Play/.test(await b.text('play'))&&await credit()===c&&/ (21|22) MAR 2027 /.test(c),'Pause after typing: '+await b.text('play')+' '+await credit())}
await b.set('elapsed','0','input'); // Playback moved the time of day, which a new date keeps.
// 4: only the window loses the focus: a half-typed date waits.
await home();await set('2027-03-20');{const c=await credit();await b.run("document.getElementById('date').focus()");await key('2');await b.run("document.getElementById('date').dispatchEvent(new Event('blur'))");await b.sleep(150);need(await credit()===c,'a half-typed date was applied');await key('Escape')}
// 3: the same refused date twice, 5 s apart: the second reason has its own 8 s.
await home();await type('2028-05-01',20);await leave('Tab');await b.sleep(5000);await home();await type('2028-05-01',20);await leave('Tab');await b.sleep(4500);need(/^No data for 1 May 2028/.test(await b.text('status')),'the second reason vanished early');await b.sleep(4200);need(await b.run("document.getElementById('status').hidden"),'the second reason stays');
// 2 and 5: while a week loads, a refusal says why, and the slider keeps the chosen day.
await home();await b.run("hold='week-05.bin'");await type('2027-02-05',20);await key('Enter');await b.until("/^Loading/.test(document.getElementById('status').textContent)");await home();await type('2028-05-01',20);await leave('Tab');await b.sleep(200);need(/^No data for 1 May 2028/.test(await b.text('status')),'reason lost while loading: '+await b.text('status'));
await b.set('elapsed','7200','input');await b.run("hold='';release()");await b.until("document.getElementById('credit').textContent.includes('5 FEB 2027 01:58:50')",9000,'slider lost the chosen day');say('review findings done');
// History back, to a page that the browser has to build again.
await home();await b.run('window.kept=true');await b.set('speed','86400');await b.set('scale','true');
await b.send('Network.setCacheDisabled',{cacheDisabled:true});const url=await b.run('location.href');await b.send('Page.navigate',{url:url+'coverage.html'});await b.sleep(1200);
const h=await b.send('Page.getNavigationHistory');await b.send('Page.navigateToHistoryEntry',{entryId:h.entries[h.currentIndex-1].id});await b.sleep(800);await b.until("document.getElementById('status').hidden");await b.sleep(800);
const s=await b.run("({fresh:!window.kept,speed:document.getElementById('speed').value,play:document.getElementById('play').textContent,scale:document.getElementById('scale').value,note:document.getElementById('markerNote').textContent})");say('after history back',JSON.stringify(s));
need(s.fresh&&s.speed==='86400'&&s.scale==='true','the browser did not restore the choices: nothing tested');need(s.play==='Play ×86400'&&/^True scale/.test(s.note),'button or note');
const secs=()=>b.run("Date.parse(document.getElementById('date').value)/1000+ +document.getElementById('elapsed').value"),a=await secs(),t=Date.now();await b.click('play');await b.sleep(2000);const rate=(await secs()-a)/(Date.now()-t)*1000;say('rate',Math.round(rate));need(Math.abs(rate/86400-1)<.1,'rate '+rate);
need(!(await b.run('S.gl.getError()')),'GL');const odd=b.log.filter(l=>!/favicon/.test(l));need(!odd.length,'console '+JSON.stringify(odd));writeFileSync(out+'/controls.txt',end());await b.close();process.exit(0);
