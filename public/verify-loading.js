// The real explorer when the connection loses files. A lost request or a body that breaks off is
// tried again three times, after 150, 500 and 1500 ms; an HTTP error or a wrong hash never is.
import {clockIn,check,DAY} from './verify-tools.js?v=week1';
import {createRenderer} from './renderer.js?v=stall1';
import {WAITS} from './load.js?v=stall1';

const report=document.querySelector('pre'),frame=document.querySelector('iframe'),index=await (await fetch('index.html',{cache:'no-store'})).text();
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function until(ready,what){for(let i=0;i<1000&&!ready();i++)await pause(5);check(ready(),typeof what==='function'?what():what)}
check(WAITS.join()==='150,500,1500','Waits '+WAITS);
const RELOAD='. Reload the page to try again.',lostText=file=>`Could not load ${file}: the connection failed`;

// faults: [part of the URL, how, times]. Lost: no answer; broken: half of the body; missing: 404;
// damaged: one byte changed. The waits of load.js pass at once, or are held until released.
let holding=false; // From the first request.
async function open(...faults){
 window.hook=w=>{
  const load=w.fetch.bind(w),later=w.setTimeout.bind(w),clear=w.clearTimeout.bind(w);
  Object.assign(w,{now:0,asked:[],waits:[],held:[],hold:holding,faults});
  w.performance.now=()=>w.now;
  w.requestAnimationFrame=callback=>{w.nextFrame=callback};
  w.setTimeout=(run,ms,...a)=>{
   if(!WAITS.includes(ms))return later(run,ms,...a);
   const status=w.document.getElementById('status'),wait={ms,run,text:status.hidden?'':status.textContent};
   w.waits.push(wait);
   if(w.hold)w.held.push(wait);else wait.id=later(run,1);
   return wait;
  };
  w.clearTimeout=id=>{if(id?.run){w.held=w.held.filter(x=>x!==id);clear(id.id)}else clear(id)};
  w.fetch=async(url,options)=>{
   w.asked.push(String(url));
   const fault=w.faults.find(f=>String(url).includes(f[0])&&f[2]>0);
   if(!fault)return load(url,options);
   fault[2]--;
   if(fault[1]==='missing')return new w.Response('',{status:404});
   if(fault[1]==='lost')throw new w.TypeError('Failed to fetch');
   const bytes=new Uint8Array(await (await load(url,options)).arrayBuffer());
   if(fault[1]==='damaged'){bytes[bytes.length>>1]^=1;return new w.Response(bytes)}
   let sent=false;
   return new w.Response(new w.ReadableStream({pull(c){if(sent)c.error(new w.TypeError('network error'));else{c.enqueue(bytes.subarray(0,bytes.length>>1));sent=true}}}));
  };
 };
 frame.srcdoc=index.replace('<head>','<head><script>parent.hook(window)</scr'+'ipt>');
 await new Promise(resolve=>frame.onload=resolve);
 const w=frame.contentWindow,d=w.document,$=id=>d.getElementById(id);
 const tick=(ms=100,n=1)=>{while(n--){w.now+=ms;w.nextFrame(w.now)}};
 const count=part=>w.asked.filter(u=>u.includes(part)).length;
 const shows=text=>!$('status').hidden&&$('status').textContent.startsWith(text);
 // The stars are drawn once the whole catalog is there.
 const gl=$('space').getContext('webgl2'),draw=gl.drawArrays.bind(gl);
 let points=0;
 gl.drawArrays=(mode,...a)=>{if(mode===gl.POINTS)points++;draw(mode,...a)};
 const stars=()=>{points=0;w.dispatchEvent(new w.Event('resize'));tick(0);return points>0};
 return {w,d,$,tick,count,shows,stars,clock:clockIn(w,()=>tick()),state:()=>$('status').hidden+' '+$('status').textContent+' '+w.asked.slice(-3),
  started:()=>until(()=>w.nextFrame&&$('status').hidden,()=>'Startup: '+$('status').textContent),
  pick:date=>{$('date').value=date;$('date').dispatchEvent(new w.Event('change'))},
  release:()=>{const [wait]=w.held.splice(0,1);check(wait,'No wait to release');wait.run()}};
}

