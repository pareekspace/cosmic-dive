// node compare.mjs <temp> <out> <base url> <name>: same inputs on candidate and baseline; writes states and image hashes.
import {writeFileSync} from 'node:fs';import {createHash} from 'node:crypto';import {open} from './cdp.mjs';
const [T,out,url,name]=process.argv.slice(2);const b=await open({scale:2,width:1280,height:900,dir:T});await b.send('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:2,mobile:false});
// Controlled clock, so both builds see identical times.
await b.send('Page.addScriptToEvaluateOnNewDocument',{source:`window.now=0;performance.now=()=>now;window.requestAnimationFrame=c=>{window.nextFrame=c};window.spheres=[];const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(...a){const c=g.call(this,a[0],{...a[1],preserveDrawingBuffer:true});if(c&&a[0]==='webgl2'&&!c.seen){c.seen=1;window.gl=c;const f=c.drawArrays.bind(c);c.drawArrays=(...v)=>{const p=c.getParameter(c.CURRENT_PROGRAM),l=c.getUniformLocation(p,'center');if(l){const o=c.getUniformLocation(p,'oriented'),m=c.getUniformLocation(p,'orientation');spheres.push([[...c.getUniform(p,l)],o&&c.getUniform(p,o),m&&[...c.getUniform(p,m)]])}f(...v)}}return c};
window.tick=(ms=100,n=1)=>{while(n--){spheres.length=0;now+=ms;nextFrame(now)}if(gl.getError()||gl.isContextLost())throw Error('GL')};`});
await b.send('Page.navigate',{url});for(let i=0;i<400;i++){if(await b.run("!!window.nextFrame&&document.getElementById('status').hidden").catch(()=>false))break;await b.sleep(80)}
await b.sleep(1500); // Gaia sample loaded
const grab=()=>b.run(`(async()=>{const $=i=>document.getElementById(i);const px=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4);gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,px);const h=[...new Uint8Array(await crypto.subtle.digest('SHA-256',px))].slice(0,8).map(x=>x.toString(16).padStart(2,'0')).join('');
return {title:$('title').textContent,facts:$('facts').innerText,clock:$('clock').textContent,path:$('paths').firstElementChild.getAttribute('d'),rings:[...document.querySelectorAll('#paths circle')].filter(r=>r.style.display!=='none').map(r=>[r.dataset.id,r.getAttribute('cx'),r.getAttribute('cy')]),nav:[...document.querySelectorAll('nav button')].filter(x=>!x.hidden).map(x=>x.textContent),labels:[...document.querySelectorAll('#labels button')].filter(x=>!x.hidden).map(x=>[x.textContent,x.style.cssText]),ruler:$('ruler').innerText,pixels:h,focus:spheres.find(s=>Math.hypot(s[0][0],s[0][1])<1e-4*s[0][2])??null}})()`);
const R={};const go=async n=>{await b.run(`{const s=document.getElementById('search');s.value=${JSON.stringify(n)};s.dispatchEvent(new Event('input'));document.getElementById('results').firstElementChild.click();tick(5000);tick(100,60)}`)};
const info=()=>b.run(`{document.getElementById('details').click();const t=document.getElementById('content').innerText;document.getElementById('modal').close();t}`);
for(const n of ['Earth','Moon','Mars','Phobos','Deimos','Mercury','Venus','Saturn','Uranus','Neptune','Sun','Jupiter']){
 await b.run(`{const e=document.getElementById('elapsed');e.value=0;e.dispatchEvent(new Event('input'));tick()}`);await go(n);
 for(const t of [0,7234,43200,86400]){await b.run(`{const e=document.getElementById('elapsed');e.value=${t};e.dispatchEvent(new Event('input'));tick(100,3)}`);R[`${n} t=${t}`]=await grab()}
 R[n+' info']=await info();
 for(const k of [3,3,4,5]){await b.run(`for(let i=0;i<${k};i++)document.getElementById('minus').click();tick(100,80)`);R[`${n} out ${Object.keys(R).length}`]=await grab()}
}
await b.run("document.getElementById('local').click();tick(5000);tick(100,60)");R.overview=await grab();
writeFileSync(`${T}/${name}.json`,JSON.stringify(R));console.log(name,Object.keys(R).length,'states',JSON.stringify(b.log));await b.close();process.exit(0);
