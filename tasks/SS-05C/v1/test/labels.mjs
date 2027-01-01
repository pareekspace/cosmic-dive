// node labels.mjs <temp> <out>: controlled clock. (1) shown markers without a label, and labels cut by the right edge, at three sizes;
// (2) draw order of each moon's disk against Saturn and its ring, by own ray geometry, at many cameras;
// (3) markers of moons seen through the ring: visible and pickable.
import {writeFileSync,readFileSync} from 'node:fs';import {open} from './cdp.mjs';
const [T,out]=process.argv.slice(2);const L=[];const say=(...x)=>{L.push(x.join(' '));console.log(...x)};let bad=0;const need=(ok,m)=>{if(!ok){bad++;say('FAIL',m)}return ok};
const J=f=>JSON.parse(readFileSync(new URL('../../../../public/'+f,import.meta.url)));
const G={Saturn:J('satellites-699.json'),Jupiter:J('satellites-599.json'),Uranus:J('satellites-799.json'),Neptune:J('satellites-899.json')};
for(const [w,h] of [[960,640],[375,812],[1024,768],[1440,900]]){
 const b=await open({scale:2,width:w,height:h,dir:T});await b.send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:2,mobile:false});
 await b.send('Page.addScriptToEvaluateOnNewDocument',{source:`window.now=0;performance.now=()=>now;window.requestAnimationFrame=c=>{window.nextFrame=c};window.S=[];const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(...a){const c=g.apply(this,a);if(c&&a[0]==='webgl2'&&!c.seen){c.seen=1;window.gl=c;const f=c.drawArrays.bind(c);c.drawArrays=(...v)=>{const p=c.getParameter(c.CURRENT_PROGRAM),l=c.getUniformLocation(p,'center');if(l)S.push([c.getUniform(p,c.getUniformLocation(p,'kind')),...c.getUniform(p,l),...c.getUniform(p,c.getUniformLocation(p,'basis')),...c.getUniform(p,c.getUniformLocation(p,'origin')),c.getUniform(p,c.getUniformLocation(p,'focal'))]);f(...v)}}return c};
 window.tick=(ms=100,n=1)=>{while(n--){S.length=0;now+=ms;nextFrame(now)}if(gl.getError()||gl.isContextLost())throw Error('GL')};
 window.redraw=()=>{window.dispatchEvent(new Event('resize'));tick(0)};
 window.key=k=>document.dispatchEvent(new KeyboardEvent('keydown',{key:k}));
 window.go=n=>{const s=document.getElementById('search');s.value=n;s.dispatchEvent(new Event('input'));document.getElementById('results').firstElementChild.click();tick(5000,2);tick(100,40)};
 window.scrub=t=>{const e=document.getElementById('elapsed');e.value=t;e.dispatchEvent(new Event('input'));tick()};
 window.look=()=>({rings:[...document.querySelectorAll('#paths circle')].filter(r=>r.style.display!=='none').map(r=>[+r.dataset.id,+r.getAttribute('cx'),+r.getAttribute('cy')]),labels:[...document.querySelectorAll('#labels button')].filter(x=>!x.hidden).map(x=>{const r=x.getBoundingClientRect();return [x.textContent,r.left,r.top,r.right,r.bottom]}),nums:(document.getElementById('paths').firstElementChild.getAttribute('d')||'').match(/-?[0-9.]+/g)?.length??0});`});
 await b.send('Page.navigate',{url:'http://127.0.0.1:8765/'});for(let i=0;i<400;i++){if(await b.run("!!window.nextFrame&&document.getElementById('status').hidden").catch(()=>false))break;await b.sleep(80)}await b.sleep(800);
 for(const host of ['Uranus','Neptune','Saturn','Jupiter']){const ids=new Map(G[host].tracks.map(t=>[t.id,t.name]));
  await b.run(`scrub(0);go('${host}')`);
  const res=await b.run(`(()=>{const o=[];for(let i=0;i<60&&look().nums!==${290*ids.size};i++){key('-');tick(100,25)}
   for(const more of [0,2]){for(let i=0;i<more;i++){key('-');tick(100,25)}if(look().nums!==${290*ids.size})break;for(let yaw=0;yaw<3;yaw++){if(yaw){for(let k=0;k<14;k++)key('ArrowRight');for(let k=0;k<4;k++)key('ArrowUp');tick(100,40)}for(let t=0;t<=86400;t+=1800){scrub(t);o.push([more,yaw,t,look()])}}}return o})()`);
  let shown=0,far=[],none=[],cut={},outside=0;
  for(const [more,yaw,t,s] of res)for(const [id,x,y] of s.rings){if(x<0||x>w){outside++;continue}if(y<88||y>h-142)continue;shown++;const l=s.labels.find(l=>l[0]===ids.get(id));if(l&&Math.abs(l[1]-x+9)>.2)far.push([l[0],t,l[1]-x+9]);if(!l)none.push([ids.get(id),more,yaw,t,Math.round(x),Math.round(y)]);else if(l[3]-6>w)cut[l[0]]=(cut[l[0]]??0)+1}
  say(`${w}x${h} ${host}: ${res.length} views, ${shown} markers on screen and clear of header/footer, ${none.length} without a label, of these ${none.filter(n=>n[4]<=20||n[4]>=w-120).length} within 20/120 px of an edge; off screen ${outside}; label text cut by the right edge`,JSON.stringify(cut));
  need(!far.length,'label not in its marker column '+JSON.stringify(far.slice(0,4)));need(!none.length||none.every(n=>n[4]<=20||n[4]>=w-120||w<500),host+' markers without label '+w);
  if(none.length)say('   first:',JSON.stringify(none.slice(0,6)),'per moon',JSON.stringify(none.reduce((a,n)=>(a[n[0]]=(a[n[0]]??0)+1,a),{})));
 }
 if(w===1440){
  // Draw order. Sphere uniforms are in body radii; undo with the radii. Painter order = call order.
  const cam=await b.run(`(()=>{const o=[];for(const t of [0,21600,43200,64800,86400]){scrub(t);for(const n of ['Saturn',${G.Saturn.tracks.map(t=>`'${t.name}'`)}]){go(n);for(let z=0;z<(n==='Saturn'?6:3);z++){for(let p=0;p<7;p++){redraw();o.push([n,t,z,p,S.map(s=>[...s]),look().rings]);key(p<6?'ArrowRight':'ArrowUp');key('ArrowRight');key('ArrowRight');tick(100,30)}for(let k=0;k<6;k++)key('-');tick(100,30)}}}return o})()`);
  const pole=[.0855,.0732,.99365],pn=Math.hypot(...pole),P=pole.map(v=>v/pn),dot=(a,c)=>a[0]*c[0]+a[1]*c[1]+a[2]*c[2];let pairs=0,over=0,wrong=[],thru=0;
  const R=G.Saturn.tracks.map(t=>[t.id,t.name,Math.cbrt(t.axesKm[0]*t.axesKm[1]*t.axesKm[2])]);
  const through=[];for(const [n,t,z,p,sp,rings] of cam){const si=sp.findIndex(s=>s[0]===3);if(si<0)continue;const s=sp[si],B=s.slice(4,13),C=[s[1],s[2],s[3]].map(v=>v*58232);
   const toI=v=>[0,1,2].map(k=>B[k]*v[0]+B[3+k]*v[1]+B[6+k]*v[2]);
   sp.forEach((m,mi)=>{if(m[0]!==0)return;
    // identify the moon by its known offset from Saturn
    const k=Math.round(t/600);let hit=null;for(const [id,name,r] of R){const c=[m[1],m[2],m[3]].map(v=>v*r),off=toI(c.map((v,i)=>v-C[i])),tr=G.Saturn.tracks.find(q=>q.id===id).states[k];if(Math.hypot(...off.map((v,i)=>v-tr[i]))<3000){hit=[name,r,c];break}}if(!hit)return;const [name,r,c]=hit;
    // sample rays across the moon's disk
    const len=Math.hypot(...c),ax=c.map(v=>v/len),u0=Math.abs(ax[0])<.9?[1,0,0]:[0,1,0],u=(()=>{const v=[u0[1]*ax[2]-u0[2]*ax[1],u0[2]*ax[0]-u0[0]*ax[2],u0[0]*ax[1]-u0[1]*ax[0]],l=Math.hypot(...v);return v.map(q=>q/l)})(),v2=[ax[1]*u[2]-ax[2]*u[1],ax[2]*u[0]-ax[0]*u[2],ax[0]*u[1]-ax[1]*u[0]];
    for(const [a,e] of [[0,0],[.8,0],[-.8,0],[0,.8],[0,-.8]]){const d0=c.map((q,i)=>q+r*(a*u[i]+e*v2[i])),dl=Math.hypot(...d0),d=d0.map(q=>q/dl);
     const cr=(cc,rr)=>{const b0=dot(cc,d),h2=dot(cc,cc)-b0*b0;return h2>rr*rr||b0<0?null:b0-Math.sqrt(rr*rr-h2)};
     const tm=cr(c,r),ts=cr(C,58232);if(tm===null)continue;const PV=[0,1,2].map(i=>B[3*i]*P[0]+B[3*i+1]*P[1]+B[3*i+2]*P[2]),tr=dot(C,PV)/dot(d,PV),rho=Math.hypot(...d.map((q,i)=>q*tr-C[i]))/58232,ringHere=tr>0&&rho>1.15&&rho<2.36&&(ts===null||tr<ts);
     if(ts===null&&!ringHere)continue;pairs++;const front=ringHere?tr:ts,moonFront=tm<front,drawnAfter=mi>si;if(ringHere&&!moonFront){thru++;if(a===0&&e===0)through.push([n,t,z,p,name,rings.find(r=>r[0]===G.Saturn.tracks.find(q=>q.name===name).id),dl])}if(moonFront!==drawnAfter)wrong.push([name,n,t,z,p,ringHere?'ring':'disk',Math.round(tm),Math.round(front)])}})}
  const uniq=[...new Set(wrong.map(x=>x.slice(0,6).join('/')))];say(`draw order: ${cam.length} cameras, ${pairs} rays where a moon's disk meets Saturn or its ring, ${thru} of them with the moon behind the ring; wrong order ${wrong.length}`,JSON.stringify(uniq.slice(0,8)));need(!wrong.length&&thru>0,'draw order');
  // Centers seen through the ring: the disk must have a marker or be large enough to pick, and a real pick must reach it.
  const small=through.filter(q=>q[5]);say(`centers behind the ring: ${through.length}, with a marker ${small.length}:`,JSON.stringify(small.reduce((a,q)=>(a[q[4]]=(a[q[4]]??0)+1,a),{})),'without:',JSON.stringify(through.filter(q=>!q[5]).slice(0,5).map(q=>q.slice(0,5))));
  const done=[];for(const q of small){if(done.includes(q[4]))continue;const [n,t,z,p,name,r]=q;if(r[1]<0||r[1]>w||r[2]<0||r[2]>h)continue;
   await b.run(`scrub(${t});go('${n}');for(let z=0;z<${z};z++){for(let p=0;p<7;p++){key(p<6?'ArrowRight':'ArrowUp');key('ArrowRight');key('ArrowRight');tick(100,30)}for(let k=0;k<6;k++)key('-');tick(100,30)}for(let p=0;p<${p};p++){key(p<6?'ArrowRight':'ArrowUp');key('ArrowRight');key('ArrowRight');tick(100,30)}`);
   const now=(await b.run('look().rings')).find(x=>x[0]===r[0]);if(!now||Math.hypot(now[1]-r[1],now[2]-r[2])>30){say('  replay differs',name);continue}
   writeFileSync(out+'/moon-behind-ring.jpg',await b.shot());await b.run(`document.getElementById('space').dispatchEvent(new PointerEvent('pointerup',{clientX:${now[1]},clientY:${now[2]}}));tick(5000,2)`);const title=await b.run("document.getElementById('title').textContent");need(title===name,'pick through ring '+name+' got '+title);done.push(name)}
  say('picked through the ring:',done.join());need(done.length>0,'no pick through the ring');
 }
 await b.close();
}
say(bad?'RESULT FAIL '+bad:'RESULT PASS');writeFileSync(out+'/labels.txt',L.join('\n')+'\n');process.exit(0);
