// node moons.mjs <temp> <out>: real explorer, real clock, real mouse input, own projection from satellites file.
import {writeFileSync} from 'node:fs';import {open} from './cdp.mjs';
import {P,PN,SOL,names,NUM,JR,PIT,grid,states as J} from './sys.mjs';

const [T,out,W='1440',H='900']=process.argv.slice(2);const b=await open({scale:2,width:+W,height:+H,dir:T});await b.send('Emulation.setDeviceMetricsOverride',{width:+W,height:+H,deviceScaleFactor:2,mobile:false});
const L=[];const say=(...x)=>{L.push(x.join(' '));console.log(...x)};let bad=0;const need=(ok,m)=>{if(!ok){bad++;say('FAIL',m)}return ok};
await b.send('Page.addScriptToEvaluateOnNewDocument',{source:`window.glErrors=[];const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(...a){const c=g.apply(this,a);if(c&&a[0]==='webgl2'&&!c.seen){c.seen=1;window.gl=c;for(const k of ['drawArrays','texImage2D','bufferData','useProgram']){const f=c[k].bind(c);c[k]=(...v)=>{f(...v);const e=c.getError();if(e)glErrors.push(k+' '+e)}}}return c}`});
await b.send('Page.navigate',{url:'http://127.0.0.1:8765/'});
const until=async(js,ms=25000)=>{const t=Date.now();while(Date.now()-t<ms){if(await b.run(js).catch(()=>false))return true;await b.sleep(60)}throw Error('timeout '+js)};
await until("document.getElementById('status')?.hidden");
const st=()=>b.run(`(()=>{const $=i=>document.getElementById(i);return {title:$('title').textContent,type:$('type').textContent,facts:$('facts').innerText,clock:$('clock').textContent,elapsed:+$('elapsed').value,play:$('play').textContent,path:($('paths').firstElementChild.getAttribute('d')||'').length,moves:(($('paths').firstElementChild.getAttribute('d')||'').match(/M/g)||[]).length,nums:(($('paths').firstElementChild.getAttribute('d')||'').match(/-?[0-9.]+/g)||[]).map(Number),rings:[...document.querySelectorAll('#paths circle')].filter(r=>r.style.display!=='none').map(r=>[+r.dataset.id,+r.getAttribute('cx'),+r.getAttribute('cy')]),nav:[...document.querySelectorAll('nav button')].filter(x=>!x.hidden).map(x=>x.textContent),cur:document.querySelector('nav [aria-current=true]')?.textContent,labels:[...document.querySelectorAll('#labels button')].filter(x=>!x.hidden).map(x=>x.textContent),gl:glErrors.length,modal:$('modal').open,ruler:document.querySelector('#ruler span').textContent}})()`);
const settle=async()=>{let p='';for(let i=0,s=0;i<100&&s<4;i++){await b.sleep(120);const c=JSON.stringify(await st());s=c===p?s+1:0;p=c}};
const find=async(q,name)=>{await b.run("document.getElementById('search').focus()");await b.run("document.getElementById('search').value=''");await b.send('Input.insertText',{text:q});const r=await b.run("[...document.getElementById('results').children].map(x=>x.textContent)");await b.send('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});await b.send('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});await b.sleep(5000);await settle();const s=await st();need(s.title===name,`search ${q}: got ${s.title}, list ${r}`);return s};
const scrub=async t=>{await b.run(`{const e=document.getElementById('elapsed');e.value=${t};e.dispatchEvent(new Event('input'))}`);await b.sleep(250);const s=await st();need(s.elapsed===t,'scrub '+t+' '+s.elapsed);return s};
const click=async(x,y)=>{await b.mouse('mousePressed',x,y,{button:'left',clickCount:1});await b.mouse('mouseReleased',x,y,{button:'left',clickCount:1})};
const key=async(k,n)=>{for(let i=0;i<n;i++)await b.send('Input.dispatchKeyEvent',{type:'keyDown',key:k,code:k,windowsVirtualKeyCode:{ArrowRight:39,ArrowUp:38,ArrowDown:40}[k]});await b.sleep(1500);await settle()};
const press=s=>b.run(`document.querySelector('${s}').click()`);
const zoomOut=async n=>{for(let i=0;i<n;i++)await press('#minus');await b.sleep(1100);await settle()};
const info=async()=>{await press('#details');await b.sleep(150);const t=await b.run("document.getElementById('content').innerText");const u=await b.run("document.querySelector('#content a')?.href");await b.run("document.getElementById('modal').close()");return [t,u]};
// Zoom out until all seven trails are complete, so that path numbers index by moon (2 x 145 each).
const wide=async(full=true)=>{for(let i=0;i<14;i++){if((await st()).nums.length===NUM)break;await zoomOut(1)}await zoomOut(1);if(P===799)for(let i=0;i<6;i++){await zoomOut(1);if((await st()).nums.length!==NUM){await press('#plus');await b.sleep(1100);await settle();break}}need((await st()).nums.length===NUM,'wide view')};
const shot=async n=>writeFileSync(`${out}/${n}.jpg`,await b.shot());
const cx=+W*.604,cy=+H*.457;let gl0=0;
// overview: no moons in the dock or labels
await press('#local');await b.sleep(5000);await settle();let s=await st();need(!s.nav.some(n=>names.includes(n)),'overview dock '+s.nav);say('overview dock',s.nav.join(','));
s=await find(PN,PN);say(PN+' dock',s.nav.join(','));need(names.every(n=>s.nav.includes(n)),'dock');
for(const tr of grid.tracks){if(!process.env.ONLY.split(',').includes(tr.name))continue;
 const n=tr.name;
 // Label click first (labels sit over their marker), then names off so that the canvas itself is picked.
 await find(PN,PN);await scrub(0);await wide();let turns=0;while(turns<12&&!(await st()).labels.includes(n)){await key('ArrowRight',1);await key('ArrowUp',2);turns++}if(turns)say(n,'label needed',turns,'camera turns');await b.run(`[...document.querySelectorAll('#labels button')].find(x=>x.textContent==='${n}'&&!x.hidden).click()`);await b.sleep(5200);need((await st()).title===n,n+' label click');
 await b.run("{const e=document.getElementById('names');if(e.checked)e.click()}");
 // moving pick with the mouse from the Saturn system view
 await find(PN,PN);await scrub(0);
 await wide();
 // choose a time at which this moon's marker is shown and clear of the panels
 // Titan and Iapetus need a wider view than the inner moons, still short of the arc.
 let t=0,found=false;for(let extra=0;extra<12&&!found;extra++){if(extra&&extra<4&&P!==799&&(await st()).nums.length===NUM)await zoomOut(1);else if(extra){await key('ArrowRight',2);await key('ArrowUp',2)}for(t=0;t<=79200;t+=1800){s=await scrub(t);const r=s.rings.find(r=>r[0]===tr.id);if(!r||s.rings.some(o=>o!==r&&Math.hypot(o[1]-r[1],o[2]-r[2])<25))continue;const top=await b.run(`document.elementFromPoint(${r[1]},${r[2]})?.id`);if(top==='space'){found=true;break}}}
 need(found,n+' never clear of other markers');
 // marker lies on its trail
 const idx=grid.tracks.indexOf(tr),r0=s.rings.find(r=>r[0]===tr.id);
 const seg=s.nums.slice(290*idx,290*(idx+1)),k=t/600,mis=Math.hypot(seg[2*k]-r0[1],seg[2*k+1]-r0[2]);need(s.nums.length===NUM&&mis<.15,`${n} marker off trail ${mis} moves ${s.moves}`);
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
 let xy=[];for(const x of [86400,43200,600,0]){s=await scrub(x);const [txt]=await info();const e=tr.states[x/600].slice(0,3).map(v=>v.toLocaleString('en-US',{maximumFractionDigits:1})).join(' · ');xy.push(txt.includes(PN+'-centered XYZ (km)\n'+e));
  await click(cx,cy);await b.sleep(150);m=await b.run("document.getElementById('modal').open&&document.querySelector('#content h2').textContent");await b.run("document.getElementById('modal').close()");need(m===n,`${n} not centred at ${x}`)}
 need(xy.every(Boolean),n+' XYZ at scrubbed times '+xy);
 // play into the endpoint
 await scrub(86000);await press('#play');await b.sleep(1300);s=await st();need(s.elapsed===86400&&s.clock==='+24:00:00'&&s.play.startsWith('Replay'),n+' endpoint '+s.clock+s.play);
 await press('#play');await b.sleep(500);s=await st();need(s.elapsed>0&&s.elapsed<2000,n+' replay');await press('#play');
 // refocus after zoom, drag
 await find(n.toLowerCase(),n);await find(String(tr.id),n);await scrub(0);const r=(await st()).ruler;await zoomOut(3);const rr=(await st()).ruler;await press('#focus');await b.sleep(5000);await settle();s=await st();need(s.ruler===r&&rr!==r,n+' refocus '+[r,rr,s.ruler]);
 need(new RegExp('Parent\\s*'+PN).test(s.facts)&&s.cur===n&&s.moves>0,n+' facts/dock/trails '+s.facts+s.moves);
 await shot(n.toLowerCase());const [txt,url]=await info();
 need(txt.includes(`Target: ${SOL} · ${PN}: ${SOL}`)&&txt.includes('NAIF pck00011.tpc, IAU 2015')&&/illustrative/.test(txt)&&txt.includes('not a complete list')&&(tr.orientation?txt.includes('Orientation: IAU 2015 model'):txt.includes('No IAU rotation model exists, so it is shown without rotation.')&&!/Orientation/.test(txt))&&decodeURIComponent(url)===tr.url,n+' inspector');
 say(`${n}: moving pick at t=${t}, off trail ${mis.toFixed(2)} px, dock ${s.nav.length}, facts ${s.facts.replace(/\n/g,' ')}`);say('  inspector:',txt.replace(/\n+/g,' | '));
}
if(process.env.TAIL){
await find(PN,PN);await scrub(0);await wide();await shot(PN.toLowerCase()+'-moons');
await press('#home');await b.sleep(5000);await settle();s=await st();need(s.title==='Earth'&&!s.nav.includes('Io'),'return to Earth '+s.nav);await shot('earth-'+P);
await press('#local');await b.sleep(5000);await settle();await shot('overview-'+P);say('overview text',(await info())[0].replace(/\n+/g,' | '));need(!(await st()).labels.some(l=>names.includes(l)),'overview labels');
await press('#sources');await b.sleep(300);say('sources',(await b.run("document.getElementById('content').innerText")).slice(0,1700).replace(/\n+/g,' | '));await shot('sources-'+P);
await b.run("document.getElementById('modal').close()");await find(names.at(-1),names.at(-1));await press('#details');await b.sleep(300);await shot('inspector-'+names.at(-1).toLowerCase()+'');
}
const g=await b.run('JSON.stringify(glErrors)');need(g==='[]','GL '+g);say('console',JSON.stringify(b.log),'GL errors',g);say(bad?'RESULT FAIL '+bad:'RESULT PASS');
writeFileSync(out+'/moons-'+P+(process.env.TAIL?'-2':'-1')+'.txt',L.join('\n')+'\n');await b.close();process.exit(0);
