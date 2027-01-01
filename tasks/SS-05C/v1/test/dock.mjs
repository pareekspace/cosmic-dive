// node dock.mjs <temp> <out>: dock and labels at three sizes, arc switch distances, missing files in the viewer.
import {writeFileSync,readFileSync} from 'node:fs';
const SYS=Object.fromEntries([599,699,799,899].map(p=>{const g=JSON.parse(readFileSync(new URL(`../../../../public/satellites-${p}.json`,import.meta.url)));return [g.parentName,g.tracks.map(t=>t.name)]}));
const ONLYW=process.env.W?.split(',').map(Number);
import {open} from './cdp.mjs';
const [T,out]=process.argv.slice(2);const L=[];const say=(...x)=>{L.push(x.join(' '));console.log(...x)};let bad=0;const need=(ok,m)=>{if(!ok){bad++;say('FAIL',m)}return ok};
const ready=async b=>{for(let i=0;i<300;i++){if(await b.run("document.getElementById('status')?.hidden").catch(()=>false))return;await b.sleep(80)}throw Error('startup')};
const box=`(e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom].map(v=>+v.toFixed(1))})`;
for(const [w,h] of [[375,812],[1024,768],[1440,900]]){if(ONLYW&&!ONLYW.includes(w))continue;
 const b=await open({scale:2,width:w,height:h,dir:T});await b.send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:2,mobile:w<500});await b.send('Page.navigate',{url:'http://127.0.0.1:8765/'});await ready(b);
 const go=async n=>{await b.run(`[...document.querySelectorAll('nav button')].find(x=>x.textContent==='${n}').click()`);await b.sleep(5400)};
 await b.run(`document.getElementById('home').click()`);await b.sleep(5400);
 const dockState=()=>b.run(`(()=>{const nav=document.querySelector('nav'),N=nav.getBoundingClientRect(),v=[...nav.querySelectorAll('button')].filter(x=>!x.hidden);return {count:v.length,scroll:[nav.scrollLeft,nav.scrollWidth,nav.clientWidth],visible:v.filter(x=>{const r=x.getBoundingClientRect();return r.left>=N.left-1&&r.right<=N.right+1}).map(x=>x.textContent),min:Math.min(...v.map(x=>x.getBoundingClientRect().width)),nav:${box}(nav),panel:${box}(document.getElementById('marsPanel'))}})()`);
 say(`\n${w}x${h} Earth`,JSON.stringify(await dockState()));
 let d;for(const [PN,moons] of Object.entries(SYS)){const LAST=moons.at(-1),NUM=290*moons.length;
 await go(PN);d=await dockState();say('  '+PN,JSON.stringify(d));need(d.count===12+moons.length,'count '+d.count);
 await writeFileSync(`${out}/dock-${w}-${PN.toLowerCase()}.jpg`,await b.shot());
 // real wheel / click: bring each moon into view the way a user would (horizontal scroll), then press it
 for(const n of (PN==='Uranus'||PN==='Neptune'?[...moons,PN,'Phobos','Sun',PN,LAST]:[moons[0],LAST])){
  const c=`[...document.querySelectorAll('nav button')].find(x=>x.textContent==='${n}')`;let r;
  for(let i=0;i<80;i++){r=await b.run(`(()=>{const r=${c}.getBoundingClientRect(),N=document.querySelector('nav').getBoundingClientRect();return [r.left,r.top,r.right,r.bottom,N.left,N.right]})()`);if(r[0]>=r[4]-1&&r[2]<=r[5]+1)break;await b.mouse('mouseWheel',(r[4]+r[5])/2,(r[1]+r[3])/2,{deltaX:r[0]<r[4]?-60:60,deltaY:0});await b.sleep(120)}
  const x=(r[0]+r[2])/2,y=(r[1]+r[3])/2,hit=await b.run(`document.elementFromPoint(${x},${y})?.closest('button')?.textContent`);need(hit===n,`${w} dock button ${n} covered by ${hit}`);
  await b.mouse('mousePressed',x,y,{button:'left',clickCount:1});await b.mouse('mouseReleased',x,y,{button:'left',clickCount:1});await b.sleep(3400);
  const t=await b.run(`[document.getElementById('title').textContent,document.querySelector('nav [aria-current=true]')?.textContent].join()`);need(t===n+','+n,`${w} dock ${n} -> ${t}`);
 }
 await b.sleep(2200);d=await dockState();need(d.visible.includes(LAST),'current moon out of sight');
 // sphere framing: centre clear, panel below disk
 const lay=await b.run(`(()=>{const o={};for(const i of ['title','facts','details','ruler','tools','marsPanel','hint'])o[i]=(getComputedStyle(document.getElementById(i)).display==='none')?null:${box}(document.getElementById(i));return JSON.stringify(o)})()`);say('  '+LAST,lay);
 await writeFileSync(`${out}/dock-${w}-${LAST.toLowerCase()}.jpg`,await b.shot());
 await go(PN);{const n=()=>b.run("(document.getElementById('paths').firstElementChild.getAttribute('d')?.match(/-?[0-9.]+/g)||[]).length");for(let i=0;i<14&&await n()!==NUM;i++){await b.run("document.getElementById('minus').click()");await b.sleep(1300)}await b.run("document.getElementById('minus').click()");await b.sleep(1800);need(await n()===NUM,w+' trails')}
 const lab=await b.run(`(()=>{const v=[...document.querySelectorAll('#labels button')].filter(x=>!x.hidden).map(x=>[x.textContent,...${box}(x)]);return JSON.stringify(v)})()`);const A=JSON.parse(lab);say('  labels zoomed out',lab,'markers',await b.run("[...document.querySelectorAll('#paths circle')].filter(r=>r.style.display!=='none').map(r=>r.dataset.id+'@'+(+r.getAttribute('cx')).toFixed(0)+','+(+r.getAttribute('cy')).toFixed(0)).join(' ')"));
 for(let i=0;i<A.length;i++)for(let j=0;j<i;j++){const [,a,b1,c,d1]=A[i],[,e,f,g,h1]=A[j];need(a>=g-12||e>=c-12||b1>=h1-12||f>=d1-12,`${w} labels overlap ${A[i][0]} ${A[j][0]}`)}
 await writeFileSync(`${out}/dock-${w}-${PN.toLowerCase()}-system.jpg`,await b.shot());
 }
 await b.run("document.getElementById('home').click()");await b.sleep(5400);d=await dockState();need(d.count===12&&(await b.run("document.getElementById('title').textContent"))==='Earth','return '+d.count);
 if(w===1440){
  // switch distances, using wheel steps and the distance the GPU receives
  await b.run(`window.Z=null;{const f=gl2=>gl2;const c=document.getElementById('space').getContext('webgl2'),g=c.drawArrays.bind(c);window.S=[];c.drawArrays=(...v)=>{const p=c.getParameter(c.CURRENT_PROGRAM),l=c.getUniformLocation(p,'center');if(l)S.push([...c.getUniform(p,l)]);g(...v)}}`);
  const radii={Mercury:2439.4,Venus:6051.8,Earth:6371.0084,Mars:3389.5,Jupiter:69911,Saturn:58232,Uranus:25362,Neptune:24622,Moon:1737.53,Mimas:Math.cbrt(207.8*196.7*190.6),Phobos:null};
  const dist=async n=>{await b.run("S.length=0;window.dispatchEvent(new Event('resize'))");await b.sleep(120);return (await b.run("S.filter(s=>Math.hypot(s[0],s[1])<1e-3*s[2]).map(s=>s[2])"))[0]*radii[n]};
  const wheel=async d=>{const s=Math.sign(d);let r=Math.abs(d);while(r>1e-6){const k=Math.min(r,130);await b.run(`document.getElementById('space').dispatchEvent(new WheelEvent('wheel',{deltaY:${s*k},cancelable:true}))`);r-=k}await b.sleep(2300)};
  const kind=()=>b.run(`(()=>{const p=document.getElementById('paths').firstElementChild.getAttribute('d')||'';return {paths:(p.match(/M/g)||[]).length,rings:[...document.querySelectorAll('#paths circle')].filter(r=>r.style.display!=='none').length}})()`);
  for(const [n,far] of [['Jupiter',5e6],['Mars',2e6],['Earth',2e6],['Mercury',2e6],['Venus',2e6],['Saturn',9e6],['Uranus',2e6],['Neptune',5e6]]){
   await go(n);const row=[];for(const f of [.99,1.01]){const now=await dist(n);await wheel(Math.log(far*f/now)/.0025);const at=await dist(n),k=await kind();row.push(at.toFixed(0)+' km '+JSON.stringify(k));const moons={Jupiter:4,Mars:2,Earth:1,Saturn:7,Uranus:5,Neptune:2}[n]??0;
     need(Math.abs(at/far/f-1)<2e-3,n+' distance '+at);need(f<1?k.paths===moons:k.paths===1&&k.rings===0,`${n} switch ${far*f} ${JSON.stringify(k)}`)}
   say('  switch',n,row.join('  |  '));if(['Saturn','Uranus','Neptune'].includes(n))await writeFileSync(`${out}/${n.toLowerCase()}-arc.jpg`,await b.shot())}
  // a moon near its arrival distance keeps the trails; nearer the surface they stop
  await go('Saturn');await go('Mimas');say('  Mimas arrival',(await dist('Mimas')).toFixed(0),'km',JSON.stringify(await kind()));
 }
 say('  console',JSON.stringify(b.log));need(b.log.every(l=>/favicon/.test(l)),'console');await b.close();
}
// the viewer must not start without valid satellites
const faults={missing404:"return new Response('',{status:404})",networkError:"throw new TypeError('offline')",htmlBody:"return new Response('<html>')",truncatedJson:"const t=await (await load(u)).text();return new Response(t.slice(0,t.length/2))",
 swapped:"const g=await (await load(u)).json(),[m,,n]=g.tracks;[m.states,n.states]=[n.states,m.states];return new Response(JSON.stringify(g))",wrongParent:"const g=await (await load(u)).json();g.parent=599;return new Response(JSON.stringify(g))",
 wrongSolution:"const g=await (await load(u)).json();g.tracks[6].centerSolution='DE441';return new Response(JSON.stringify(g))",metres:"const g=await (await load(u)).json();for(const t of g.tracks)t.states=t.states.map(r=>r.map(v=>v*1000));return new Response(JSON.stringify(g))",empty:"return new Response('null')"};
