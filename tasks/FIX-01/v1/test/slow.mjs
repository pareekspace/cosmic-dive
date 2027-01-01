// node slow.mjs <temp> <out file> <port> <Mbit/s> <starts>: fresh profile, 20 ms latency, no cache. Does the explorer start, and when?
import {appendFileSync} from 'node:fs';import {open} from './cdp.mjs';
const [T,out,port,mbit,count]=process.argv.slice(2);let bad=0;
for(let i=0;i<+count;i++){
 const b=await open({scale:2,width:1280,height:800,dir:T});
 await b.send('Network.emulateNetworkConditions',{offline:false,latency:20,downloadThroughput:mbit*125000,uploadThroughput:mbit*125000});
 const t=Date.now();await b.send('Page.navigate',{url:`http://127.0.0.1:${port}/`});let s;
 while(Date.now()-t<120000){
  s=await b.run("(()=>{const e=document.getElementById('status');return {done:e.hidden&&/km/.test(document.querySelector('#ruler span').textContent),text:e.hidden?'':e.textContent}})()").catch(()=>null);
  if(s&&(s.done||s.text&&!/^Loading/.test(s.text)))break;await b.sleep(50)}
 const ms=Date.now()-t;
 // The star catalog arrives after the start: it must not end in a message either.
 let gaia='';if(s?.done){const g=Date.now();while(Date.now()-g<90000){const n=await b.run("performance.getEntriesByType('resource').filter(e=>/dr4\\/points/.test(e.name)&&e.responseEnd>0).length");gaia=await b.run("document.getElementById('status').hidden?'':document.getElementById('status').textContent");if(gaia||n>=20)break;await b.sleep(200)}await b.sleep(400);gaia=await b.run("document.getElementById('status').hidden?'catalog without message':document.getElementById('status').textContent")}
 const ok=s?.done&&gaia==='catalog without message';if(!ok)bad++;
 const line=`${ok?'PASS':'FAIL'} ${mbit} Mbit/s: ${s?.done?'started after':'stopped after'} ${(ms/1000).toFixed(1)} s ${s?.text??''} ${gaia}`;console.log(line);appendFileSync(out,line+'\n');await b.close();
}
process.exit(bad?1:0);
