// node note.mjs <temp> <out>: tester addition. The marker note in both scale modes at every size, and text contrast over a white scene.
import {writeFileSync} from 'node:fs';import {open} from './cdp.mjs';
const [T,out]=process.argv.slice(2),b=await open({scale:2,width:1440,height:900,dir:T}),L=[];let n=0,bad=0;
const say=(...x)=>{console.log(...x);L.push(x.join(' '));writeFileSync(out+'/note.txt',L.join('\n')+'\n')},check=(v,m)=>{n++;if(!v){bad++;say('FAIL',m)}};
await b.send('Page.navigate',{url:'http://127.0.0.1:8765/'});for(let i=0;i<200&&!await b.run("document.getElementById('status')?.hidden").catch(()=>false);i++)await b.sleep(60);
const probe=`(()=>{const $=i=>document.getElementById(i),B=e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]},hit=(a,b)=>Math.min(a[2],b[2])>Math.max(a[0],b[0])+.5&&Math.min(a[3],b[3])>Math.max(a[1],b[1])+.5;
 const e=$('markerNote'),g=document.createRange();g.selectNodeContents(e);const t=B(g),p=B($('marsPanel')),shown=e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true});
 const txt=x=>{const r=document.createRange();r.selectNodeContents(x);return B(r)};
 return {text:e.textContent,shown,size:getComputedStyle(e).fontSize,box:t,inside:t[0]>=p[0]&&t[1]>=p[1]&&t[2]<=p[2]&&t[3]<=p[3],over:['play','speed','date','previousDay','nextDay','now','elapsed','clock'].filter(i=>hit(t,i==='play'||i==='now'||i==='clock'?txt($(i)):B($(i)))),rings:[...document.querySelectorAll('#paths circle')].filter(c=>c.getBoundingClientRect().width).length}})()`;
for(const [w,h] of [[320,568],[360,640],[375,812],[567,698],[667,375],[800,360],[1024,768],[1440,900]])for(const s of ['enhanced','true']){
 await b.send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:2,mobile:w<760});await b.run(`{const e=document.getElementById('scale');e.value='${s}';e.dispatchEvent(new Event('change'))}`);await b.sleep(500);
 const r=await b.run(probe);say(w+'x'+h,s,JSON.stringify(r));check(r.shown&&r.inside&&r.text===(s==='true'?'True scale, no marker rings':'Marker rings, not to scale'),'note');check(s!=='true'||!r.rings,'rings');if(r.over.length)say('  touches boxes of',r.over.join());
 if(s==='true')writeFileSync(`${out}/visual/note-true-${w}x${h}.jpg`,await b.shot());
}
// Contrast: text colour against its own backing colour composited over pure white, the worst scene behind it.
await b.run("{const e=document.getElementById('scale');e.value='enhanced';e.dispatchEvent(new Event('change'));const s=document.getElementById('search');s.value='Enceladus';s.dispatchEvent(new Event('input'));document.getElementById('results').firstElementChild.click()}");await b.sleep(5500);
const c=await b.run(`(()=>{const P=s=>{const c=document.createElement('canvas').getContext('2d',{willReadFrequently:true});c.fillStyle='#fff';c.fillRect(0,0,1,1);for(const x of s){c.fillStyle=x;c.fillRect(0,0,1,1)}return [...c.getImageData(0,0,1,1).data].slice(0,3)};
 const lum=v=>v.map(x=>(x/=255)<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0);
 return [...document.querySelectorAll('#facts *,#markerNote')].filter(e=>e.children.length===0&&e.textContent.trim()).map(e=>{const bg=[];for(let x=e;x;x=x.parentElement){const k=getComputedStyle(x).backgroundColor;if(k!=='rgba(0, 0, 0, 0)'&&x!==document.body&&x!==document.documentElement)bg.unshift(k)}const a=lum(P(bg)),f=lum(P([...bg,getComputedStyle(e).color]));return [e.textContent,bg.join(),+((Math.max(a,f)+.05)/(Math.min(a,f)+.05)).toFixed(2)]})})()`);
for(const x of c){say('contrast over white',JSON.stringify(x));check(x[2]>=4.5,'contrast '+x[0])}
const log=b.log.filter(l=>!/favicon/.test(l));say('console',JSON.stringify(log));check(!log.length,'console');say('checks',n,bad?'RESULT FAIL '+bad:'RESULT PASS');await b.close();process.exit(0);
