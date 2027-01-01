// Tester harness: new/ = candidate public, old/ = pre-SS-03 public, both on a controlled clock.
const mulT=(m,v)=>[0,1,2].map(i=>m[i]*v[0]+m[3+i]*v[1]+m[6+i]*v[2]);
const rad=Math.PI/180,dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const mul=(m,v)=>[0,1,2].map(i=>m[3*i]*v[0]+m[3*i+1]*v[1]+m[3*i+2]*v[2]);
const save=(n,o)=>fetch('/save/'+n,{method:'POST',body:typeof o==='string'?o:JSON.stringify(o,null,1)});
const hash=a=>{let h=2166136261;const u=new Uint32Array(a.buffer);for(let i=0;i<u.length;i++){h=Math.imul(h^u[i],16777619)}return (h>>>0).toString(16)};
async function open(dir,{w=1024,h=768,pre=''}={}){
 const f=document.createElement('iframe');f.style.cssText=`width:${w}px;height:${h}px;border:0`;document.body.append(f);
 const html=await (await fetch(`/${dir}/index.html`)).text();
 f.srcdoc=html.replace('<head>',`<head><base href="/${dir}/"><script>window.now=0;performance.now=()=>now;window.requestAnimationFrame=c=>{window.nextFrame=c};window.errs=[];addEventListener('error',e=>errs.push(e.message));addEventListener('unhandledrejection',e=>errs.push(String(e.reason)));${pre}<\/script>`);
 await new Promise(r=>f.onload=r);const W=f.contentWindow,d=W.document,$=x=>d.getElementById(x);
 for(let i=0;!W.nextFrame&&i<100;i++)await new Promise(r=>setTimeout(r,50));
 const e={f,w:W,d,$,ok:!!W.nextFrame};if(!e.ok)return e;
 const gl=e.gl=$('space').getContext('webgl2'),draw=gl.drawArrays.bind(gl);e.draws=[];
 const cache=new Map();
 gl.drawArrays=(...a)=>{const p=gl.getParameter(gl.CURRENT_PROGRAM);
  if(!cache.has(p))cache.set(p,Object.fromEntries(['center','light','kind','basis','origin','focal','oriented','orientation','spin'].map(n=>[n,gl.getUniformLocation(p,n)])));
  const L=cache.get(p);
  if(L.center){const o={};for(const n in L)if(L[n]){const v=gl.getUniform(p,L[n]);o[n]=v.length?[...v]:v}
   if(o.orientation){const m=o.orientation;o.M=[m[0],m[3],m[6],m[1],m[4],m[7],m[2],m[5],m[8]]}e.draws.push(o)}
  draw(...a)};
 e.tick=(ms=100,n=1)=>{while(n--){e.draws=[];W.now+=ms;W.nextFrame(W.now)}const g=gl.getError();if(g)throw Error('GL '+g)};
 e.redraw=()=>{W.dispatchEvent(new W.Event('resize'));e.tick(0);return e.draws};
 e.scrub=t=>{$('elapsed').value=t;$('elapsed').dispatchEvent(new W.Event('input'));e.tick()};
 e.go=n=>{$('search').value=n;$('search').dispatchEvent(new W.Event('input'));[...$('results').children].find(b=>b.textContent===n).click();e.tick(5000,2);e.tick(100,40);if($('title').textContent!==n)throw Error('go '+n)};
 e.key=(k,n=40)=>{d.dispatchEvent(new W.KeyboardEvent('keydown',{key:k}));e.tick(100,n)};
 e.pixels=()=>{e.redraw();const p=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4);gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,p);return p};
 e.face=v=>{for(let i=0;i<120;i++){const [x,y,z]=e.redraw().at(-1).basis.slice(6).map(k=>-k);const a=Math.atan2(v[1],v[0])-Math.atan2(y,x),yaw=Math.atan2(Math.sin(a),Math.cos(a)),p=Math.asin(v[2])-Math.asin(z);
   if(Math.abs(yaw)>.08)e.key(yaw>0?'ArrowRight':'ArrowLeft');else if(Math.abs(p)>.065)e.key(p>0?'ArrowUp':'ArrowDown');else return}throw Error('face')};
 for(let i=0;i<100&&!$('status').hidden;i++)await new Promise(r=>setTimeout(r,50));
 e.tick(100,30);return e;
}
const maps={};
async function map(f){if(maps[f])return maps[f];const i=new Image();i.src='/new/maps/'+f;await i.decode();const W=f[0]==='8'?4096:2048,c=document.createElement('canvas');c.width=W;c.height=W/2;const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(i,0,0,W,W/2);
 return maps[f]={W,H:W/2,d:g.getImageData(0,0,W,W/2).data}}