const total={};
const passed=what=>total[what]=(total[what]??0)+1;
const waited=(e,n,name)=>check(e.w.waits.map(x=>x.ms).join()===WAITS.slice(0,n).join(),name+' waited '+e.w.waits.map(x=>x.ms));

async function run(){
 // Files of the start.
 const kinds={map:'maps/rings.png','Gaia part':'dr4/points7.txt',WASM:'sky.wasm?v=orient1','horizons.json':'horizons.json',manifest:'ephemeris/manifest.json','first week':'ephemeris/week-00.bin'};
 for(const [kind,file] of Object.entries(kinds)){
  const gaia=kind==='Gaia part';
  for(const how of ['lost','broken'])for(const n of [1,2,3,4]){
   const e=await open([file,how,n]),name=`${kind}, ${how} ${n} times`;
   if(n<4){
    await e.started();e.tick();
    await until(e.stars,()=>name+': no stars, '+e.state());
    check(e.$('status').hidden&&e.$('title').textContent==='Earth'&&e.$('ruler').textContent.includes('km'),name+': '+e.state());
   }else{
    const text=lostText(file)+RELOAD;
    await until(()=>e.shows(text),()=>name+': '+e.state());
    await pause(30);check(e.$('status').textContent===text&&e.shows(text),name+': '+e.state());
    if(gaia){await until(()=>e.w.nextFrame,name);e.tick();check(e.shows(text)&&!e.stars(),name+' hidden after startup')}
    else check(!e.w.nextFrame,name+': started');
   }
   check(e.count(file)===Math.min(4,n+1),name+': asked '+e.count(file));waited(e,Math.min(3,n),name);
   if(!gaia)check(e.w.waits.every(x=>x.text.startsWith('Loading')),name+': no sign of loading while it waits: '+e.w.waits.map(x=>x.text));
   if(n<4)check(new Set(e.w.asked).size===e.w.asked.length-n,name+': other files were asked for twice');
   passed(kind);
  }
  for(const how of ['missing',...['manifest','first week','map'].includes(kind)?['damaged']:[]]){
   // A flipped bit may leave a picture readable: the map is refused only when it cannot be decoded.
   if(kind==='map'&&how==='damaged'){
    const e=await open([file,'damaged',0]),load=e.w.fetch;
    e.w.fetch=async(u,o)=>u===file?(e.w.asked.push(u),new e.w.Response('not a picture')):load(u,o);
    await until(()=>e.shows(file+' is damaged'+RELOAD),()=>'Damaged map: '+e.state());
    check(e.count(file)===1&&!e.w.nextFrame,'Damaged map asked for again');waited(e,0,'Damaged map');passed(kind);continue;
   }
   const e=await open([file,how,99]),name=kind+', '+how;
   const text=how==='missing'?'Unavailable: '+file+RELOAD:kind==='manifest'?'The ephemeris manifest is damaged or from another version'+RELOAD:'week-00.bin is damaged'+RELOAD;
   await until(()=>e.shows(text),()=>name+': '+e.state());
   check(e.$('status').textContent===text&&e.count(file)===1,name+' asked '+e.count(file)+': '+e.state());waited(e,0,name);passed(kind);
  }
 }
 // One map is late, and all else has arrived: the page still says that it is loading.
 {
  holding=true;
  const e=await open([kinds.map,'lost',1]),{w}=e;
  holding=false;
  await until(()=>w.held.length===1&&e.shows('Loading Gaia DR4…'),()=>'Late map: '+e.state());
  await until(()=>e.count('points19.txt')===1&&!e.shows('Loading Gaia DR4…'),()=>'Late map: '+e.state());
  check(e.shows('Loading Earth…')&&!w.nextFrame,'Late map: '+e.state());
  e.release();await e.started();passed('map');
 }
 report.textContent+='\nFiles of the start PASS';

 // The next week during playback. It is asked for ahead, and again at the seam if it failed.
 const file='ephemeris/week-04.bin',seam=28*DAY;
 for(const [how,n] of [['lost',1],['lost',2],['lost',3],['lost',99],['broken',1],['broken',2],['broken',3],['broken',99],['missing',99],['damaged',99]]){
  const e=await open(),name=`Playback, ${how} ${n}`,{w,$,clock}=e;
  await e.started();e.tick();await until(e.stars,name+': catalog');
  w.faults.push([file,how,n]);w.waits=[];w.hold=true;
  await clock.reach(seam-30);$('play').click();e.tick(100,3);
  if(n<4){
   for(let k=0;k<n;k++){
    await until(()=>w.held.length===1,name+': no wait '+k);
    e.tick(100,2);check(e.shows('Loading 26 Jan 2027…')&&$('play').textContent==='Pause',name+': '+e.state());clock.shown(seam-30,name);
    e.release();
   }
   await until(()=>$('status').hidden,()=>name+': '+e.state());
   clock.shown(seam+30,name);e.tick();clock.shown(seam+90,name);
   check(e.count(file)===n+1,name+': asked '+e.count(file));waited(e,n,name);
  }else{
   w.hold=false;w.held.splice(0).forEach(x=>x.run());
   const text='No data for 26 Jan 2027 to 1 Feb 2027: '+({missing:'Unavailable: '+file,damaged:'week-04.bin is damaged'}[how]??lostText(file))+'. The clock stays';
   await until(()=>{e.tick();return e.shows(text)},()=>name+': '+e.state());
   clock.shown(seam-30,name);check($('play').textContent==='Play ×600',name+' plays on');
   // Asked for ahead and at the seam, unless playback was already waiting for the first.
   const each=how==='lost'||how==='broken'?4:1,asked=e.count(file);
   check(asked===each||asked===2*each,name+': asked '+asked);
   check(w.waits.length===(each-1)*asked/each,name+': waits '+w.waits.length);
   w.faults.length=0;$('play').click();e.tick();
   await until(()=>$('status').hidden&&clock.now()>=seam,()=>name+', again: '+e.state());
  }
  passed('week in playback');
 }
 report.textContent+='\nPlayback PASS';

 // A date whose week is lost, replaced by another date before it arrives, and the last one itself.
 for(const [how,n] of [['lost',1],['lost',2],['lost',3],['broken',2],['lost',4],['missing',1],['damaged',1]]){
  const e=await open(),name=`Superseded, ${how} ${n}`,{w,$,clock}=e;
  await e.started();e.tick();await until(e.stars,name+': catalog');
  w.faults.push(['week-06.bin',how,99]);w.waits=[];w.hold=true;
  e.pick('2027-02-12');
  const fails=n===4||how==='missing'||how==='damaged';
  for(let k=1;k<=Math.min(n,3)&&!['missing','damaged'].includes(how);k++){
   await until(()=>w.held.length===1&&e.count('week-06.bin')===k,name+': no wait '+k);
   check(e.shows('Loading 12 Feb 2027…'),name+': '+e.state());
   if(k<n)e.release();
  }
  if(fails){
   const text={missing:'Unavailable: ephemeris/week-06.bin',damaged:'week-06.bin is damaged'}[how]??lostText('ephemeris/week-06.bin');
   await until(()=>e.shows('No data for 9 Feb 2027 to 15 Feb 2027: '+text+'. The clock stays'),()=>name+': '+e.state());
  }
  check(e.count('week-06.bin')===n,name+': asked '+e.count('week-06.bin'));
  // The other date also loses its week n times, at most three.
  const m=fails?0:n;
  w.faults.push(['week-10.bin',how,m]);
  e.pick('2027-03-12');await pause(10);
  check(w.held.length===(m?1:0),name+': the wait of the first date goes on, '+w.held.length);
  for(let k=1;k<=m;k++){await until(()=>w.held.length===1,name+': no wait for the second date');check(e.shows('Loading 12 Mar 2027…'),name+': '+e.state());e.release()}
  await until(()=>$('status').hidden&&$('date').value==='2027-03-12',()=>name+': '+e.state());
  await pause(30);e.tick();
  clock.shown(73*DAY,name);
  check(e.count('week-06.bin')===n&&e.count('week-10.bin')===m+1&&$('status').hidden&&!w.held.length,name+': the first date came back: '+e.state());
  passed('superseded week');
 }
 report.textContent+='\nSuperseded dates PASS';

 // A star's record.
 for(const [how,n] of [['lost',1],['lost',2],['lost',3],['broken',1],['lost',4],['missing',1]]){
  const e=await open(),name=`Star record, ${how} ${n}`,{w,d,$}=e;
  await e.started();e.tick();await until(e.stars,name+': catalog');
  w.faults.push(['dr4/info',how,n]);w.waits=[];
  $('search').value='Proxima Centauri';$('search').dispatchEvent(new w.Event('input'));$('results').firstElementChild.click();
  await until(()=>$('title').textContent==='Proxima Centauri',name+': no star');e.tick(5000,2);$('details').click();
  if(n<4&&how!=='missing'){
   await until(()=>$('modal').open&&d.getElementById('record')?.textContent.length>20,name+': no record');
   check(e.count('dr4/info')===n+1&&$('status').hidden,name+': '+e.state());waited(e,n,name);
  }else{
   const url=w.asked.find(u=>u.includes('dr4/info')),text=(how==='missing'?'Unavailable: '+url:lostText(url))+RELOAD;
   await until(()=>e.shows(text),()=>name+': '+e.state());check(e.count('dr4/info')===(how==='missing'?1:4),name+': asked '+e.count('dr4/info'));
  }
  passed('star record');
 }

 // A slow retry neither hides nor replaces what the clock says.
 for(const [name,text,n] of [['Catalog that recovers','No data for 2 Feb 2027 to 8 Feb 2027: Unavailable: ',3],['Catalog that is lost','No data for 2 Feb 2027 to 8 Feb 2027: Unavailable: ',4],['Next week that is lost','No data for 5 Apr 2027.',99]]){
  const next=name==='Next week that is lost',e=await open(...next?[]:[['points19.txt','lost',n],['week-05.bin','missing',1]]),{w,$}=e;
  if(!next)w.hold=true;
  await e.started();e.tick();
  if(next){
   await until(e.stars,name+': catalog');
   w.faults.push(['week-04.bin','lost',99]);w.hold=true;w.waits=[];
   e.pick('2027-01-20');await until(()=>w.held.length===1&&$('status').hidden,()=>name+': '+e.state());e.pick('2027-04-05');
  }else{await until(()=>w.held.length===1,name+': no wait');e.pick('2027-02-04')}
  await until(()=>e.shows(text),()=>name+': '+e.state());
  const full=$('status').textContent;
  for(let k=1;k<=Math.min(n,3);k++){await until(()=>w.held.length===1,name+': no wait '+k);e.tick(100,2);check(e.shows(full),name+': '+e.state());e.release()}
  await pause(100);e.tick(100,2);check(e.shows(full),name+': '+e.state());
  if(!next)check(e.stars()===n<4&&e.shows(full),name+': '+e.state());
  if(next)$('date').dispatchEvent(new w.Event('blur'));else e.pick('2026-12-30');
  await until(()=>n===4?e.shows(lostText('dr4/points19.txt')+RELOAD):$('status').hidden,()=>name+', afterwards: '+e.state());
  passed('message of the clock');
 }
 report.textContent+='\nStar records and messages of the clock PASS';

 // Scripts and the style: the browser loads them. Refused: a message at once. Lost (here a port
 // that Chrome never connects to): the page reloads itself three times first.
 const script=/<script type="module" src="[^"]+"/,style=/href="explorer\.css[^"]*"/,nowhere='http://127.0.0.1:1/';
 const importing=url=>URL.createObjectURL(new Blob([`import '${url}';`],{type:'text/javascript'}));
 check(script.test(index)&&style.test(index),'index.html changed');
 for(const [name,from,to,text,loads] of [
  ['Missing script',script,'<script type="module" src="no-explorer.js"','Unavailable: no-explorer.js',1],
  ['Missing import',script,`<script type="module" src="${importing(new URL('no-import.js',location))}"`,'Unavailable: no-import.js',1],
  ['Missing style',style,'href="no-style.css"','Unavailable: no-style.css',1],
  ['Lost script',script,`<script type="module" src="${nowhere}lost.js"`,'Could not load lost.js: the connection failed',4],
  ['Lost style',style,`href="${nowhere}lost.css"`,'Could not load lost.css: the connection failed',4]]){
  let loaded=0;
  frame.onload=()=>loaded++;
  frame.srcdoc=index.replace(from,to);
  const status=()=>frame.contentDocument.getElementById('status');
  await until(()=>loaded===loads&&status()&&status().textContent!=='Loading Earth…',()=>name+': '+loaded+' '+status()?.textContent);
  await pause(300);
  check(status().textContent===text+RELOAD&&!status().hidden&&loaded===loads,`${name}: ${status().textContent}, ${loaded} loads`);
  // Without its style the explorer may already run. The message stands, also when all has arrived.
  if(name.includes('style')){await pause(1500);check(status().textContent===text+RELOAD&&!status().hidden,name+', later: '+status().textContent)}
  else check(!frame.contentDocument.querySelector('nav button'),name+': the explorer started');
  check(sessionStorage.lost===undefined,name+' left a count: '+sessionStorage.lost);
  passed('script or style');
 }
 frame.onload=null;frame.srcdoc='';
 report.textContent+='\nScripts and style PASS';

 // The GPU gets the same pixels as from a plain image of the same file.
 const renderer=createRenderer(document.createElement('canvas')),canvas=document.createElement('canvas');
 const maps=['2k_earth_clouds.jpg','2k_earth_nightmap.jpg','2k_jupiter.jpg','2k_mars.jpg','2k_mercury.jpg','2k_moon.jpg','2k_neptune.jpg','2k_saturn.jpg','2k_sun.jpg','2k_uranus.jpg','2k_venus_atmosphere.jpg','8k_earth_daymap.jpg','8k_stars_milky_way.jpg','neutral.png','rings.png'];
 const context=canvas.getContext('webgl2'),plain=WebGL2RenderingContext.prototype.texImage2D;
 function pixels(source){
  const gl=context,tex=gl.createTexture(),{width,height}=source,out=new Uint8Array(4*width*height);
  gl.bindTexture(gl.TEXTURE_2D,tex);plain.call(gl,gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
  gl.bindFramebuffer(gl.FRAMEBUFFER,gl.createFramebuffer());gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
  gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,out);
  check(gl.getError()===0,'Read back');gl.deleteTexture(tex);
  return {width,height,out};
 }
 for(const file of maps){
  let own;
  WebGL2RenderingContext.prototype.texImage2D=function(...a){own=pixels(a[5]);return plain.apply(this,a)};
  let url;
  try{url=await renderer.load(file)}finally{WebGL2RenderingContext.prototype.texImage2D=plain}
  URL.revokeObjectURL(url);
  const image=new Image();image.src='maps/'+file;await image.decode();
  const limit=Math.min(context.getParameter(context.MAX_TEXTURE_SIZE),innerWidth<800?2048:4096);
  const direct=pixels(image.width>limit?await createImageBitmap(image,{resizeWidth:limit,resizeHeight:limit/2,resizeQuality:'high'}):image);
  check(own.width===direct.width&&own.height===direct.height&&own.out.every((v,i)=>v===direct.out[i])&&own.out.some(v=>v>0),file+': other pixels');
  passed('pixels');
 }
 report.textContent+='\nPixels of 15 maps PASS';

 const expected={map:11,'Gaia part':9,WASM:9,'horizons.json':9,manifest:10,'first week':10,'week in playback':10,'superseded week':7,'star record':6,'message of the clock':3,'script or style':5,pixels:15};
 check(JSON.stringify(total)===JSON.stringify(expected),'Cases '+JSON.stringify(total));
 const cases=Object.values(total).reduce((a,b)=>a+b);
 report.textContent+='\n'+Object.entries(total).map(([k,n])=>k+' '+n).join(', ');
 report.textContent=report.textContent.replace('Running…','PASS, '+cases+' cases');
}
run().catch(e=>{report.textContent+='\nFAIL '+e.message+'\n'+e.stack;console.error(e)});
