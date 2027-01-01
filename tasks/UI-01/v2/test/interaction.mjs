// Real explorer and renderer, controlled animation timestamps. Inspect the same
// objects supplied to the renderer without changing any fields or source.
import {open} from './cdp.mjs';
import {writeFileSync,readFileSync} from 'node:fs';
const [dir,out]=process.argv.slice(2),b=await open({dir,width:1440,height:900,scale:2});
const list=JSON.parse(readFileSync('public/ephemeris/manifest.json')).bodies;
const L=[];let cases=0,bad=0;
const say=(...x)=>{console.log(...x);L.push(x.join(' '));writeFileSync(out+'/interaction.txt',L.join('\n')+'\n')};
const check=(v,m)=>{cases++;if(!v){bad++;say('FAIL',m)}};
const setup=()=>{
 window.tickTime=0;performance.now=()=>tickTime;Date.now=()=>Date.UTC(2026,11,31,10);
 const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f.name==='animate'?(window.next=f):raf(f);
 const set=Map.prototype.set,sort=Array.prototype.sort;
 Map.prototype.set=function(k,v){if(v?.nav&&v?.km&&v?.r&&v.id===k)window.allBodies=this;return set.call(this,k,v)};
 Array.prototype.sort=function(...a){if(this[0]?.body?.nav)window.objs=this;return sort.apply(this,a)};
 const U=id=>document.getElementById(id),fire=(id,v,ev='change')=>{U(id).value=v;U(id).dispatchEvent(new Event(ev))};
 function tick(n=1,step=100){for(let i=0;i<n;i++)window.next(tickTime+=step)}
 function settle(){tick(1,5000);tick(22)}
 function go(name){
  fire('search',name,'input');let r=[...U('results').children].find(x=>x.textContent===name);
  if(!r)throw Error('absent from search '+name);r.click();settle();
 }
 function time(){return (Date.parse(U('date').value)-Date.UTC(2026,11,29))/1000+ +U('elapsed').value}
 function pos(name){
  const o=objs.find(o=>o.name===name);
  if(!o)return null;
  const ratio=U('space').width/innerWidth;
  return [o.x/ratio,innerHeight-o.y/ratio,o.radius/ratio,Math.hypot(...o.center.slice(0,2))/o.center[2]];
 }
 const flags=[399,499,599,699,799,899].map(x=>'moons-'+x).concat('trails');
 function setFlags(v){flags.forEach((k,i)=>{if(U(k).checked!==!!(v&(1<<i)))U(k).click()});fire('scale',v&128?'enhanced':'true');tick()}
 function bits(){return new BigUint64Array(new Float64Array([...allBodies.values()].flatMap(o=>[o.r,...o.km,...o.light,...(o.orientation||[])])).buffer)}
 function matrix(){
  const ref=bits(),errors=[],seen=new Set();let count=0;
  for(let i=0;i<256;i++){
   setFlags(i);seen.add(flags.map(k=>+U(k).checked).join('')+U('scale').value);
   let a=bits();count+=a.length;
   if(a.length!==ref.length||a.some((v,j)=>v!==ref[j]))errors.push('physical '+i);
   let rings=document.querySelectorAll('#paths circle:not([style*="none"])').length;
   if((!(i&128)||!(i&8))&&rings)errors.push('rings '+i);
   let d=U('paths').firstElementChild.getAttribute('d');
   if(Boolean(d)!==Boolean((i&64)&&(i&8)))errors.push('trail '+i);
  }
  return {count,bodies:allBodies.size,seen:seen.size,errors};
 }
 const box=e=>{let r=e.getBoundingClientRect();return [r.x,r.y,r.right,r.bottom].map(v=>Math.round(v*100)/100)};
 function layout(name){
  const errors=[],control=['date','play','elapsed','previousDay','nextDay','now','speed'],p=pos(name),rects={};
  const overlap=([a,b,c,d],[e,f,g,h])=>Math.min(c,g)>Math.max(a,e)+.1&&Math.min(d,h)>Math.max(b,f)+.1;
  for(const id of control){
   let e=U(id),r=box(e);rects[id]=r;
   if(r[2]-r[0]<43.99||r[3]-r[1]<43.99||r[0]<0||r[1]<0||r[2]>innerWidth||r[3]>innerHeight)errors.push('target '+id+' '+r);
   if(!(e.getAttribute('aria-label')||e.textContent||e.labels?.length))errors.push('name '+id);
   for(let [k,t] of Object.entries(rects))if(k!==id&&overlap(t,r))errors.push(k+' overlaps '+id);
  }
  const ancillary={};
  for(const id of ['details','layers','fullscreen','near','focus','home','system','plus','minus','local','stellar','sources','nav']){
   const e=id==='nav'?document.querySelector('nav button[aria-current=true]'):U(id);
   if(!e)continue;const r=box(e);
   if(!r[2]&&!r[3])continue;
   const w=r[2]-r[0],h=r[3]-r[1];ancillary[id]=[+w.toFixed(1),+h.toFixed(1)];
   if(w<43.99||h<43.99)errors.push(id+' '+ancillary[id]);
  }
  const barriers=['tools','marsPanel'];
  for(const id of barriers){
   const r=box(U(id)),[x,y,h]=p;
   if(Math.hypot(x-Math.max(r[0],Math.min(x,r[2])),y-Math.max(r[1],Math.min(y,r[3])))<h-.1)errors.push('disk under '+id);
   for(const e of document.querySelectorAll('#labels button:not([hidden])'))if(overlap(box(e),r))errors.push(e.textContent+' under '+id);
  }
  const play=U('play'),speed=U('speed'),stamp=U('clock').parentElement;
  if(play.scrollWidth>play.clientWidth||play.scrollHeight>play.clientHeight)errors.push('clipped '+play.textContent);
  if(speed.scrollWidth>speed.clientWidth||speed.selectedOptions[0]?.textContent!=='×86,400')errors.push('clipped speed');
  if(stamp.getBoundingClientRect().right>innerWidth||stamp.scrollWidth>stamp.clientWidth)errors.push('clock overflow');
  if(overlap(box(U('ruler').lastElementChild),box(U('local'))))errors.push('ruler line under solar');
  return {rects,p,errors,ancillary,labels:[...document.querySelectorAll('#labels button:not([hidden])')].map(e=>e.textContent),panel:box(U('marsPanel'))};
 }
 Object.assign(window,{U,fire,tick,settle,go,time,pos,setFlags,matrix,layout,flags,box});
};
const run=b.run,wait=async expr=>{for(let i=0;i<300;i++){if(await run(expr).catch(()=>false))return;await b.sleep(50)}throw Error('timeout '+expr)};
const size=async(width,height,deviceScaleFactor=2)=>{await b.send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor,mobile:width<760});await b.sleep(85);await run("dispatchEvent(new Event('resize'));tick(22)")};
const shot=async name=>writeFileSync(out+'/visual/'+name+'.jpg',await b.shot());
const keys=async(id,key,code,windowsVirtualKeyCode)=>{await run("U('"+id+"').focus()");for(const type of ['keyDown','keyUp'])await b.send('Input.dispatchKeyEvent',{type,key,code,windowsVirtualKeyCode})};
try{
 await b.send('Page.addScriptToEvaluateOnNewDocument',{source:'('+setup+')()'});
 await b.send('Page.navigate',{url:'http://127.0.0.1:8765/'});
 await wait("window.next&&window.allBodies&&U('status').hidden");
 await run('settle()');say(await run('navigator.userAgent'));
 check(await run("time()===0&&U('speed').value==='600'&&flags.every(id=>U(id).checked)&&U('scale').value==='enhanced'"),'defaults');
 for(const [w,h,name] of [[320,568,'Earth'],[360,640,'Earth'],[568,320,'Earth'],[568,698,'Earth'],[375,812,'Callisto'],[567,698,'Saturn'],[1024,768,'Mars'],[1440,900,'Enceladus'],[667,375,'Earth'],[800,360,'Moon']]){
  for(const dpr of [1,2]){
   await size(w,h,dpr);await run("go('"+name+"')");await b.sleep(500);
   await run("fire('speed',86400);tick()");
   const s=await run("layout('"+name+"')"),tag=w+'x'+h+'-'+dpr+'x-'+name;
   say(tag,JSON.stringify(s));if(w===567)check(s.labels.includes('Dione'),tag+' Dione absent');if(w===1024)check(s.labels.includes('Deimos'),tag+' Deimos absent');check(!s.errors.length,tag+' '+s.errors.join(', '));await shot(tag);
   await run("U('layers').click()");await b.sleep(100);
   const layers=await run(`[...flags,'scale'].map(id=>{const e=U(id),r=box(e.type==='checkbox'?e.closest('label')||e:e);return [id,r[2]-r[0],r[3]-r[1],e.labels?.[0]?.textContent||e.getAttribute('aria-label')]})`);
   const bounds=await run("(()=>{let v=box(U('scale')),o=box(U('options'));return [v,o]})()");
   check(bounds[0][0]>=0&&bounds[0][2]<=w&&bounds[0][0]>=bounds[1][0]&&bounds[0][2]<=bounds[1][2],tag+' scale '+JSON.stringify(bounds));
   check(layers.every(([k,x,y,n])=>x>=43.99&&y>=43.99&&n),tag+' '+JSON.stringify(layers));
   if(dpr===2)await shot(tag+'-layers');
   await run("U('layers').click()");
  }
 }
 await size(1440,900);await run("go('Saturn');for(let i=0;i<3;i++)U('minus').click();tick(24)");
 const m=await run('matrix()');say('matrix',JSON.stringify(m));check(m.bodies===30&&m.seen===256&&!m.errors.length,'matrix');
 await run("go('Earth');fire('elapsed',0,'input')");
 for(const speed of [1,60,600,3600,86400]){
  const t=await run(`(()=>{fire('elapsed',0,'input');let t=time();fire('speed',${speed});let v=time();U('play').click();tick(10);let a=time();fire('speed',60);let c=time();tick(10);U('play').click();return [t,v,a,c,time()]})()`);
  say('speed',speed,t);check(t[0]===t[1]&&t[2]===t[3]&&Math.abs(t[2]-t[1]-speed)<=1&&Math.abs(t[4]-t[3]-60)<=1,'speed '+speed);
 }
 await run("fire('date','2026-12-29');fire('elapsed',0,'input');tick()");
 for(const [id,t] of [['previousDay',0],['nextDay',86400],['previousDay',0]]){
  await keys(id,' ','Space',32);check(await run('time()')===t,id+' keyboard '+t);
 }
 await run("fire('speed',1)");await keys('speed','ArrowDown','ArrowDown',40);check(await run("U('speed').value==='60'"),'speed keyboard');
 await run("U('layers').click()");
 for(const id of await run('flags')){for(const state of [false,true]){await keys(id,' ','Space',32);check(await run("U('"+id+"').checked")===state,id+' Space '+state)}}
 await keys('scale','ArrowDown','ArrowDown',40);check(await run("U('scale').value==='true'"),'scale keyboard');
 await run("U('layers').click();setFlags(255);fire('date','2027-03-29')");
 await wait("U('elapsed').max==='86400'");await run("fire('elapsed',86400,'input');tick()");
 for(const [id,t] of [['nextDay',7862400],['previousDay',7776000],['nextDay',7862400]]){
  const v=await run("U('"+id+"').click();tick();time()");say(id,v);check(v===t,'end '+id+' '+v);
 }
 await size(320,568);await run("fire('speed',86400);tick()");await shot('replay-320');
 await size(667,375);await run("go('Earth')");check(await run("document.body.innerText.includes('lower accuracy')"),'short lower accuracy');await shot('late-short');
 await run("fire('date','2027-02-14')");await wait("U('date').value==='2027-02-14'&&U('status').hidden");await run("fire('elapsed',0,'input');fire('speed',600)");
 for(const [i,{name,id,center}] of list.entries()){
  if(center!==10)await run(`if(U('moons-${center}').checked)U('moons-${center}').click()`);
  const p=await run(`go('${name}');[U('title').textContent,pos('${name}'),U('status').hidden,U('notice').getAttribute('role')==='status'&&U('notice').offsetHeight?U('notice').innerText:'']`);
  check(p[0]===name&&p[1]?.[3]<1e-6,'focus '+name+' '+p);
  if(center!==10)check(/Showing moons/.test(p[3])&&await run(`U('moons-${center}').checked`),'reveal '+name+' '+p);
  let before=await run("U('play').click();tick(5);time()");
  await size(i%2?1024:375,i%2?768:812);
  let s=await run(`fire('speed',3600);setFlags(127);tick(10);setFlags(255);U('play').click();U('details').click();[time(),pos('${name}'),U('title').textContent,!!document.querySelector('#content a[href]'),U('content').textContent.includes('km')]`);
  check(s[0]>before&&s[1]?.[3]<1e-6&&s[2]===name&&s[3]&&s[4],'tracked '+name+' '+s);
  await run("U('modal').close();U('stellar').click()");await wait("U('title').textContent==='Nearby stars'");await run("settle()");
  check(await run("U('marsPanel').hidden&&U('facts').textContent.includes('100,000')"),'Gaia '+name);say('body',name,JSON.stringify(s));
 }
 say('browser',JSON.stringify(b.log));check(!b.log.some(l=>/EXCEPTION/.test(l)),'page error');
 say('checks',cases,bad?'RESULT FAIL '+bad:'RESULT PASS');
} catch(e){say('ABORT',e.stack);process.exitCode=1}finally{await b.close()}
process.exit(process.exitCode||0);