if(!ONLYW||ONLYW.includes(375))for(const F of [799,899])for(let [n,code] of Object.entries(faults)){code=code.replace('[m,,n]=g.tracks','[m,n]=g.tracks').replace('tracks[6]','tracks[1]');
 const b=await open({scale:1,width:1000,height:700,dir:T});await b.send('Page.addScriptToEvaluateOnNewDocument',{source:`const F=${F};const load=fetch.bind(window);window.fetch=async(u,...a)=>{if(!new RegExp('satellites-'+F).test(u))return load(u,...a);window.hitFault=1;${code}}`});await b.send('Page.navigate',{url:'http://127.0.0.1:8765/'});for(let i=0;i<60&&!(await b.run('!!window.hitFault&&!/Loading/.test(document.getElementById("status")?.textContent??"Loading")').catch(()=>false));i++)await b.sleep(150);
 const s=await b.run("({hit:!!window.hitFault,hidden:document.getElementById('status').hidden,text:document.getElementById('status').textContent,nav:document.querySelectorAll('nav button').length})");if(b.log.some(l=>/Syntax/.test(l)&&/^EXC/.test(l)))say('injected script error',b.log.join());need(s.hit&&!s.hidden&&!/Loading/.test(s.text)&&s.nav===0,'viewer with '+n+' '+JSON.stringify(s));say('viewer',F,n+':',s.text.slice(0,90),'| dock buttons',s.nav);await b.close();
}
say(bad?'RESULT FAIL '+bad:'RESULT PASS');writeFileSync(out+'/dock'+(process.env.W?'-'+process.env.W.replace(',','-'):'')+'.txt',L.join('\n')+'\n');process.exit(0);
