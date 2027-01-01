// Independent check of FIX-01 v3: only real key and mouse events set dates, speeds, scale and playback.
// node typed.mjs TMP   (TEST_PORT: a server of public/). The clock is watched on every animation frame.
import {open} from './cdp.mjs';import {writeFileSync} from 'node:fs';
const T=process.argv[2],V=import.meta.dirname,L=[];let n=0,bad=0;
const say=(...x)=>{L.push(x.join(' '));console.log(...x)},need=(ok,m)=>{n++;if(!ok){bad++;say('FAIL',m)}return ok};
process.env.CHROME_ARGS='--disable-features=BackForwardCache';
const b=await open({width:1366,height:860,scale:2,dir:T});await b.send('Emulation.setDeviceMetricsOverride',{width:1366,height:860,deviceScaleFactor:2,mobile:false});
const VK={Enter:13,Tab:9,Escape:27,Home:36,End:35,ArrowLeft:37,ArrowUp:38,ArrowRight:39,ArrowDown:40,Backspace:8,' ':32};
const key=async(k,wait=35,modifiers=0)=>{const code=/^\d$/.test(k)?'Digit'+k:k===' '?'Space':k,t=k==='Enter'?'\r':k.length===1?k:undefined,e={key:k,code,windowsVirtualKeyCode:VK[k]??k.charCodeAt(0),modifiers,...t?{text:t}:{}};
 await b.send('Input.dispatchKeyEvent',{type:'keyDown',...e});await b.send('Input.dispatchKeyEvent',{type:'keyUp',...e});await b.sleep(wait)};
const J=JSON.stringify,at=async(sel,fx=.5)=>{const p=await b.run(`{const e=document.querySelector(${J(sel)}),r=e.getBoundingClientRect(),x=r.x+r.width*${fx},y=r.y+r.height/2,h=document.elementFromPoint(x,y);({x,y,ok:!!h&&(h===e||e.contains(h))&&!e.disabled})}`);need(p.ok,'not clickable: '+sel);return p};
const click=async(sel,fx)=>{const p=await at(sel,fx);await b.mouse('mouseMoved',p.x,p.y);await b.mouse('mousePressed',p.x,p.y,{button:'left',clickCount:1});await b.sleep(50);await b.mouse('mouseReleased',p.x,p.y,{button:'left',clickCount:1});await b.sleep(80)};
const until=async(js,ms=15000)=>{const t=Date.now();while(Date.now()-t<ms){if(await b.run(js).catch(()=>false))return true;await b.sleep(40)}return need(false,'timed out: '+js)};
const ready=async()=>{await until("document.getElementById('status').hidden&&!document.getElementById('marsPanel').hidden&&!!document.getElementById('clock').textContent",40000);await b.sleep(900)};
const see=()=>b.run("({field:document.getElementById('date').value,tdb:document.getElementById('clock').textContent,utc:document.getElementById('credit').textContent.split('/').pop().trim(),slider:+document.getElementById('elapsed').value,play:document.getElementById('play').textContent,speed:document.getElementById('speed').value,status:document.getElementById('status').hidden?'':document.getElementById('status').textContent})");
// Expected UTC line, from the definition TDB = UTC + 69.184 s and whole seconds rounded down; nothing of the application is used.
const M=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
const utcOf=(iso,s=0)=>{const d=new Date(Math.floor((Date.parse(iso+'T00:00:00Z')+s*1000-69184)/1000)*1000);return `${d.getUTCDate()} ${M[d.getUTCMonth()]} ${d.getUTCFullYear()} ${d.toISOString().slice(11,19)} UTC`};
const utcSecs=s=>Date.parse(s.utc.replace(' UTC','Z'))/1000;
const watch=()=>b.run("{window.seen=new Set();window.watching=true;const f=()=>{if(!watching)return;seen.add(document.getElementById('credit').textContent+document.getElementById('clock').textContent+document.getElementById('elapsed').value);requestAnimationFrame(f)};f()}"),seen=()=>b.run('window.watching=false;seen.size');
// Field order of this browser, from a page without the application.
await b.send('Page.navigate',{url:'data:text/html,<input type=date id=d>'});await b.sleep(300);await b.run("document.getElementById('d').focus()");for(const d of '05062027')await key(d);
const probe=await b.run("document.getElementById('d').value"),order={'2027-06-05':'dmy','2027-05-06':'mdy'}[probe];need(order,'field order '+probe);say('field order',order);
const digits=iso=>{const [y,m,d]=iso.split('-');return order==='dmy'?d+m+y:m+d+y};
const enter=async()=>{await click('#date',.12)}; // A real click on the first part of the field.
const leave=async how=>{if(how==='Enter')await key('Enter');else if(how==='Tab'){await key('Tab');if(await b.run("document.activeElement.id==='date'"))await key('Tab')}else if(how==='ShiftTab'){for(let i=0;i<4&&await b.run("document.activeElement.id==='date'");i++)await key('Tab',35,8)}else await click('.brand')};
const go=async(iso,wait=35)=>{await enter();for(const x of digits(iso))await key(x,wait)};
const settled=async(iso,s,m)=>{const want=utcOf(iso,s);const t=Date.now();let v;do{v=await see();if(v.utc===want&&!v.status)break;await b.sleep(40)}while(Date.now()-t<9000);return need(v.utc===want&&v.field===iso&&!v.status,`${m}: wanted ${want}, got ${J(v)}`)};
const chooseSpeed=async v=>{await b.run("document.getElementById('speed').focus()");await key('Home');for(let i=0;i<5&&(await see()).speed!==v;i++)await key('ArrowDown');need((await see()).speed===v,'speed '+v)};
await b.send('Page.navigate',{url:'http://127.0.0.1:8765/'});await ready();
// 1. Start and target dates: first and last day, month and year ends, week files, shared digits.
const starts=['2026-12-29','2027-01-11','2027-02-28','2027-03-29'],targets=['2026-12-31','2027-01-01','2027-01-31','2027-02-28','2027-03-01','2027-03-22','2027-03-29','2026-12-29'];let pairs=0;
const ways=['Enter','Tab','click','ShiftTab'];
for(const [i,a] of starts.entries())for(const [j,z] of targets.entries()){if(a===z)continue;const how=ways[(i+j)%4],wait=j%3===2?220:35;
 await go(a);await leave('Enter');if(!await settled(a,0,'start '+a))continue;await b.run('document.activeElement.blur()');
 await enter();const before=await see();await watch();for(const x of digits(z))await key(x,wait);await b.sleep(250);const k=await seen(),v=await see();
 need(k===1&&v.utc===before.utc,`${a} to ${z}: clock moved while typing, ${k} states`);need(v.field===z,`${a} to ${z}: field ${v.field}`);await leave(how);await settled(z,0,`${a} to ${z}, ${how}`);pairs++}
