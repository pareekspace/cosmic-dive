// node extra.mjs <temp> <out> gl|stall|frames   Closes review findings 1 to 3. The candidate is unchanged. Run frames alone.
import {writeFileSync,readFileSync,existsSync} from 'node:fs';import http from 'node:http';import {start,log} from './app.mjs';import {open} from './cdp.mjs';
const [T,out,mode]=process.argv.slice(2),{say,need,end}=log();
const clean=async(b,name)=>{const e=await b.run('S.errors.length+S.gl.getError()+ +S.gl.isContextLost()'),x=b.log.filter(l=>!/favicon/.test(l));say(name,'GL errors',e,'console',JSON.stringify(x));need(!e,name+' GL');need(!x.length,name+' console');await b.close()};
if(mode==='gl'){
 // Every draw is checked: S.watch reads gl.getError() after each.
 let b=await start(T);await b.run('S.watch=true');await b.set('speed','86400');await b.click('play');await b.until("document.getElementById('play').textContent.startsWith('Replay')",240000);say('13 weeks played to',await b.date());need(await b.date()==='2027-03-29 24:00:00','end');await clean(b,'13 weeks');
 for(const kind of ['missing','truncated','altered','late']){
  b=await start(T,{before:`{const F=window.fetch.bind(window);window.fault='${kind}';window.fetch=async(u,o)=>{if(!fault||!String(u).endsWith('week-01.bin'))return F(u,o);if(fault==='missing')return new Response('',{status:404});if(fault==='late'){await new Promise(r=>window.release=r);return F(u,o)}const a=new Uint8Array(await (await F(u,o)).arrayBuffer());if(fault==='truncated')return new Response(a.slice(0,a.length>>1));a[5000]^=1;return new Response(a)}}`});
  await b.run('S.watch=true');await b.set('speed','86400');await b.click('play');await b.until("!document.getElementById('status').hidden");await b.sleep(500);
  if(kind==='late')await b.run('fault=null;release()');else{await b.run('fault=null');await b.click('play')}
  await b.until("document.getElementById('date').value>='2027-01-06'");await clean(b,kind);
 }
}
if(mode==='stall'){
 // A real server. slow: one map arrives in pieces for longer than the 10 s limit. stuck: one map stops half way, for good.
 let slow=null,stuck=null,dripEnd=0;const types={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',wasm:'application/wasm',png:'image/png',jpg:'image/jpeg'};
 const server=http.createServer((q,r)=>{const f=decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/,'/index.html').slice(1);if(!existsSync('public/'+f)){r.writeHead(404);return r.end()}
  const a=readFileSync('public/'+f);r.writeHead(200,{'Content-Type':types[f.split('.').pop()]??'application/octet-stream','Content-Length':a.length,'Cache-Control':'no-store'});
  if(f===stuck)return r.write(a.subarray(0,a.length>>1));
  if(f===slow){let i=0;const n=16,t=setInterval(()=>{r.write(a.subarray(Math.floor(a.length*i/n),Math.floor(a.length*(i+1)/n)));if(++i===n){clearInterval(t);r.end();dripEnd=Date.now()}},1000);return}
  r.end(a)});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}/`;delete process.env.TEST_PORT;
 const look="(()=>{const e=document.getElementById('status');return {on:!e.hidden,text:e.textContent,km:/km/.test(document.querySelector('#ruler span').textContent)}})()";
 for(const [name,a,c] of [['slow file alone','maps/2k_mars.jpg',null],['stuck file beside a slow one','maps/2k_mars.jpg','maps/2k_moon.jpg'],['stuck file alone',null,'maps/2k_moon.jpg']]){
  slow=a;stuck=c;dripEnd=0;const b=await open({scale:2,width:1280,height:800,dir:T}),t=Date.now();await b.send('Page.navigate',{url});let s;
  while(Date.now()-t<60000){s=await b.run(look).catch(()=>null);if(s&&(!s.on&&s.km||s.on&&!/^Loading/.test(s.text)))break;await b.sleep(50)}
  const took=(Date.now()-t)/1000,after=dripEnd?(Date.now()-dripEnd)/1000:null;say(name+':',took.toFixed(1),'s,',s.on?s.text:'started',after===null?'':`${after.toFixed(1)} s after the slow file ended`);
  if(!c)need(!s.on&&took>14,name+' did not start late');
  else{need(/^Timed out loading maps\/2k_moon\.jpg/.test(s.text),name+' message');const wait=a?after:took;need(wait>9&&wait<14,name+' waited '+wait)}
  await b.close()}
}
if(mode==='frames')for(let k=1;k<=3;k++){
 const q=(v,p)=>[...v].sort((a,b)=>a-b)[Math.ceil(p*v.length)-1],b=await start(T,{gpu:true});await b.find('Saturn');await b.sleep(5500);
 for(const [name,speed,ms] of [['steady view, playing x600','600',10800],['week seams at x86400','86400',37000]]){
  await b.set('speed',speed);await b.run("S.frames=[];S.gpu=[];S.on=true;window.marks=[];window.week=null;S.each=()=>{const w=Math.floor((Date.parse(document.getElementById('date').value)-Date.UTC(2026,11,29))/6048e5);if(week!==null&&w!==week)marks.push(S.frames.length);week=w}");
  await b.click('play');await b.sleep(ms);await b.click('play');const r=await b.run('S.on=false,S.each=null,({f:S.frames,m:marks,g:S.gpu})');
  // At seams: the 30 frames before and after each change of week.
  const f=r.m.length?r.f.filter((_,i)=>r.m.some(m=>Math.abs(i-m)<=30)):r.f,i=f.map(x=>x[0]),s=f.map(x=>x[1]),z=v=>v.toFixed(2);
  need(f.length>=(speed==='600'?600:240),name+' frames '+f.length);if(speed!=='600')need(r.m.length>=4,'seams '+r.m.length);
  say(`run ${k}, ${name}: ${f.length} frames${r.m.length?' around '+r.m.length+' seams':''} | interval ms p95 ${z(q(i,.95))} p99 ${z(q(i,.99))} max ${z(q(i,1))} | script ms p95 ${z(q(s,.95))} max ${z(q(s,1))} | GPU ms, whole part, p95 ${z(q(r.g,.95))} max ${z(q(r.g,1))}`);
  need(q(i,.95)<=20&&q(i,1)<=100,name+' over the limit')}
 await b.close();
}
writeFileSync(`${out}/extra-${mode}.txt`,end());process.exit(0);
