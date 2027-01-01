// node faults.mjs <temp> <out file> <scale> name:page...   Runs check pages on fault-injected copies served on 8932.
import {appendFileSync} from 'node:fs';import {open} from './cdp.mjs';
const [T,out,scale,...jobs]=process.argv.slice(2);
for(const j of jobs){const [m,page]=j.split(':'),b=await open({scale:+scale,dir:T});if(page==='weeks'&&process.env.SCISSOR==='1')await b.send('Page.addScriptToEvaluateOnNewDocument',{source:`{const gl=WebGL2RenderingContext.prototype,f=gl.drawArrays;gl.drawArrays=function(...args){this.enable(this.SCISSOR_TEST);this.scissor(0,0,1,1);return f.apply(this,args)}}`});await b.send('Page.navigate',{url:`http://127.0.0.1:8932/${m}/verify-${page}.html`});let t='',n=0,last='',same=0;
 while(n++<600){await b.sleep(500);t=await b.run("document.querySelector('pre')?.innerText??''").catch(()=>'');same=t===last?same+1:0;last=t;if(t&&/^PASS/.test(t)&&same>3||/FAIL/.test(t))break}
 const f=t.split('\n').find(l=>/FAIL/.test(l));const line=`${m} | ${page} ${scale}x | ${f??(/^PASS/.test(t)?'PASS':'TIMEOUT '+t.slice(0,80))}`;console.log(line);appendFileSync(out,line+'\n');await b.close()}
process.exit(0);