function tex(m,lat,lon,c){const x=(lon/360+.5)*m.W-.5,y=Math.min(m.H-1.001,Math.max(0,(.5-lat/180)*m.H-.5)),i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,g=(a,b)=>m.d[4*(b*m.W+(a%m.W+m.W)%m.W)+c]/255;
 return (1-v)*((1-u)*g(i,j)+u*g(i+1,j))+v*((1-u)*g(i,j+1)+u*g(i+1,j+1))}
const pow55=x=>Math.pow(Math.max(0,x),.55);
function model(k,M,n,la,lo,light){ // green channel
 const c=dot(n,light);if(!k.earth)return tex(M.day,la,lo,1)*(.055+1.22*pow55(c));
 const cl=tex(M.cloud,la,lo,0),a=tex(M.day,la,lo,1)*1.05;return ((1-cl*.94)*a+cl*.94)*(.042+1.3*pow55(c));
}
// Offset (deg E,N) between rendered pixels and the map as placed by the supplied axes A
async function offset(e,name,A){
 const px=e.pixels(),u=e.draws.filter(o=>o.oriented).at(-1),W=e.gl.drawingBufferWidth,H=e.gl.drawingBufferHeight,earth=name==='Earth';
 const M={day:await map(earth?'8k_earth_daymap.jpg':name==='Moon'?'2k_moon.jpg':'2k_mars.jpg'),cloud:earth&&await map('2k_earth_clouds.jpg')};
 const R=u.focal/Math.sqrt(u.center[2]**2-1),pts=[],st=Math.max(2,Math.round(R/90));
 for(let y=Math.max(1,Math.ceil(u.origin[1]-R*.75));y<Math.min(H-1,u.origin[1]+R*.75);y+=st)for(let x=Math.max(1,Math.ceil(u.origin[0]-R*.75));x<Math.min(W-1,u.origin[0]+R*.75);x+=st){
  const r=[x+.5-u.origin[0],y+.5-u.origin[1],u.focal],L=Math.hypot(...r);r.forEach((_,i)=>r[i]/=L);
  const t=dot(r,u.center),pp=r.map((v,i)=>t*v-u.center[i]),d2=dot(pp,pp);if(d2>.45)continue;
  const q=pp.map((v,i)=>v-r[i]*Math.sqrt(1-d2)),n=[0,1,2].map(i=>u.basis[i]*q[0]+u.basis[3+i]*q[1]+u.basis[6+i]*q[2]);
  if(dot(n,u.light)<.3)continue;
  const b=mul(A,n);pts.push({n,la:Math.asin(b[2])/rad,lo:Math.atan2(b[1],b[0])/rad,p:px[4*(y*W+x)+1]/255});
 }
 const k={earth};let E=0,N=0,score;
 for(let it=0;it<14;it++){
  const S=[...Array(4)].map(()=>Array(5).fill(0));let sx=0,sy=0,xx=0,yy=0,xy=0,nn=0;const h=it<5?.4:.1;
  for(const o of pts){if(Math.abs(o.la)>75||o.p>.98)continue;const cl=Math.cos(o.la*rad),f=(a,b)=>model(k,M,o.n,o.la+b,o.lo+a/cl,u.light),m=f(E,N);
   const J=[(f(E+h,N)-f(E-h,N))/2/h,(f(E,N+h)-f(E,N-h))/2/h,m,1];for(let i=0;i<4;i++){for(let j=0;j<4;j++)S[i][j]+=J[i]*J[j];S[i][4]+=J[i]*o.p}
   sx+=m;sy+=o.p;xx+=m*m;yy+=o.p*o.p;xy+=m*o.p;nn++}
  score=(xy-sx*sy/nn)/Math.sqrt((xx-sx*sx/nn)*(yy-sy*sy/nn));
  for(let i=0;i<4;i++){const p=S[i][i];for(let j=i;j<5;j++)S[i][j]/=p;for(let r=0;r<4;r++)if(r!==i){const g=S[r][i];for(let j=i;j<5;j++)S[r][j]-=g*S[i][j]}}
  E+=Math.max(-.5,Math.min(.5,S[0][4]/S[2][4]));N+=Math.max(-.5,Math.min(.5,S[1][4]/S[2][4]));
 }
 return {E:+E.toFixed(4),N:+N.toFixed(4),score:+score.toFixed(4),n:pts.length};
}
