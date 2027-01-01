// node panel.mjs <temp> <out>: height and width of the time panel, candidate against baseline, at many window sizes.
import {writeFileSync} from 'node:fs';import {open} from './cdp.mjs';
const [T,out]=process.argv.slice(2);const R={};
for(const u of ['8765','8931']){const b=await open({scale:2,width:1440,height:900,dir:T});await b.send('Page.navigate',{url:`http://127.0.0.1:${u}/`});for(let i=0;i<200&&!(await b.run("document.getElementById('status')?.hidden").catch(()=>false));i++)await b.sleep(100);
 R[u]={};for(let w=320;w<=1440;w+=10)for(const h of [500,812]){await b.send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:2,mobile:false});R[u][w+'x'+h]=await b.run("(()=>{const p=document.getElementById('marsPanel');p.hidden=false;const r=p.getBoundingClientRect();return [r.width,r.height]})()")}await b.close()}
let bigger=[],smaller=[];for(const k in R['8765']){const [w,h]=R['8765'][k],[W,H]=R['8931'][k];if(w>W+.01||h>H+.01)bigger.push([k,w,h,W,H]);else if(h<H-.01)smaller.push(k)}
const s=`${Object.keys(R['8765']).length} window sizes: panel larger than baseline at ${bigger.length} ${JSON.stringify(bigger.slice(0,5))}; one line shorter at ${smaller.length}: ${smaller.join(' ')}`;console.log(s);writeFileSync(out+'/panel.txt',s+'\n');process.exit(0);