say('1. start and target pairs',pairs,'| checks',n,'bad',bad);
// 2. A time of day, set with a click on the slider, is kept by a typed date.
await click('#elapsed',.6);const noon=(await see()).slider;need(noon>40000&&noon<60000,'slider '+noon);for(const [z,how] of [['2027-02-09','Enter'],['2027-01-05','click']]){await go(z);await leave(how);await settled(z,noon,'time of day kept '+how)}say('2. time of day kept at',noon,'s');
// 3. Refused dates: just outside, far outside, impossible. The clock must stay, every frame.
for(const [z,text] of [['2027-03-30','No data for 30 Mar 2027'],['2026-12-28','No data for 28 Dec 2026'],['2028-05-01','No data for 1 May 2028'],['2027-02-30','No data for this date']])for(const how of ['Enter','Tab','click']){
 const o=await see();await watch();await go(z);const typed=(await see()).field;await leave(how);await b.sleep(250);const r=await see();need(r.status.startsWith(text),`${z} ${how}: reason "${r.status}"`);need(r.field===(how==='Enter'?typed:o.field),`${z} ${how}: field ${r.field}`);
 if(how==='Enter')await leave('click');await b.sleep(300);need(await seen()===1&&(await see()).utc===o.utc&&(await see()).field===o.field,`${z} ${how}: a refused date moved the clock`)}
say('3. refused dates | checks',n,'bad',bad);await until("document.getElementById('status').hidden",9500);
// 4. Typing during playback, then a real click on Pause. Also a refused date, half a date, the keyboard, and Play while paused.
const still=async m=>{const a=await see();await b.sleep(1500);const z=await see();return need(/^(Play|Replay) /.test(z.play)&&a.utc===z.utc,`${m}: ${a.utc} then ${z.utc}, button ${z.play}`)};
const startAt=async iso=>{await go(iso);await leave('click');await b.sleep(900);await click('#play');need((await see()).play==='Pause','playing')};
for(const speed of ['600','3600','86400'])for(const [z,kind] of [['2027-03-22','valid'],['2027-03-30','refused']]){await chooseSpeed(speed);await startAt('2027-01-11');
 await enter();for(const x of digits(z))await key(x,60);const v=await see();need(v.play==='Pause'&&v.field===z,`x${speed} typing in playback: ${J(v)}`);
 await click('#play');await b.sleep(900);await still(`x${speed}, ${kind} date, then Pause`);const w=await see(),day=Math.floor((utcSecs(w)+69.184-Date.parse('2026-12-29')/1000)/86400+1e-4);if(kind==='valid')need(w.field===z&&day===83,`x${speed}: paused on ${w.field}, day ${day}`);else need(day<80,'refused date applied')}
