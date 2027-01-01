// Plain HTTP under a made-up host name (no crypto.subtle): the viewer starts, seeks, and refuses damaged files.
import {writeFileSync} from 'node:fs';process.env.CHROME_ARGS='--host-resolver-rules=MAP sidereal.invalid 127.0.0.1';const {open}=await import('./cdp.mjs');
const [T,out]=process.argv.slice(2),L=[];let bad=0;const say=(...x)=>{L.push(x.join(' '));console.log(...x)},need=(ok,m)=>{if(!ok){bad++;say('FAIL',m)}};
for(const [name,fault] of [['sound',''],['manifest bit',"if(/manifest/.test(u))a[99]^=1"],['week bit',"if(/week-00/.test(u))a[600000]^=1"],['later week bit',"if(/week-08/.test(u))a[5]^=1"]]){
 const b=await open({scale:2,width:1280,height:900,dir:T});await b.send('Page.addScriptToEvaluateOnNewDocument',{source:`{const f=fetch.bind(window);window.fetch=async(u,o)=>{const r=await f(u,o);if(!/ephemeris/.test(u))return r;const a=new Uint8Array(await r.arrayBuffer());${fault};return new Response(a)}}`});
 await b.send('Page.navigate',{url:'http://sidereal.invalid:8765/'});let s;const get=()=>b.run("({st:document.getElementById('status').hidden?'':document.getElementById('status').textContent,date:document.getElementById('date').value,nav:document.querySelectorAll('nav button').length,subtle:!!crypto.subtle,secure:isSecureContext,host:location.host})").catch(()=>null);
 for(let i=0;i<150;i++){s=await get();if(s&&!/^Loading/.test(s.st))break;await b.sleep(60)}
 need(s&&!s.subtle&&!s.secure,'crypto.subtle present');if(name==='sound'||name==='later week bit'){need(!s.st&&s.nav>10,'start '+s.st);await b.run("{const e=document.getElementById('date');e.value='2027-02-25';e.dispatchEvent(new Event('change'))}");for(let i=0;i<60;i++){s=await get();if(!/^Loading/.test(s.st)&&(s.st||s.date==='2027-02-25'))break;await b.sleep(50)}
  need(name==='sound'?s.date==='2027-02-25'&&!s.st:s.date==='2026-12-29'&&/week-08\.bin is damaged/.test(s.st),name+JSON.stringify(s))}else need(/damaged/.test(s.st)&&!s.nav,name+JSON.stringify(s));
 say(name,JSON.stringify(s));await b.close()}
say(bad?'RESULT FAIL '+bad:'RESULT PASS');writeFileSync(out+'/http.txt',L.join('\n')+'\n');process.exit(0);
