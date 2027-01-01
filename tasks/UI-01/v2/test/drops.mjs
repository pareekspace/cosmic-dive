// node drops.mjs <temp> <out> <public> <SS-06B public>: a server that really drops connections. cut: closed with no answer; half: half the body, then reset.
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {open} from './cdp.mjs';
const [T,out,pub,old]=process.argv.slice(2),L=[];let bad=0,n=0;const say=(...x)=>{L.push(x.join(' '));console.log(...x)},need=(ok,m)=>{n++;if(!ok){bad++;say('FAIL',m)}return ok};
const types={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',wasm:'application/wasm',png:'image/png',jpg:'image/jpeg',txt:'text/plain',bin:'application/octet-stream'};
let root=pub,rule=null,asked={};
const server=http.createServer((q,r)=>{const f=decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/,'/index.html').slice(1);asked[f]=(asked[f]??0)+1;r.setHeader('Connection','close');
 for(const u of rule??[])if(u.file===f&&u.times>0){u.times--;
  if(u.how==='cut')return q.socket.destroy();if(u.how==='stall')return;if(u.how==='404'){r.writeHead(404);return r.end('')}
  const b=fs.readFileSync(path.join(root,f));if(u.how==='half'){r.writeHead(200,{'Content-Type':types[f.split('.').pop()],'Content-Length':b.length});return r.write(b.subarray(0,b.length>>1),()=>setTimeout(()=>q.socket.destroy(),30))}
  if(u.how==='damaged'){const c=Buffer.from(b);c[c.length>>1]^=1;r.writeHead(200,{'Content-Type':types[f.split('.').pop()]});return r.end(c)}}
 fs.readFile(path.join(root,f),(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':types[f.split('.').pop()]??'application/octet-stream','Cache-Control':'no-store'});r.end(b)})});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}/`;
const b=await open({scale:1,width:1200,height:800,dir:T});
const look=()=>b.run("(()=>{const e=document.getElementById('status');return {on:!e.hidden,text:e.hidden?'':e.textContent,ruler:document.querySelector('#ruler span')?.textContent??'',date:document.getElementById('date').value}})()").catch(()=>({on:true,text:'(no page)',ruler:''}));
const visit=async rules=>{await b.send('Page.navigate',{url:'about:blank'});await b.sleep(250);rule=rules;asked={};await b.send('Page.navigate',{url})};
const settle=async(done,ms=9000)=>{const t=Date.now();let s;while(Date.now()-t<ms){s=await look();if(done(s))return s;await b.sleep(40)}return s};
const started=s=>!s.on&&/km/.test(s.ruler),message=s=>/Reload the page/.test(s.text);
// 1. every kind of file the viewer reads
const kinds={map:'maps/2k_mars.jpg',ring:'maps/rings.png',Gaia:'dr4/points3.txt',WASM:'sky.wasm',horizons:'horizons.json',manifest:'ephemeris/manifest.json',week:'ephemeris/week-00.bin'};
for(const [k,file] of Object.entries(kinds)){
 for(const how of ['cut','half'])for(const times of [1,2,3]){await visit([{file,how,times}]);let s=await settle(started);if(k==='Gaia')for(let i=0;i<150&&!(asked['dr4/points19.txt']&&asked[file]===times+1);i++)await b.sleep(40);await b.sleep(400);s=await look();need(started(s)&&asked[file]===times+1&&(k!=='Gaia'||asked['dr4/points19.txt']===1),`${k} ${how} ${times}: asked ${asked[file]} ${JSON.stringify(s)}`)}
 for(const how of ['cut','half']){await visit([{file,how,times:4}]);let s=await settle(message);await b.sleep(400);s=await look();need(message(s)&&s.text.includes(file)&&/Could not load/.test(s.text)&&asked[file]===4,`${k} ${how} 4: asked ${asked[file]} ${JSON.stringify(s)}`);if(how==='cut')say(k,'lost four times:',s.text)}
 await visit([{file,how:'404',times:99}]);let s=await settle(message);await b.sleep(2300);s=await look();need(s.text.startsWith('Unavailable: '+file)&&asked[file]===1,`${k} 404: asked ${asked[file]} ${JSON.stringify(s)}`);
 if(/ephemeris/.test(file)){await visit([{file,how:'damaged',times:99}]);s=await settle(message);await b.sleep(2300);s=await look();need(/damaged/.test(s.text)&&asked[file]===1,`${k} damaged: asked ${asked[file]} ${JSON.stringify(s)}`);say(k,'damaged:',s.text)}
}
// 2. a week on demand, and the message of the clock while the catalog is tried again
const date=v=>b.run(`{const e=document.getElementById('date');e.value='${v}';e.dispatchEvent(new Event('change'))}`);
for(const times of [1,3]){await visit([]);await settle(started);await b.sleep(600);rule=[{file:'ephemeris/week-08.bin',how:'half',times}];await date('2027-02-25');const s=await settle(s=>!s.on&&s.date==='2027-02-25');need(!s.on&&s.date==='2027-02-25'&&asked['ephemeris/week-08.bin']===times+1,'week 8 half '+times+JSON.stringify(s))}
for(const times of [3,4]){await visit([{file:'dr4/points19.txt',how:'cut',times},{file:'ephemeris/week-05.bin',how:'404',times:1}]);await settle(s=>/km/.test(s.ruler)&&s.on===false,3000);await date('2027-02-04');let hid=0,seen=0;await settle(s=>/^No data for 2 Feb/.test(s.text),3000);const t=Date.now();while(Date.now()-t<4000){const s=await look();seen++;if(!/^No data for 2 Feb 2027/.test(s.text))hid++;await b.sleep(40)}need(seen>20&&hid===0&&asked['dr4/points19.txt']===4,`clock message hidden ${hid} of ${seen}, catalog asked ${asked['dr4/points19.txt']}`);await date('2026-12-30');await b.sleep(400);const s=await look();need(times===3?!s.on:/Could not load dr4\/points19/.test(s.text),'after recovery '+JSON.stringify(s))}
// 3. scripts and the style
const pages=()=>asked['index.html'];
for(const file of ['explorer.js','load.js','renderer.js','sha256.js','explorer.css']){
 for(const times of [1,3]){await visit([{file,how:'cut',times}]);let s,t0=Date.now();do{await b.sleep(900);s=await settle(started,12000)}while(pages()<times+1&&Date.now()-t0<9000);await b.sleep(900);s=await look();need(started(s)&&pages()>=1&&pages()<=times+1&&asked[file]===times+1,`${file} cut ${times}: pages ${pages()}, asked ${asked[file]} ${JSON.stringify(s)}`)}
 for(const again of ['first','by hand']){await visit([{file,how:'cut',times:999}]);await settle(message,12000);await b.sleep(2500);const s=await look();need(message(s)&&pages()===4&&s.text.includes(file.replace('explorer.css','explorer.css')),`${file} cut always, ${again}: pages ${pages()} ${JSON.stringify(s)}`);if(again==='first')say(file,'always lost:',s.text)}
 await visit([{file,how:'404',times:999}]);await settle(message);await b.sleep(2300);const s=await look();need(message(s)&&pages()===1&&/Unavailable/.test(s.text)&&s.text.includes(file),`${file} 404: pages ${pages()} ${JSON.stringify(s)}`)}
// 4. storage of the tab: blocked, then full (it can be read but not written)
const blocked=await b.send('Page.addScriptToEvaluateOnNewDocument',{source:"Object.defineProperty(window,'sessionStorage',{get(){throw new DOMException('denied','SecurityError')}})"});
await visit([{file:'explorer.js',how:'cut',times:999}]);await settle(message);await b.sleep(3000);{const s=await look();need(message(s)&&pages()===1,`storage blocked: pages ${pages()} ${JSON.stringify(s)}`);say('storage blocked: pages',pages(),s.text)}
await b.send('Page.removeScriptToEvaluateOnNewDocument',{identifier:blocked.identifier});
await visit([]);await settle(started);const kb=await b.run("{sessionStorage.clear();let s='x'.repeat(1<<20);while(s.length){try{sessionStorage['fill'+s.length+'_'+sessionStorage.length]=s}catch{s=s.slice(s.length>>1||1)}}let e='';for(;;){try{sessionStorage.end=e+='x'}catch{break}}let free=0;try{sessionStorage.lost=1;free=1;delete sessionStorage.lost}catch{}if(free)throw Error('storage still has room');let t=0;for(const k of Object.keys(sessionStorage))t+=k.length+sessionStorage[k].length;t>>10}");
await visit([{file:'explorer.js',how:'cut',times:999}]);await b.sleep(15000);{const p=pages(),s=await look();await b.sleep(5000);say(`storage full (${kb} K characters): ${p} pages in 15 s, ${pages()} in 20 s; ${s.text}`);need(pages()===1&&message(s),'storage full: the page reloads without end')}
rule=[];await b.sleep(1500);await b.run('sessionStorage.clear()').catch(()=>{});
// 5. a connection that stalls: what does the user see?
for(const file of ['maps/2k_mars.jpg','ephemeris/week-00.bin','dr4/points3.txt','explorer.js','explorer.css']){await visit([{file,how:'stall',times:9}]);const s=await settle(message,90000);say('stalled',file,JSON.stringify(s));need(message(s),'stalled '+file)}
const none=await b.send('Page.addScriptToEvaluateOnNewDocument',{source:"delete PerformanceResourceTiming.prototype.responseStatus"});
for(const file of ['explorer.js','explorer.css','renderer.js']){await visit([{file,how:'404',times:999}]);const s=await settle(message,16000);need(message(s)&&pages()===1&&/Could not load|Unavailable/.test(s.text),'404 without responseStatus '+file+' '+pages()+' '+s.text)}
await b.send('Page.removeScriptToEvaluateOnNewDocument',{identifier:none.identifier});
await b.close();
// 6. pixels given to the GPU, SS-09 v2 against the candidate
const pixels=async dir=>{root=dir;rule=[];const c=await open({scale:2,width:1280,height:900,dir:T});await c.send('Page.addScriptToEvaluateOnNewDocument',{source:`window.tex=[];const P=WebGL2RenderingContext.prototype,t0=P.texImage2D;P.texImage2D=function(...a){t0.apply(this,a);if(a.length!==6)return;const w=a[5].width,h=a[5].height,o=new Uint8Array(4*w*h),t=this.getParameter(this.TEXTURE_BINDING_2D),k=this.getParameter(this.FRAMEBUFFER_BINDING),f=this.createFramebuffer();this.bindFramebuffer(this.FRAMEBUFFER,f);this.framebufferTexture2D(this.FRAMEBUFFER,this.COLOR_ATTACHMENT0,this.TEXTURE_2D,t,0);this.readPixels(0,0,w,h,this.RGBA,this.UNSIGNED_BYTE,o);this.bindFramebuffer(this.FRAMEBUFFER,k);tex.push(crypto.subtle.digest('SHA-256',o).then(d=>w+'x'+h+' '+[...new Uint8Array(d)].map(x=>x.toString(16).padStart(2,'0')).join('')))}`});
 await c.send('Page.navigate',{url});for(let i=0;i<400&&!(await c.run("document.getElementById('status')?.hidden").catch(()=>0));i++)await c.sleep(50);const v=await c.run('Promise.all(tex)');await c.close();return v.sort()};
{const x=await pixels(old),y=await pixels(pub);const u=new Set(x),w=new Set(y);need(w.size>=14&&u.size===w.size&&[...u].every(k=>w.has(k)),`pixels SS-09 v2 ${x.length}/${u.size}, candidate ${y.length}/${w.size}`);say(`textures: SS-09 v2 ${x.length} uploads, ${u.size} different; candidate ${y.length} uploads, ${w.size} different; same pixels ${[...u].filter(k=>w.has(k)).length}`)}
say('checks',n,bad?'RESULT FAIL '+bad:'RESULT PASS');fs.writeFileSync(out+'/drops.txt',L.join('\n')+'\n');process.exit(0);
