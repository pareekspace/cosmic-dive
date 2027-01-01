// node startup.mjs <temp> <out file> <port> <count> <label>: fresh profile each time; does the explorer start, what does the user see if not, and did it lose a connection?
import {appendFileSync} from 'node:fs';import {open} from './cdp.mjs';const [T,out,port,N,label]=process.argv.slice(2);let ok=0,lost=0,lostFiles=0,most=0;const fails=[],names={};
const look="(()=>{const e=document.getElementById('status');return {hidden:e.hidden,text:e.textContent,nav:document.querySelectorAll('nav button').length,title:document.getElementById('title').textContent,ruler:document.querySelector('#ruler span').textContent}})()";
for(let i=0;i<+N;i++){const b=await open({scale:2,width:1280,height:900,dir:T});const t=Date.now();await b.send('Page.navigate',{url:`http://127.0.0.1:${port}/`});let s=null;
 // Up to 12 s: a message is final only when it no longer says Loading.
 while(Date.now()-t<12000){s=await b.run(look).catch(()=>null);if(s&&(s.hidden||!/^Loading/.test(s.text)))break;await b.sleep(40)}
 await b.sleep(250);s=await b.run(look).catch(()=>null);
 if(s&&s.nav>=12&&s.hidden&&/km/.test(s.ruler)){ok++;most=Math.max(most,Date.now()-t)}else fails.push(JSON.stringify(s)+' '+b.log.filter(l=>!/favicon/.test(l)).join(' ; ').slice(0,200));
 const x=b.log.filter(l=>/net::ERR_/.test(l)&&!/favicon/.test(l));if(x.length){lost++;lostFiles+=x.length;for(const l of x){const k=(l.match(/127\.0\.0\.1:\d+\/([^? ]*)/)?.[1]??'?').replace(/\d+(\.\w+)$/,'#$1');names[k]=(names[k]??0)+1}}
 await b.close()}
const line=`${label} port ${port}: ${ok} of ${N} started, ${fails.length} failed; ${lost} loads lost a connection, ${lostFiles} files ${JSON.stringify(names)}; slowest start ${most} ms ${JSON.stringify(fails.slice(0,3))}`;console.log(line);appendFileSync(out,line+'\n');process.exit(0);