await chooseSpeed('600');await startAt('2027-01-11');await enter();await key(digits('2027-03-22')[0]);await click('#play');await still('half a date, then Pause');
await startAt('2027-01-11');await go('2027-02-09');await leave('Tab');await b.sleep(700);const kb=await see();say('   Tab during playback leaves button',kb.play);await b.run("document.getElementById('play').focus()");if(kb.play==='Pause')await key(' ');await b.sleep(200);await still('keyboard Pause');
await go('2027-03-01');await click('#play');await b.sleep(900);{const a=await see();await b.sleep(900);const z=await see();need(z.play==='Pause'&&utcSecs(z)>utcSecs(a)&&/1 MAR 2027|28 FEB 2027/.test(z.utc),'typed while paused, then Play: '+J(z));await click('#play');await still('Pause after Play')}
say('4. playback | checks',n,'bad',bad);
// 5. History back and reload, page built again: controls, button, note and the measured rate must agree.
const state=()=>b.run("({fresh:!window.kept,speed:document.getElementById('speed').value,play:document.getElementById('play').textContent,scale:document.getElementById('scale').value,note:document.getElementById('markerNote').textContent})");
for(const [speed,scale,how] of [['1','true','back'],['3600','enhanced','back'],['86400','true','back'],['60','true','reload']]){
 await b.send('Page.navigate',{url:'http://127.0.0.1:8765/'});await ready();await chooseSpeed(speed);await click('#layers');await b.run("document.getElementById('scale').focus()");await key(scale==='true'?'End':'Home');await click('#layers');await b.run('window.kept=1');
 if(how==='back'){await b.send('Page.navigate',{url:'http://127.0.0.1:8765/coverage.html'});await b.sleep(900);need(await b.run('location.pathname')==='/coverage.html','left');const h=await b.send('Page.getNavigationHistory');await b.send('Page.navigateToHistoryEntry',{entryId:h.entries[h.currentIndex-1].id})}else await b.run('setTimeout(()=>location.reload(),0)');
 await b.sleep(600);await ready();const s=await state();need(s.fresh,'page was kept: nothing tested');say('  ',how,'chosen',speed,scale,'-> shown',J(s));if(how==='back')need(s.speed===speed&&s.scale===scale,'choices not restored: nothing tested');
 need(s.play.replace(/,/g,'')==='Play ×'+s.speed,'button '+s.play);need((s.scale==='true')===/^True scale/.test(s.note),'note '+s.note);
 await click('#play');await b.sleep(300);const r=await b.run("new Promise(done=>{const u=()=>Date.parse(document.getElementById('credit').textContent.split('/').pop().trim().replace(' UTC','Z'))/1000,a=u(),t=performance.now();setTimeout(()=>done((u()-a)/(performance.now()-t)*1000),5000)})");need(Math.abs(r/+s.speed-1)<(s.speed==='1'?.25:.05),`rate ${r} at x${s.speed}`);say('   measured rate',r.toFixed(2));await click('#play');await still('Pause after '+how)}
// 6. The name.
await b.send('Page.navigate',{url:'http://127.0.0.1:8765/'});await ready();const names=()=>b.run("({title:document.title,all:/sidereal/i.test(document.documentElement.outerHTML)})");
let t=await names();need(t.title.startsWith('Cosmic Dive')&&!t.all,'title '+J(t));need((await b.run("document.querySelector('.brand').innerText")).trim().toUpperCase()==='COSMIC DIVE','header');writeFileSync(V+'/own/name-explorer.jpg',await b.shot());
await click('#sources');need(await b.run("document.querySelector('#modal[open] h2').innerText")==='About Cosmic Dive'&&!(await names()).all,'About');writeFileSync(V+'/own/name-about.jpg',await b.shot());say('title',t.title,'| About:',await b.run("document.querySelector('#modal h2').innerText"));
await b.send('Page.navigate',{url:'http://127.0.0.1:8765/coverage.html'});await b.sleep(1500);t=await names();need(/Cosmic Dive/.test(await b.run("document.querySelector('a').innerText"))&&!t.all,'coverage.html');say('coverage.html link:',await b.run("document.querySelector('a').innerText"),'| title:',t.title);writeFileSync(V+'/own/name-coverage.jpg',await b.shot());
const odd=b.log.filter(l=>!/favicon/.test(l));need(!odd.length,'console '+J(odd));say('checks',n,bad?'RESULT FAIL '+bad:'RESULT PASS');writeFileSync(V+'/own/typed.txt',L.join('\n')+'\n');await b.close();process.exit(0);
