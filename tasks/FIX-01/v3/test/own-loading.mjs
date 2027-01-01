// The old script's "typed while loading" failure: it typed on without returning to the first part of the field. node own-loading.mjs x TMP
import {drive} from './own-drive.mjs';
const c=await drive({TMP:process.argv[3],folder:'loading'}),{b,say,need,key,type,ready,until}=c;
const st=()=>b.run("({field:document.getElementById('date').value,credit:document.getElementById('credit').textContent,status:document.getElementById('status').hidden?'':document.getElementById('status').textContent})");
// A plain date field, no application: the same keys.
await b.send('Page.navigate',{url:'data:text/html,<input type=date id=d max=2027-03-29>'});await b.sleep(300);await b.run("document.getElementById('d').focus()");await type('21022027');await b.run("document.getElementById('d').value='2026-12-29'");await type('25032027');
const plain=await b.run("document.getElementById('d').value");say('plain field, typing on in the year part:',plain);need(plain==='2027-12-29','plain field');
for(const again of [false,true]){
 await b.send('Page.navigate',{url:`http://127.0.0.1:${process.env.TEST_PORT}/`});await ready();await b.sleep(500);await b.send('Network.emulateNetworkConditions',{offline:false,latency:2500,downloadThroughput:-1,uploadThroughput:-1});
 const focus=()=>b.run("document.activeElement.blur();document.getElementById('date').focus()");await focus();await type('21022027');await key('Enter');await b.sleep(200);const l=await st();need(/^Loading 21 Feb 2027/.test(l.status),'loading');
 if(again)await focus();await type('25032027');const v=await st();await until("!/^Loading/.test(document.getElementById('status').textContent)||document.getElementById('status').hidden",9000);await b.sleep(300);const w=await st();
 say(again?'back to the day part first:':'typing on as the old script:',JSON.stringify(v),'| after loading',JSON.stringify(w));need(w.field===v.field&&/20 FEB 2027 23:58:50/.test(w.credit),'loading wrote into the field, or the clock is wrong');
 if(again){need(v.field==='2027-03-25','field '+v.field);await key('Enter');await until("document.getElementById('credit').textContent.includes('24 MAR 2027 23:58:50')",9000);say('Enter',JSON.stringify(await st()))}
 await b.send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1})}
await c.end('loading');process.exit(0);
