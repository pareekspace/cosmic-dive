// node occlusion.mjs (camera in the orbit plane; reuses moons.mjs parts)

import {writeFileSync,readFileSync} from 'node:fs';import {open} from './cdp.mjs';
import {P,PN,SOL,names,NUM,JR,PIT,grid,states as J,DATE,DAYN} from './sys.mjs';

const [T,out,W='1440',H='900']=process.argv.slice(2);const b=await open({scale:2,width:+W,height:+H,dir:T});await b.send('Emulation.setDeviceMetricsOverride',{width:+W,height:+H,deviceScaleFactor:2,mobile:false});
const L=[];const say=(...x)=>{L.push(x.join(' '));console.log(...x)};let bad=0;const need=(ok,m)=>{if(!ok){bad++;say('FAIL',m)}return ok};
await b.send('Page.addScriptToEvaluateOnNewDocument',{source:`window.glErrors=[];const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(...a){const c=g.apply(this,a);if(c&&a[0]==='webgl2'&&!c.seen){c.seen=1;window.gl=c;for(const k of ['drawArrays','texImage2D','bufferData','useProgram']){const f=c[k].bind(c);c[k]=(...v)=>{f(...v);const e=c.getError();if(e)glErrors.push(k+' '+e)}}}return c}`});
await b.send('Page.navigate',{url:'http://127.0.0.1:8765/'});
const until=async(js,ms=25000)=>{const t=Date.now();while(Date.now()-t<ms){if(await b.run(js).catch(()=>false))return true;await b.sleep(60)}throw Error('timeout '+js)};
await until("document.getElementById('status')?.hidden");
const st=()=>b.run(`(()=>{const $=i=>document.getElementById(i);return {title:$('title').textContent,type:$('type').textContent,facts:$('facts').innerText,clock:$('clock').textContent,elapsed:+$('elapsed').value,play:$('play').textContent,path:($('paths').firstElementChild.getAttribute('d')||'').length,moves:(($('paths').firstElementChild.getAttribute('d')||'').match(/M/g)||[]).length,nums:(($('paths').firstElementChild.getAttribute('d')||'').match(/-?[0-9.]+/g)||[]).map(Number),rings:[...document.querySelectorAll('#paths circle')].filter(r=>r.style.display!=='none').map(r=>[+r.dataset.id,+r.getAttribute('cx'),+r.getAttribute('cy')]),nav:[...document.querySelectorAll('nav button')].filter(x=>!x.hidden).map(x=>x.textContent),cur:document.querySelector('nav [aria-current=true]')?.textContent,labels:[...document.querySelectorAll('#labels button')].filter(x=>!x.hidden).map(x=>x.textContent),gl:glErrors.length,modal:$('modal').open,ruler:document.querySelector('#ruler span').textContent}})()`);
const settle=async()=>{let p='';for(let i=0,s=0;i<100&&s<4;i++){await b.sleep(120);const c=JSON.stringify(await st());s=c===p?s+1:0;p=c}};
const find=async(q,name)=>{await b.run("document.getElementById('search').focus()");await b.run("document.getElementById('search').value=''");await b.send('Input.insertText',{text:q});const r=await b.run("[...document.getElementById('results').children].map(x=>x.textContent)");await b.send('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});await b.send('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});await b.sleep(5000);await settle();const s=await st();need(s.title===name,`search ${q}: got ${s.title}, list ${r}`);return s};
const scrub=async t=>{await b.run(`{const e=document.getElementById('elapsed');e.value=${t};e.dispatchEvent(new Event('input'))}`);await b.sleep(90);const s=await st();need(s.elapsed===t,'scrub '+t+' '+s.elapsed);return s};
const click=async(x,y)=>{await b.mouse('mousePressed',x,y,{button:'left',clickCount:1});await b.mouse('mouseReleased',x,y,{button:'left',clickCount:1})};
const key=async(k,n)=>{for(let i=0;i<n;i++)await b.send('Input.dispatchKeyEvent',{type:'keyDown',key:k,code:k,windowsVirtualKeyCode:{ArrowRight:39,ArrowUp:38,ArrowDown:40}[k]});await b.sleep(1500);await settle()};
const press=s=>b.run(`document.querySelector('${s}').click()`);
const zoomOut=async n=>{for(let i=0;i<n;i++)await press('#minus');await b.sleep(1100);await settle()};
const info=async()=>{await press('#details');await b.sleep(150);const t=await b.run("document.getElementById('content').innerText");const u=await b.run("document.querySelector('#content a')?.href");await b.run("document.getElementById('modal').close()");return [t,u]};
// Zoom out until all four trails are complete, so that path numbers index by moon (2 x 145 each).
const wide=async()=>{for(let i=0;i<14;i++){if((await st()).nums.length===NUM)break;await zoomOut(1)}await zoomOut(1);need((await st()).nums.length===NUM,'wide view')};
const shot=async n=>writeFileSync(`${out}/${n}.jpg`,await b.shot());
const cx=+W*.604,cy=+H*.457;let gl0=0;
// occlusion: own camera. Yaw/pitch as documented for arrival at t=0; distance fitted to the drawn trails, then checked against them.
await b.run(`{const e=document.getElementById('date');e.value='${DATE}';e.dispatchEvent(new Event('change'))}`);await b.sleep(900);say('date',await b.run("document.getElementById('date').value+' '+document.getElementById('credit').textContent"));await scrub(0);await find('Earth','Earth');await find(PN,PN);await wide();
// Turn by the 0.15 rad yaw and 0.12 rad pitch key steps that put most moon epochs behind the planet, keeping several moons.
const view=(y,p)=>[-Math.cos(y)*Math.cos(p),-Math.sin(y)*Math.cos(p),-Math.sin(p)];
const [steps,down]=(()=>{let best=[0,0,-1];for(let n=0;n<42;n++)for(let q=-10;q<=12;q++){const p=PIT-.12*q;if(Math.abs(p)>1.5)continue;const f=view(Math.atan2(-J[0][1],-J[0][0])+.72+.15*n,p);let c=0;for(const tr of grid.tracks){const h=tr.states.filter(r=>{const d=r[0]*f[0]+r[1]*f[1]+r[2]*f[2];return d>0&&Math.hypot(...f.map((v,k)=>r[k]-d*v))<JR*.85}).length;c+=h+(h?12:0)}if(c>best[2])best=[n,q,c]}return best})();
await key(down>0?'ArrowDown':'ArrowUp',Math.abs(down));await key('ArrowRight',steps);{for(let i=0;i<12&&(await st()).nums.length!==NUM;i++)await zoomOut(1);await zoomOut(1);if((await st()).nums.length!==NUM)say('trails cut',(await st()).nums.length)}say('camera turned',steps,'steps right,',down,'down');
let s=await scrub(0);const j0=J[0].slice(0,3),yaw=Math.atan2(-j0[1],-j0[0])+.72+.15*steps,pit=PIT-.12*down,ca=Math.cos(yaw),sa=Math.sin(yaw),cp=Math.cos(pit),sp=Math.sin(pit);
const R=[-sa,ca,0],U=[-ca*sp,-sa*sp,cp],Fw=[-ca*cp,-sa*cp,-sp],dot=(a,c)=>a[0]*c[0]+a[1]*c[1]+a[2]*c[2],focal=+H*1.13;
const proj=(o,D)=>{const z=dot(o,Fw)+D;return [cx+focal*dot(o,R)/z,cy-focal*dot(o,U)/z,z]};
const err=D=>{let e=0;grid.tracks.forEach((tr,i)=>{for(let k=0;k<145;k+=9){const [x,y]=proj(tr.states[k],D);e=Math.max(e,Math.hypot(x-s.nums[290*i+2*k],y-s.nums[290*i+2*k+1]))}});return e};
let lo=1e5,hi=12e6;for(let i=0;i<200;i++){const a=lo+(hi-lo)*.382,c=lo+(hi-lo)*.618;err(a)<err(c)?hi=c:lo=a}const D=(lo+hi)/2;say('camera distance',D.toFixed(0),'km; trail residual px',err(D).toFixed(3));need(err(D)<.2,'camera reconstruction '+err(D));
const disk=focal*JR/Math.sqrt(D*D-JR*JR);let hid=0,front=0,edge=0,picks=0;const wrong=[],per={};await b.run("document.getElementById('names').click()");
for(let t=0;t<=85800;t+=600){s=await scrub(t);for(const tr of grid.tracks){const [x,y,z]=proj(tr.states[t/600],D);if(z<=0){edge++;continue}const on=Math.hypot(x-cx,y-cy);if(Math.abs(on-disk)<1){edge++;continue}
  const covered=grid.tracks.some(o=>{if(o===tr)return false;const [u,v,w]=proj(o.states[t/600],D);return w<z&&Math.hypot(u-x,v-y)<focal*(P===899?1400:2700)/w});if(covered){edge++;continue}
  const behind=on<disk&&z>D,ring=s.rings.find(r=>r[0]===tr.id);
  if(behind){hid++;per[tr.name]=(per[tr.name]??0)+1;if(ring)wrong.push([tr.name,t,'shown behind']);if(hid%6===1&&!s.rings.some(r=>Math.hypot(r[1]-x,r[2]-y)<12)){await click(x,y);await b.sleep(150);const m=await b.run("document.getElementById('modal').open&&document.querySelector('#content h2').textContent");await b.run("document.getElementById('modal').close()");picks++;if(m!==PN)wrong.push([tr.name,t,'picked through Saturn',m])}}
  else{if(on<disk)front++;if(!ring||Math.hypot(ring[1]-x,ring[2]-y)>.3)wrong.push([tr.name,t,ring?'off':'missing'])}}
 if(hid&&!globalThis.S1){globalThis.S1=1;await shot('moon-behind-'+PN.toLowerCase()+'-day'+DAYN)}}
say(`occlusion: ${hid} moon epochs behind ${PN} ${JSON.stringify(per)}, ${front} in front of the disk, ${edge} at an edge or behind another moon skipped, ${picks} picks through the disk gave ${PN} unless listed; disagreements`,JSON.stringify(wrong));need(hid>10&&picks>1&&!wrong.length,'occlusion');
const g=await b.run('JSON.stringify(glErrors)');need(g==='[]','GL '+g);say(bad?'RESULT FAIL '+bad:'RESULT PASS');writeFileSync(out+'/occlusion-'+P+'-day'+DAYN+'.txt',L.join('\n')+'\n');await b.close();process.exit(0);
