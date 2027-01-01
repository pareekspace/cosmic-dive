// node moons.mjs <temp> <out>: real explorer, real clock, real mouse input, own projection from satellites file.
import {writeFileSync,readFileSync} from 'node:fs';import {open} from './cdp.mjs';
const [T,out,W='1440',H='900']=process.argv.slice(2);const b=await open({scale:2,width:+W,height:+H,dir:T});await b.send('Emulation.setDeviceMetricsOverride',{width:+W,height:+H,deviceScaleFactor:2,mobile:false});
const L=[];const say=(...x)=>{L.push(x.join(' '));console.log(...x)};let bad=0;const need=(ok,m)=>{if(!ok){bad++;say('FAIL',m)}return ok};
await b.send('Page.addScriptToEvaluateOnNewDocument',{source:`window.glErrors=[];const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(...a){const c=g.apply(this,a);if(c&&a[0]==='webgl2'&&!c.seen){c.seen=1;window.gl=c;for(const k of ['drawArrays','texImage2D','bufferData','useProgram']){const f=c[k].bind(c);c[k]=(...v)=>{f(...v);const e=c.getError();if(e)glErrors.push(k+' '+e)}}}return c}`});
await b.send('Page.navigate',{url:'http://127.0.0.1:8765/'});
const until=async(js,ms=25000)=>{const t=Date.now();while(Date.now()-t<ms){if(await b.run(js).catch(()=>false))return true;await b.sleep(60)}throw Error('timeout '+js)};
await until("document.getElementById('status')?.hidden");
const grid=JSON.parse(readFileSync(new URL('../../../../public/satellites-699.json',import.meta.url)));
const st=()=>b.run(`(()=>{const $=i=>document.getElementById(i);return {title:$('title').textContent,type:$('type').textContent,facts:$('facts').innerText,clock:$('clock').textContent,elapsed:+$('elapsed').value,play:$('play').textContent,path:($('paths').firstElementChild.getAttribute('d')||'').length,moves:(($('paths').firstElementChild.getAttribute('d')||'').match(/M/g)||[]).length,nums:(($('paths').firstElementChild.getAttribute('d')||'').match(/-?[0-9.]+/g)||[]).map(Number),rings:[...document.querySelectorAll('#paths circle')].filter(r=>r.style.display!=='none').map(r=>[+r.dataset.id,+r.getAttribute('cx'),+r.getAttribute('cy')]),nav:[...document.querySelectorAll('nav button')].filter(x=>!x.hidden).map(x=>x.textContent),cur:document.querySelector('nav [aria-current=true]')?.textContent,labels:[...document.querySelectorAll('#labels button')].filter(x=>!x.hidden).map(x=>x.textContent),gl:glErrors.length,modal:$('modal').open,ruler:document.querySelector('#ruler span').textContent}})()`);
const settle=async()=>{let p='';for(let i=0,s=0;i<100&&s<4;i++){await b.sleep(120);const c=JSON.stringify(await st());s=c===p?s+1:0;p=c}};
const find=async(q,name)=>{await b.run("document.getElementById('search').focus()");await b.run("document.getElementById('search').value=''");await b.send('Input.insertText',{text:q});const r=await b.run("[...document.getElementById('results').children].map(x=>x.textContent)");await b.send('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});await b.send('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});await b.sleep(5000);await settle();const s=await st();need(s.title===name,`search ${q}: got ${s.title}, list ${r}`);return s};
const scrub=async t=>{await b.run(`{const e=document.getElementById('elapsed');e.value=${t};e.dispatchEvent(new Event('input'))}`);await b.sleep(250);const s=await st();need(s.elapsed===t,'scrub '+t+' '+s.elapsed);return s};
const click=async(x,y)=>{await b.mouse('mousePressed',x,y,{button:'left',clickCount:1});await b.mouse('mouseReleased',x,y,{button:'left',clickCount:1})};
const press=s=>b.run(`document.querySelector('${s}').click()`);
const zoomOut=async n=>{for(let i=0;i<n;i++)await press('#minus');await b.sleep(1100);await settle()};
const info=async()=>{await press('#details');await b.sleep(150);const t=await b.run("document.getElementById('content').innerText");const u=await b.run("document.querySelector('#content a')?.href");await b.run("document.getElementById('modal').close()");return [t,u]};
// Zoom out until all seven trails are complete, so that path numbers index by moon (2 x 145 each).
const wide=async(full=true)=>{for(let i=0;i<14;i++){if((await st()).nums.length===2030)break;await zoomOut(1)}await zoomOut(1);need((await st()).nums.length===2030,'wide view')};
const shot=async n=>writeFileSync(`${out}/${n}.jpg`,await b.shot());
const JR=58232,cx=+W*.604,cy=+H*.457;let gl0=0;
// overview: no moons in the dock or labels
await press('#local');await b.sleep(5000);await settle();let s=await st();need(!s.nav.some(n=>['Mimas','Enceladus','Tethys','Dione','Rhea','Titan','Iapetus'].includes(n)),'overview dock '+s.nav);say('overview dock',s.nav.join(','));
s=await find('Saturn','Saturn');say('Saturn dock',s.nav.join(','));need(['Mimas','Enceladus','Tethys','Dione','Rhea','Titan','Iapetus'].every(n=>s.nav.includes(n)),'dock');
for(const tr of grid.tracks){if(process.env.ONLY&&tr.name!==process.env.ONLY)continue;
 const n=tr.name;
 // Label click first (labels sit over their marker), then names off so that the canvas itself is picked.
 await find('Saturn','Saturn');await scrub(0);await wide();await b.run(`[...document.querySelectorAll('#labels button')].find(x=>x.textContent==='${n}').click()`);await b.sleep(5200);need((await st()).title===n,n+' label click');
 await b.run("{const e=document.getElementById('names');if(e.checked)e.click()}");
 // moving pick with the mouse from the Saturn system view
 await find('Saturn','Saturn');await scrub(0);
 await wide();
 // choose a time at which this moon's marker is shown and clear of the panels
 // Titan and Iapetus need a wider view than the inner moons, still short of the arc.
 let t=0,found=false;for(let extra=0;extra<5&&!found;extra++){if(extra)await zoomOut(1);for(t=0;t<=79200;t+=1800){s=await scrub(t);const r=s.rings.find(r=>r[0]===tr.id);if(!r||s.rings.some(o=>o!==r&&Math.hypot(o[1]-r[1],o[2]-r[2])<25))continue;const top=await b.run(`document.elementFromPoint(${r[1]},${r[2]})?.id`);if(top==='space'){found=true;break}}}
 need(found,n+' never clear of other markers');
 // marker lies on its trail
 const idx=grid.tracks.indexOf(tr),r0=s.rings.find(r=>r[0]===tr.id);
 const seg=s.nums.slice(290*idx,290*(idx+1)),k=t/600,mis=Math.hypot(seg[2*k]-r0[1],seg[2*k+1]-r0[2]);need(s.nums.length===2030&&mis<.15,`${n} marker off trail ${mis} moves ${s.moves}`);
 await press('#play');await b.sleep(500);
 let q=await st(),r1=q.rings.find(r=>r[0]===tr.id);const c1=q.elapsed;if(r1){await click(r1[1],r1[2])}else say(n,'hidden while moving');
 await b.sleep(150);s=await st();const picked=need(s.title===n,`${n} moving pick got ${s.title}`);
 await b.sleep(5200);s=await st();const playingAfter=s.play;
 const moving=need(s.elapsed>c1&&s.play==='Pause',n+' plays after pick '+s.play);
 await press('#play');await b.sleep(300);const p1=await st();await b.sleep(500);const p2=await st();need(p1.clock===p2.clock&&p2.play.startsWith('Play'),n+' pause');
 await b.run("document.getElementById('names').click()");
 // center stays on the moon: click on center opens details
 await click(cx,cy);await b.sleep(200);let m=await b.run("document.getElementById('modal').open&&document.querySelector('#content h2').textContent");need(m===n,n+' centre pick '+m);await b.run("document.getElementById('modal').close()");
 // reverse scrub, endpoints, no pause residue
 let xy=[];for(const x of [86400,43200,600,0]){s=await scrub(x);const [txt]=await info();const e=tr.states[x/600].slice(0,3).map(v=>v.toLocaleString('en-US',{maximumFractionDigits:1})).join(' · ');xy.push(txt.includes('Saturn-centered XYZ (km)\n'+e));
  await click(cx,cy);await b.sleep(150);m=await b.run("document.getElementById('modal').open&&document.querySelector('#content h2').textContent");await b.run("document.getElementById('modal').close()");need(m===n,`${n} not centred at ${x}`)}
 need(xy.every(Boolean),n+' XYZ at scrubbed times '+xy);
 // play into the endpoint
 await scrub(86000);await press('#play');await b.sleep(1300);s=await st();need(s.elapsed===86400&&s.clock==='+24:00:00'&&s.play.startsWith('Replay'),n+' endpoint '+s.clock+s.play);
 await press('#play');await b.sleep(500);s=await st();need(s.elapsed>0&&s.elapsed<2000,n+' replay');await press('#play');
 // refocus after zoom, drag
 await find(n.toLowerCase(),n);await find(String(tr.id),n);await scrub(0);const r=(await st()).ruler;await zoomOut(3);const rr=(await st()).ruler;await press('#focus');await b.sleep(5000);await settle();s=await st();need(s.ruler===r&&rr!==r,n+' refocus '+[r,rr,s.ruler]);
 need(/Parent\s*Saturn/.test(s.facts)&&s.cur===n&&s.moves>0,n+' facts/dock/trails '+s.facts+s.moves);
 await shot(n.toLowerCase());const [txt,url]=await info();
 need(txt.includes('Target: sat441l · Saturn: sat441l')&&txt.includes('NAIF pck00011.tpc, IAU 2015')&&/illustrative/.test(txt)&&txt.includes('not a complete list')&&decodeURIComponent(url)===tr.url,n+' inspector');
 say(`${n}: moving pick at t=${t}, off trail ${mis.toFixed(2)} px, dock ${s.nav.length}, facts ${s.facts.replace(/\n/g,' ')}`);say('  inspector:',txt.replace(/\n+/g,' | '));
}
if(!process.env.ONLY){
// occlusion: own camera. Yaw/pitch as documented for arrival at t=0; distance fitted to the drawn trails, then checked against them.
await scrub(0);await find('Earth','Earth');await find('Saturn','Saturn');await wide();
const J=JSON.parse(readFileSync(new URL('../../../../public/planets.json',import.meta.url))).planets.find(p=>p.id===699).states;
s=await scrub(0);const j0=J[0].slice(0,3),yaw=Math.atan2(-j0[1],-j0[0])+.72,pit=.52,ca=Math.cos(yaw),sa=Math.sin(yaw),cp=Math.cos(pit),sp=Math.sin(pit);
const R=[-sa,ca,0],U=[-ca*sp,-sa*sp,cp],Fw=[-ca*cp,-sa*cp,-sp],dot=(a,c)=>a[0]*c[0]+a[1]*c[1]+a[2]*c[2],focal=+H*1.13;
const proj=(o,D)=>{const z=dot(o,Fw)+D;return [cx+focal*dot(o,R)/z,cy-focal*dot(o,U)/z,z]};
const err=D=>{let e=0;grid.tracks.forEach((tr,i)=>{for(let k=0;k<145;k+=9){const [x,y]=proj(tr.states[k],D);e=Math.max(e,Math.hypot(x-s.nums[290*i+2*k],y-s.nums[290*i+2*k+1]))}});return e};
let lo=1e5,hi=6e6;for(let i=0;i<200;i++){const a=lo+(hi-lo)*.382,c=lo+(hi-lo)*.618;err(a)<err(c)?hi=c:lo=a}const D=(lo+hi)/2;say('camera distance',D.toFixed(0),'km; trail residual px',err(D).toFixed(3));need(err(D)<.2,'camera reconstruction '+err(D));
const disk=focal*JR/Math.sqrt(D*D-JR*JR);let hid=0,front=0,wrong=[];
for(let t=0;t<=86400;t+=600){s=await scrub(t);for(const tr of grid.tracks){const [x,y,z]=proj(tr.states[t/600],D),on=Math.hypot(x-cx,y-cy);if(Math.abs(on-disk)<.6)continue;const behind=on<disk&&z>D,ring=s.rings.find(r=>r[0]===tr.id);if(behind){hid++;if(ring)wrong.push([tr.name,t,'shown behind'])}else{if(on<disk)front++;if(!ring||Math.hypot(ring[1]-x,ring[2]-y)>.3)wrong.push([tr.name,t,ring?'off':'missing'])}}
 if(hid===3&&!globalThis.S1){globalThis.S1=1;await shot('saturn-moon-behind')}}
// Other moons may cover a marker too; report rather than hide it.
say(`occlusion: ${hid} moon epochs behind Saturn, ${front} in front of the disk, disk ${disk.toFixed(1)} px, disagreements`,JSON.stringify(wrong));need(hid>0&&!wrong.length,'occlusion');
await scrub(0);await shot('saturn-moons');
await press('#home');await b.sleep(5000);await settle();s=await st();need(s.title==='Earth'&&!s.nav.includes('Io'),'return to Earth '+s.nav);await shot('earth');
await press('#local');await b.sleep(5000);await settle();await shot('overview');say('overview text',(await info())[0].replace(/\n+/g,' | '));need(!(await st()).labels.some(l=>['Mimas','Enceladus','Tethys','Dione','Rhea','Titan','Iapetus'].includes(l)),'overview labels');
await press('#sources');await b.sleep(300);say('sources',(await b.run("document.getElementById('content').innerText")).slice(0,1700).replace(/\n+/g,' | '));await shot('sources');
await b.run("document.getElementById('modal').close()");await find('Enceladus','Enceladus');await press('#details');await b.sleep(300);await shot('inspector-enceladus');
}
const g=await b.run('JSON.stringify(glErrors)');need(g==='[]','GL '+g);say('console',JSON.stringify(b.log),'GL errors',g);say(bad?'RESULT FAIL '+bad:'RESULT PASS');
writeFileSync(out+(process.env.ONLY?'/moons-'+process.env.ONLY.toLowerCase():'/moons')+'.txt',L.join('\n')+'\n');await b.close();process.exit(0);
