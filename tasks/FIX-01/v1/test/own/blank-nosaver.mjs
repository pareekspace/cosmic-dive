// Frame rate of an empty page, with no app code: node own/blank-rate.mjs TMP
import {open} from './cdp-nosaver.mjs';const b=await open({dir:process.argv[2],width:1280,height:800});
await b.send('Page.navigate',{url:'data:text/html,<p>x'});await b.sleep(500);
console.log(JSON.stringify(await b.run("new Promise(r=>{const a=[];let l=0;(function f(t){if(l)a.push(t-l);l=t;a.length<200?requestAnimationFrame(f):(a.sort((x,y)=>x-y),r({n:a.length,p50:a[100],p95:a[190],max:a[199]}))})(0)})")));await b.close();process.exit(0);
