// node app.mjs <temp> <out>  Real explorer, real clock: flight route, planet screenshots and text.
import {writeFileSync} from 'node:fs';import {open} from './cdp.mjs';
const [T,out,mode]=process.argv.slice(2);const b=await open({scale:2,width:1280,height:900,dir:T});const L=[];const say=(...x)=>{L.push(x.join(' '));console.log(...x)};
await b.send('Page.addScriptToEvaluateOnNewDocument',{source:`window.glErrors=[];const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(...a){const c=g.apply(this,a);if(c&&a[0]==='webgl2'&&!c.seen){c.seen=1;window.gl=c;for(const k of ['drawArrays','texImage2D','bufferData','useProgram']){const f=c[k].bind(c);c[k]=(...v)=>{f(...v);const e=c.getError();if(e)glErrors.push(k+' '+e);window.calls=(window.calls||0)+1}}}return c}`});
await b.send('Page.navigate',{url:'http://127.0.0.1:8765/'});
const until=async(js,ms=20000)=>{const t=Date.now();while(Date.now()-t<ms){if(await b.run(js).catch(()=>false))return true;await b.sleep(100)}throw Error('timeout '+js)};
await until("document.getElementById('status')?.hidden");
const state=()=>b.run(`JSON.stringify({title:document.getElementById('title').textContent,facts:document.getElementById('facts').innerText,ruler:document.querySelector('#ruler span').textContent,clock:document.getElementById('clock').textContent,credit:document.getElementById('credit').textContent,gl:glErrors.length,calls,lost:gl.isContextLost()})`);
const click=s=>b.run(`document.querySelector('${s}').click()`);
const find=async q=>{await b.run(`{const s=document.getElementById('search');s.value=${JSON.stringify(q)};s.dispatchEvent(new Event('input'));document.getElementById('results').firstElementChild.click()}`)};
const settle=()=>b.sleep(5400);
const shot=async n=>writeFileSync(`${out}/${n}.jpg`,await b.shot());
const modal=async()=>{const t=await b.run("document.getElementById('modal').open?document.getElementById('content').innerText:null");await b.run("document.getElementById('modal').close()");return t};
if(mode==='route'){
 await settle();say('start',await state());
 await b.mouse('mousePressed',640,300,{button:'left',clickCount:1});for(let i=1;i<=8;i++)await b.mouse('mouseMoved',640+8*i,300+4*i,{button:'left',buttons:1});await b.mouse('mouseReleased',704,332,{button:'left',clickCount:1});
 await b.sleep(900);await shot('route-earth-dragged');
 const r0=JSON.parse(await state()).ruler;await b.send('Input.dispatchMouseEvent',{type:'mouseWheel',x:700,y:400,deltaX:0,deltaY:120});await b.send('Input.dispatchMouseEvent',{type:'mouseWheel',x:700,y:400,deltaX:0,deltaY:120});await b.send('Input.dispatchMouseEvent',{type:'mouseWheel',x:700,y:400,deltaX:0,deltaY:120});await b.sleep(1200);const r1=JSON.parse(await state()).ruler;await click('#plus');await b.sleep(900);const r2=JSON.parse(await state()).ruler;await click('#focus');await settle();const r3=JSON.parse(await state()).ruler;say('ruler start/wheel out/plus/refocus',r0,r1,r2,r3,r0!==r1&&r3===r0?'OK':'CHECK');
 for(const [n,s] of [['Solar system','#local'],['Nearby stars','#stellar']]){await click(s);await settle();say(n,await state());await shot('route-'+n.replace(' ','-').toLowerCase())}
 await find('Proxima');await settle();say('Proxima',await state());await shot('route-proxima');await click('#details');await b.sleep(500);say('catalog',(await modal()).slice(0,420).replace(/\n/g,' | '));
 // pick at the marker centre in the canvas, then an ID search
 await b.run("document.getElementById('details').textContent");await find('3864972938605115520');await settle();say('ID search Wolf 359',await state());
 await click('#stellar');await settle();await b.mouse('mousePressed',773,411,{button:'left',clickCount:1});await b.mouse('mouseReleased',773,411,{button:'left',clickCount:1});await settle();say('canvas pick near centre',await state());
 await click('#details');await b.sleep(500);say('picked record',((await modal())??'none').slice(0,120).replace(/\n/g,' | '));
 await click('#home');await settle();say('home',await state());await shot('route-home');
 await click('#play');await b.sleep(3000);const c1=JSON.parse(await state()).clock;await click('#play');await b.sleep(300);const c2=JSON.parse(await state()).clock;await b.sleep(700);const c3=JSON.parse(await state()).clock;say('play 3 s, pause',c1,c2,c3,c2===c3?'paused':'NOT PAUSED');
}else{
 for(const n of ['Mercury','Venus','Jupiter','Saturn','Uranus','Neptune','Earth','Moon','Mars']){
  await find(n);await b.run("{const e=document.getElementById('elapsed');e.value=0;e.dispatchEvent(new Event('input'))}");await settle();await shot(n.toLowerCase());
  await click('#details');await b.sleep(200);if(n==='Venus')await shot('inspector-venus');say('##',n+':',(await modal()).replace(/\n+/g,' | '));
  if(['Jupiter','Venus','Uranus','Mercury'].includes(n)){await b.run("{const e=document.getElementById('elapsed');e.value=7200;e.dispatchEvent(new Event('input'))}");await b.sleep(400);await shot(n.toLowerCase()+'-2h')}
 }
 await click('#local');await settle();await shot('overview');await click('#details');await b.sleep(200);say('## Overview:',(await modal()).replace(/\n+/g,' | '));
 await click('#sources');await b.sleep(200);await shot('sources');say('## Sources:',(await modal()).replace(/\n+/g,' | '));
 say('end',await state());
}
say('console',JSON.stringify(b.log),'GL errors',await b.run('JSON.stringify(glErrors)'));
writeFileSync(`${out}/${mode}.txt`,L.join('\n')+'\n');await b.close();
process.exit(0); // an orphaned Chrome helper can hold the stderr pipe open
