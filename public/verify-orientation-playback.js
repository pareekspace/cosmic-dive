// The real explorer on a controlled clock. Reference axes come from separate
// Horizons queries, so the texture test does not reuse the viewer's matrices.
import {openWeek,mathOf,json,dot,arcsec,clockIn,check,DURATION} from './verify-tools.js?v=week1';

const report=document.querySelector('pre');
const rad=Math.PI/180;
const transpose=m=>[0,3,6,1,4,7,2,5,8].map(k=>m[k]);
const site=(lat,lon)=>[Math.cos(lat*rad)*Math.cos(lon*rad),Math.cos(lat*rad)*Math.sin(lon*rad),Math.sin(lat*rad)];
const separation=(a,b)=>2*Math.asin(Math.hypot(...a.map((x,k)=>x-b[k]))/2)/rad;
const toICRF=(axes,v)=>[0,1,2].map(k=>axes[k]*v[0]+axes[3+k]*v[1]+axes[6+k]*v[2]);

// still: the same page with sky_orientation held at the identity.
// displaced: every map is shifted 2 degrees east before upload, Mercury's 2.6 because
// Hokusai is at 58 degrees north, where 2 degrees of longitude are only 1.06 on the sphere.
// seam: map lookups use automatic gradients, which draw a line at the map edge.
async function open(id,{still,displaced,seam}={}){
 const html=await (await fetch('index.html',{cache:'no-store'})).text();
 const frame=document.getElementById(id);
 frame.srcdoc=html.replace('<head>',`<head><script>
  window.now=0;
  performance.now=()=>now;
  window.requestAnimationFrame=callback=>{window.nextFrame=callback};
  ${still?`const load=WebAssembly.instantiateStreaming.bind(WebAssembly);
  WebAssembly.instantiateStreaming=async(...a)=>({instance:{exports:{...(await load(...a)).instance.exports,sky_orientation:(...v)=>+(v[9]%4===0)}}});`:''}
  ${displaced?`const upload=WebGL2RenderingContext.prototype.texImage2D;
  WebGL2RenderingContext.prototype.texImage2D=function(...a){
   const image=a.at(-1),shift=image.width/360*(image.src?.includes('mercury')?2.6:2);
   if(image.width===2*image.height){
    const c=document.createElement('canvas'),g=c.getContext('2d');c.width=image.width;c.height=image.height;
    g.drawImage(image,shift,0);g.drawImage(image,shift-image.width,0);a[a.length-1]=c;
   }
   return upload.apply(this,a);
  };`:''}
  ${seam?`const source=WebGL2RenderingContext.prototype.shaderSource;
  WebGL2RenderingContext.prototype.shaderSource=function(s,text){return source.call(this,s,text.replace('oriented?textureGrad(map,p,dx,dy):texture(map,p)','texture(map,p)'))};`:''}
 </script>`);
 await new Promise(resolve=>frame.onload=resolve);
 const w=frame.contentWindow,d=w.document,$=x=>d.getElementById(x);
 for(let i=0;!w.nextFrame&&i<600;i++)await new Promise(r=>setTimeout(r,50));
 check(w.nextFrame,'Startup: '+$('status').textContent);
 const gl=$('space').getContext('webgl2'),draw=gl.drawArrays.bind(gl);
 // Read back the uniforms the GPU holds at each sphere draw.
 let spheres=[],stars=0;
 gl.drawArrays=(...a)=>{
  const p=gl.getParameter(gl.CURRENT_PROGRAM),get=n=>{const u=gl.getUniform(p,gl.getUniformLocation(p,n));return u.length?[...u]:u};
  if(a[0]===gl.POINTS)stars=a[2];
  if(gl.getUniformLocation(p,'center'))spheres.push({center:get('center'),light:get('light'),kind:get('kind'),basis:get('basis'),
   origin:get('origin'),focal:get('focal'),oriented:get('oriented'),matrix:transpose(get('orientation'))});
  draw(...a);
 };
 // Moves the picture by whole device pixels, to change which pixels share a 2 x 2 block.
 const place=gl.uniform2fv.bind(gl);
 gl.uniform2fv=(at,[x,y])=>place(at,[x+e.shift[0],y+e.shift[1]]); // The renderer sets only origin this way.
 const e={w,d,$,gl,shift:[0,0],
  tick(ms=100,n=1){
   while(n--){spheres=[];w.now+=ms;w.nextFrame(w.now)}
   check(!gl.isContextLost()&&gl.getError()===0,'WebGL error');
  },
  redraw(){w.dispatchEvent(new w.Event('resize'));e.tick(0);return spheres},
  scrub(t){e.clock.scrub(t)},
  go(name){
   $('search').value=name;$('search').dispatchEvent(new w.Event('input'));
   check($('results').firstElementChild?.textContent===name,'Search '+name);
   $('results').firstElementChild.click();e.tick(5000,2);e.tick(100,20);
   check($('title').textContent===name,'Destination '+name);
  },
  press(key){d.dispatchEvent(new w.KeyboardEvent('keydown',{key}));e.tick(100,30)},
  // The body in focus is at the center of view. A moon in front of its planet is drawn after it.
  target(){
   const focused=e.redraw().filter(({center:[x,y,z]})=>Math.hypot(x,y)<1e-5*z);
   check(focused.length===1,'Spheres in focus: '+focused.length);
   return focused[0];
  }
 };
 e.clock=clockIn(w,()=>e.tick());
 e.tick();
 // Star labels appear once the catalog is drawn: wait for that, not a delay.
 for(let i=0;stars!==100000&&i<1200;i++){await new Promise(r=>setTimeout(r,50));e.redraw()}
 check(stars===100000,'Star catalog not drawn');
 return e;
}

// Zoom in and turn with the arrow keys until direction v (ICRF) faces the camera.
function face(e,v){
 const radius=u=>u.focal/Math.sqrt(u.center[2]**2-1);
 for(let i=0;i<30&&radius(e.target())<600;i++){e.$('plus').click();e.tick(100,30)}
 for(let i=0;i<80;i++){
  const [x,y,z]=e.target().basis.slice(6).map(k=>-k);
  const turn=Math.atan2(v[1],v[0])-Math.atan2(y,x),yaw=Math.atan2(Math.sin(turn),Math.cos(turn)),pitch=Math.asin(v[2])-Math.asin(z);
  if(Math.abs(yaw)>.08)e.press(yaw>0?'ArrowRight':'ArrowLeft');
  else if(Math.abs(pitch)>.065)e.press(pitch>0?'ArrowUp':'ArrowDown');
  else return;
 }
 throw Error('Camera did not reach the landmark');
}

function bilinear(pixels,width,x,y,c){
 const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,at=(a,b)=>pixels[4*(b*width+a)+c];
 return (1-v)*((1-u)*at(i,j)+u*at(i+1,j))+v*((1-u)*at(i,j+1)+u*at(i+1,j+1));
}

// Rendered pixels on a north-up grid around a published position, located
// only by the reference axes and the camera uniforms.
function crop(e,axes,lat,lon,half,step){
 const {center,basis,origin,focal,light,kind}=e.target(),{gl}=e,W=gl.drawingBufferWidth,H=gl.drawingBufferHeight;
 const pixels=new Uint8Array(W*H*4);
 gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
 const h=Math.round(half/step),n=2*h+1,data=new Float32Array(3*n*n),shade=new Float32Array(n*n);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const v=toICRF(axes,site(lat+(h-j)*step,lon+(i-h)*step/Math.cos(lat*rad)));
  const p=[0,1,2].map(k=>center[k]+dot(basis.slice(3*k,3*k+3),v));
  const x=origin[0]+focal*p[0]/p[2]-.5,y=origin[1]+focal*p[1]/p[2]-.5;
  check(x>0&&y>0&&x<W-1&&y<H-1,'Landmark off screen');
  for(let c=0;c<3;c++)data[3*(j*n+i)+c]=bilinear(pixels,W,x,y,c);
  // The renderer's sunlight, so that maps can be compared without it.
  const sun=Math.max(0,dot(v,light))**.55;
  shade[j*n+i]=kind===1?.042+1.3*sun:.055+1.22*sun;
 }
 return {lat,lon,h,n,step,data,shade};
}

// Extreme point of the largest land mass. Lit land has more green than blue;
// sea and cloud have more blue.
function cape({lat,lon,h,n,step,data},[east,north]){
 const land=k=>data[3*k+1]>data[3*k+2],seen=new Uint8Array(n*n);
 let mass=[];
 for(let k=0;k<n*n;k++){
  if(seen[k]||!land(k))continue;
  const queue=[k];seen[k]=1;
  for(let q=0;q<queue.length;q++){
   const c=queue[q],x=c%n;
   for(const next of [x?c-1:-1,x<n-1?c+1:-1,c-n,c+n])if(next>=0&&next<n*n&&!seen[next]&&land(next)){seen[next]=1;queue.push(next)}
  }
  if(queue.length>mass.length)mass=queue;
 }
 check(mass.length>n,'No land in crop');
 const reach=mass.map(k=>[(k%n-h)*step,(h-Math.floor(k/n))*step]);
 const far=Math.max(...reach.map(([x,y])=>x*east+y*north)),tip=reach.filter(([x,y])=>x*east+y*north>far-step/2);
 const mean=k=>tip.reduce((s,p)=>s+p[k],0)/tip.length;
 return separation(site(lat+mean(1),lon+mean(0)/Math.cos(lat*rad)),site(lat,lon));
}

async function pixelsOf(file,width){
 const image=new Image();image.src='maps/'+file;await image.decode();
 const c=document.createElement('canvas');c.width=width;c.height=width/2;
 const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(image,0,0,width,width/2);
 return {width,data:g.getImageData(0,0,width,width/2).data};
}

// Map-to-screen placement only: the offset (degrees) at which the crop best
// matches the same map file. It says nothing about the map's own alignment.
function register({lat,lon,h,n,step,data,shade},map,clouds,search){
 const texel=({width,data},a,b)=>[0,1,2].map(c=>bilinear(data,width,(b/360+.5)*width-.5,(.5-a/180)*width/2-.5,c)/255);
 const m=Math.round(search/step),size=n+2*m,source=new Float32Array(size*size);
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const a=lat+(h+m-j)*step,b=((lon+(i-h-m)*step/Math.cos(lat*rad))%360+540)%360-180;
  let c=texel(map,a,b);
  if(clouds){const k=.94*texel(clouds,a,b)[0];c=c.map((x,q)=>(1-k)*x*[.96,1.05,1.12][q]+k*[.98,1,1][q])}
  source[j*size+i]=c[0]+c[1]+c[2];
 }
 const seen=Float32Array.from({length:n*n},(_,k)=>(data[3*k]+data[3*k+1]+data[3*k+2])/shade[k]);
 let best={score:-1};
 for(let v=0;v<=2*m;v++)for(let u=0;u<=2*m;u++){
  let a=0,b=0,aa=0,bb=0,ab=0;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const x=seen[j*n+i],y=source[(j+v)*size+i+u];
   a+=x;b+=y;aa+=x*x;bb+=y*y;ab+=x*y;
  }
  const N=n*n,score=(ab-a*b/N)/Math.sqrt((aa-a*a/N)*(bb-b*b/N));
  if(score>best.score)best={score,offset:Math.hypot(u-m,v-m)*step};
 }
 return best;
}

function show({h,n,step,data},limit,text){
 const c=document.createElement('canvas'),image=new ImageData(n,n),peak=data.reduce((a,b)=>Math.max(a,b));
 c.width=c.height=n;
 for(let k=0;k<n*n;k++){for(let q=0;q<3;q++)image.data[4*k+q]=255*data[3*k+q]/peak;image.data[4*k+3]=255}
 const g=c.getContext('2d');g.putImageData(image,0,0);
 g.strokeStyle='#f0f';g.lineWidth=.6;g.beginPath();g.arc(h+.5,h+.5,limit/step,0,7);g.stroke();
 const figure=document.createElement('figure');figure.append(c,text);
 document.getElementById('crops').append(figure);
}

// Where a feature's stored picture lies in the rendered crop, in degrees east and
// north of the published position. The map file is not read.
function locate({n,h,step,data,shade},{picture,step_deg,size},search){
 const half=(size-1)/2,seen=(x,y)=>{
  const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,at=k=>(data[3*k]+data[3*k+1]+data[3*k+2])/shade[k],k=j*n+i;
  return (1-v)*((1-u)*at(k)+u*at(k+1))+v*((1-u)*at(k+n)+u*at(k+n+1));
 };
 const match=(east,north)=>{
  let a=0,b=0,aa=0,bb=0,ab=0;
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
   const x=seen(h+(east+(i-half)*step_deg)/step,h-(north-(j-half)*step_deg)/step),y=picture[j*size+i];
   a+=x;b+=y;aa+=x*x;bb+=y*y;ab+=x*y;
  }
  const N=size*size;
  return (ab-a*b/N)/Math.sqrt((aa-a*a/N)*(bb-b*b/N));
 };
 let best={score:-1,east:0,north:0};
 for(const [span,pace] of [[search,.1],[.1,.02]]){
  const {east,north}=best,m=Math.round(span/pace);
  for(let v=-m;v<=m;v++)for(let u=-m;u<=m;u++){
   const x=east+u*pace,y=north+v*pace,score=match(x,y);
   if(score>best.score)best={score,east:x,north:y};
  }
 }
 return best;
}

// Whether Saturn's ring hides any part of a crop: where the line from the eye to
// the surface crosses the ring plane, as in the renderer. Lengths in body radii.
function ringCovers(u,axes,lat,lon,half,{pole,inner,outer}){
 const eye=[0,1,2].map(k=>-(u.basis[k]*u.center[0]+u.basis[3+k]*u.center[1]+u.basis[6+k]*u.center[2])),height=dot(eye,pole);
 for(let y=-half;y<=half+1e-9;y+=.1)for(let x=-half;x<=half+1e-9;x+=.1){
  const n=toICRF(axes,site(lat+y,lon+x/Math.cos(lat*rad))),s=height/(height-dot(n,pole));
  if(!(s>0&&s<1))continue;
  const q=Math.hypot(...eye.map((v,k)=>v+s*(n[k]-v)));
  if(q>inner&&q<outer)return true;
 }
 return false;
}

// How much the map edge at 180 degrees stands out: the largest column mean of
// rendered minus expected brightness near it, against the columns farther away (of 765).
async function seamLine(e,axes,name,map,ring){
 e.scrub(0);
 const {light}=e.target();
 // The map's color, or its sum after the screen's rounding to 8 bits at a given shade.
 // In the dark one screen level is up to 18 map levels, so the rounding must be expected.
 const texel=(a,b,shade)=>{
  const {width,data:d}=map,x=(b/360+.5)*width-.5,y=(.5-a/180)*width/2-.5,p=Math.floor(x),q=Math.floor(y),u=x-p,v=y-q;
  const at=(s,t)=>{const k=4*(t*width+(s%width+width)%width);return [d[k],d[k+1],d[k+2]]};
  const four=[at(p,q),at(p+1,q),at(p,q+1),at(p+1,q+1)];
  return [0,1,2].reduce((sum,c)=>{
   const value=(1-v)*((1-u)*four[0][c]+u*four[1][c])+v*((1-u)*four[2][c]+u*four[3][c]);
   return sum+(shade?Math.min(255,Math.round(value*shade))/shade:value);
  },0);
 };
 // A faulty lookup shows the mean color of the whole map, so the edge can only be seen
 // where the map differs from its mean. Find the best-lit time at each latitude, keep
 // the lit ones if there are any, and take the strongest contrast in the map file first.
 let mean=0;
 for(let k=0;k<map.data.length;k+=4)mean+=(map.data[k]+map.data[k+1]+map.data[k+2])/(map.data.length/4);
 const candidates=[-45,-30,-15,0,15,30,45].map(lat=>{
  let best=[-2],edge=0;
  for(let i=0;i<=480;i+=4){const sun=dot(toICRF(axes[i],site(lat,180)),light);if(sun>best[0])best=[sun,i,lat]}
  for(let d=-15;d<=15;d++)edge+=texel(lat+d/10,180)/31;
  return [...best,Math.abs(edge-mean)];
 }).filter(([sun],_,all)=>sun>.4||all.every(c=>c[0]<=.4)).sort((a,b)=>b[3]-a[3]);
 // Take the first crop that no ring crosses, with room for interpolation. This is
 // decided by geometry alone, before any brightness is read.
 const clear=candidates.find(([,i,lat])=>{
  e.scrub(i*180);
  face(e,toICRF(axes[i],site(lat,180)));
  return name!=='Saturn'||!ringCovers(e.target(),axes[i],lat,180,1.8,ring);
 });
 check(clear,name+': the ring crosses every crop of the map edge');
 const [sun,i,lat,contrast]=clear;
 // The GPU takes gradients within 2 x 2 pixel blocks, so an edge that runs between
 // blocks leaves no line. Draw at all four placements: every crossing then falls
 // inside a block at least once. Keep the darkest and brightest residual at each point.
 let grid,low,high;
 for(const shift of [[0,0],[1,0],[0,1],[1,1]]){
  e.shift=shift;
  const image=crop(e,axes[i],lat,180,1.5,.05),{h,n,step,data,shade}=image;
  if(!grid){grid=image;low=Array(n*n).fill(Infinity);high=Array(n*n).fill(-Infinity)}
  for(let j=0;j<n;j++)for(let k=0;k<n;k++){
   const c=j*n+k,seen=(data[3*c]+data[3*c+1]+data[3*c+2])/shade[c]-texel(lat+(h-j)*step,180+(k-h)*step/Math.cos(lat*rad),shade[c]);
   low[c]=Math.min(low[c],seen);high[c]=Math.max(high[c],seen);
  }
 }
 e.shift=[0,0];e.redraw();
 const {h,n,step}=grid;
 let line=0,away=0;
 for(const residual of [low,high]){
  const columns=Array.from({length:n},(_,k)=>residual.reduce((sum,x,c)=>c%n===k?sum+x:sum,0)/n);
  const far=columns.filter((_,k)=>Math.abs(k-h)*step>.5).sort((a,b)=>a-b),middle=far[far.length>>1];
  const spread=test=>Math.max(...columns.map((c,k)=>test(Math.abs(k-h)*step)?Math.abs(c-middle):0));
  line=Math.max(line,spread(d=>d<=.3));away=Math.max(away,spread(d=>d>.5));
 }
 return {name,sun,t:i*180,lat,contrast,line,away};
}
const visible=r=>r.line>SEAM;

// Published positions in degrees north and east. The capes are found in the rendered
// pixels. The other features carry a hand-measured center in check-landmarks.json.
const capes=[['Cape Agulhas',-34.833,20,[0,-1]],['Pointe des Almadies',14.741,-17.53,[-1,0]],['Cape Comorin',8.078,77.541,[0,-1]]];
// Of 765. An empirical threshold, set after the first measurements, not a scientific limit.
// Largest map edge: 2.8 at 1x and 3.5 at 2x pixel density (both Mercury, unlit). Smallest
// line from automatic gradients: 43.8 at 1x (Uranus) and 23.9 at 2x (Saturn).
const SEAM=8;
const TEXEL=.09,MATCH=.8,SEARCH=2.6;
const digest=async url=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',await (await fetch(url,{cache:'no-store'})).arrayBuffer()))]
 .map(x=>x.toString(16).padStart(2,'0')).join('');

// Each landmark at the first, middle and last times in good light.
async function landmarks(e,axesOf,fixture,{placement}={}){
 const clouds=placement&&await pixelsOf('2k_earth_clouds.jpg',2048),rows=[];
 for(const [name,limit,file,width] of [['Earth',.25,'8k_earth_daymap.jpg',4096],['Moon',.5,'2k_moon.jpg',2048],['Mars',1,'2k_mars.jpg',2048],['Mercury',1,'2k_mercury.jpg',2048]]){
  const map=placement&&await pixelsOf(file,width),{axes}=axesOf.get(name);
  e.go(name);
  const sites=name==='Earth'?capes.map(([label,lat,lon,direction])=>({label,lat,lon,direction,uncertainty:TEXEL})):
   fixture.features.filter(f=>f.body===name).map(f=>({label:f.name,lat:f.lat,lon:f.lonE,feature:{...f,size:fixture.size},uncertainty:f.uncertainty_deg}));
  for(const {label,lat,lon,direction,feature,uncertainty} of sites){
   const lit=[];
   e.scrub(0);
   const {light}=e.target();
   axes.forEach((a,i)=>{if(dot(toICRF(a,site(lat,lon)),light)>.4)lit.push(i)});
   // Tsiolkovskiy stays on the night side and Lowell in low sunlight: use the
   // start, middle and end, where the faint surface is still drawn.
   const dim=!lit.length;
   if(dim)lit.push(0,240,480);
   const half=direction?1.5:feature.radius_deg*1.5*1.1+SEARCH+.3,step=direction?.02:.1;
   const row={name,label,limit,uncertainty,offset:0,score:1,place:0,placeScore:1,dim,times:[lit[0],lit[lit.length>>1],lit.at(-1)].map(i=>i*180)};
   for(const t of row.times){
    e.scrub(t);
    face(e,toICRF(axes[t/180],site(lat,lon)));
    const image=crop(e,axes[t/180],lat,lon,half,step);
    if(direction){
     let offset=Infinity;
     try{offset=cape(image,direction)}catch(error){if(placement)throw error}
     row.offset=Math.max(row.offset,offset);
    }else{
     const {east,north,score}=locate(image,feature,SEARCH);
     row.offset=Math.max(row.offset,Math.hypot(east,north));row.score=Math.min(row.score,score);
    }
    if(placement){
     const {offset,score}=register(direction?image:crop(e,axes[t/180],lat,lon,3,.1),map,name==='Earth'&&clouds,direction?.4:1);
     row.place=Math.max(row.place,offset);row.placeScore=Math.min(row.placeScore,score);
     if(t===row.times[1])show(image,limit,`${label}, t = ${t} s, circle ${limit}°`);
     // Reading the frame half a degree late must be noticed.
     if(label==='Cape Agulhas'&&t===row.times[1])rows.late=register(crop(e,axes[t/180+1],lat,lon,half,step),map,clouds,1).offset;
    }
   }
   row.pass=row.offset<=limit&&row.score>=MATCH;
   rows.push(row);
  }
 }
 return rows;
}

// The fixture must be one measurement: outline, center and picture have to agree.
// Same arithmetic as acquisition/landmarks.rb. Returns what is wrong, or ''.
const PIXEL=360/2048,ROUNDED=.0051;
const LEVELS=15; // Of 765. JPEG decoders differ by about 6; a shift of one map pixel by far more.
function circle(points){
 const m=[0,1,2].map(()=>[0,0,0,0]);
 for(const [x,y] of points){
  const v=[x,y,1];
  for(let i=0;i<3;i++){for(let j=0;j<3;j++)m[i][j]+=v[i]*v[j];m[i][3]+=v[i]*(x*x+y*y)}
 }
 for(let i=0;i<3;i++)for(let k=0;k<3;k++){
  if(k===i)continue;
  const f=m[k][i]/m[i][i];
  for(let c=0;c<4;c++)m[k][c]-=f*m[i][c];
 }
 const [a,b,c]=m.map((row,i)=>row[3]/row[i]);
 return [a/2,b/2,Math.sqrt(c+a*a/4+b*b/4)];
}
function centroid(points){
 let area=0,x=0,y=0;
 points.forEach((a,i)=>{
  const b=points[(i+1)%points.length],c=a[0]*b[1]-b[0]*a[1];
  area+=c;x+=(a[0]+b[0])*c;y+=(a[1]+b[1])*c;
 });
 return [x/3/area,y/3/area];
}
function inconsistent({outline,center,picture,fit,lat,lonE,radius_deg,step_deg,uncertainty_deg},size,map){
 const pair=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
 if(size!==31||!pair(center)||!Array.isArray(outline)||outline.length<8||!outline.every(pair)||
  !Array.isArray(picture)||picture.length!==size*size||!picture.every(Number.isFinite)||
  ![lat,lonE,radius_deg,step_deg,uncertainty_deg].every(Number.isFinite)||!['circle','area centroid'].includes(fit))return 'missing or invalid field';
 const k=Math.cos(lat*rad),points=outline.map(([x,y])=>[x*PIXEL*k,y*PIXEL]),round=circle(points);
 const [x,y]=fit==='circle'?round:centroid(points);
 if(!(Math.abs(x/k/PIXEL-center[0])<=ROUNDED&&Math.abs(y/PIXEL-center[1])<=ROUNDED))return 'center does not match the outline';
 if(!(Math.abs(round[2]-radius_deg)<=ROUNDED&&Math.abs(round[2]/10-step_deg)<=.00051))return 'size does not match the outline';
 // The picture must be the shipped map around that center, to within decoder rounding.
 const half=(size-1)/2,ck=Math.cos((90-center[1]*PIXEL)*rad);
 let worst=0;
 picture.forEach((value,n)=>{
  const u=center[0]+(n%size-half)*step_deg/ck/PIXEL-.5,v=center[1]+(Math.floor(n/size)-half)*step_deg/PIXEL-.5;
  const seen=[0,1,2].reduce((sum,c)=>sum+bilinear(map.data,map.width,u,v,c),0);
  worst=Math.max(worst,Math.abs(seen-value));
 });
 return worst<=LEVELS?'':'picture does not match the map at the center ('+worst.toFixed(1)+' levels)';
}
// Each feature's problem, in order; all are empty for the shipped fixture.
const problems=({features,size},maps)=>features.map(f=>inconsistent(f,size,maps.get(f.file)));

async function run(){
 const began=performance.now();
 const math=await mathOf(),[first,last,ref]=await Promise.all([openWeek(math),openWeek(math,12),json('check-orientation.json')]);
 const production=t=>(t<first.end?first:last).sample(t).orientations;
 const axesOf=new Map(ref.references.map(r=>[r.name,r]));
 const real=await open('real'),still=await open('still',{still:true});
 const both=action=>{action(real);action(still)};

 // 1. The GPU holds the production matrix, rounded to float32, at the clock's time.
 let worst=0;
 function matches(name){
  const {id,axes}=axesOf.get(name),t=real.clock.now(),u=real.target();
  const expected=production(t).get(id).map(Math.fround);
  check(u.oriented&&u.matrix.every((x,k)=>x===expected[k]),name+' GPU matrix at '+t);
  if(t%180===0&&t<=86400)worst=Math.max(worst,arcsec(u.matrix,axes[t/180]));
  return u.matrix.join();
 }
 // Everything except orientation is identical with rotation switched off.
 let compared=0;
 function unmoved(where){
  const a=real.redraw(),b=still.redraw();
  const state=u=>[u.center,u.light,u.kind,u.basis,u.origin,u.focal,u.oriented].join();
  check(a.length===b.length&&a.map(state).join('|')===b.map(state).join('|'),'Rotation changed a position or the camera '+where);
  for(const part of ['paths','labels','facts','clock'])
   check(real.$(part).outerHTML===still.$(part).outerHTML,'Rotation changed '+part+' '+where);
  compared+=a.length;
 }
 const times=[0,180,540,21780,43380,64620,86220,86400];
 for(const [name,spin] of [['Earth',1],['Moon',1],['Mars',1],['Mercury',1],['Venus',-1],['Jupiter',1],['Saturn',1],['Uranus',-1],['Neptune',1]]){
  both(e=>{e.scrub(0);e.go(name)});
  const seen=new Map();
  for(const t of times){both(e=>e.scrub(t));seen.set(t,matches(name));unmoved(name+' '+t)}
  check(new Set(seen.values()).size===times.length,name+' does not rotate');
  // Tilt of the drawn north pole and sense of the turn about it, 0 to 540 s, against Horizons.
  const [a,b]=[0,540].map(t=>seen.get(t).split(',').map(Number)),{axes}=axesOf.get(name),turned=dot(b.slice(0,3),a.slice(3,6));
  check(turned*spin>0&&Math.sign(turned)===Math.sign(dot(axes[3].slice(0,3),axes[0].slice(3,6))),name+' spin direction');
  check(separation(a.slice(6),axes[0].slice(6))<1e-4,name+' pole');
  report.textContent+=`\n${name}: pole ${(Math.acos(a[8])/rad).toFixed(2)}° from ICRF north, turns ${turned>0?'forward':'backward'}`;
  for(const t of [...times].reverse()){
   both(e=>e.scrub(t));
   check(matches(name)===seen.get(t),name+' differs when scrubbed back to '+t);
  }
  // Play, pause, resume and stop at the end.
  both(e=>e.$('play').click());
  let previous=matches(name);
  for(let i=0;i<12;i++){both(e=>e.tick());const now=matches(name);check(now!==previous,name+' stalled in playback');previous=now}
  check(+real.$('elapsed').value===720,name+' clock');
  unmoved(name+' playing');
  both(e=>e.$('play').click());real.tick(100,5);still.tick(100,5);
  check(matches(name)===previous,name+' turned while paused');
  both(e=>{e.$('play').click();e.tick()});
  check(+real.$('elapsed').value===780&&matches(name)!==previous,name+' did not resume');
  // Across midnight without a pause, and then the end of coverage.
  both(e=>{e.scrub(86399);e.$('play').click();e.tick()});
  check(real.clock.now()===86459&&matches(name)!==seen.get(86400),name+' midnight');unmoved(name+' after midnight');
  for(const e of [real,still]){await e.clock.reach(DURATION-1);e.$('play').click();e.tick(100,3)}
  check(real.clock.now()===DURATION&&real.$('play').textContent.startsWith('Replay'),name+' endpoint');
  const held=matches(name);real.tick(100,5);still.tick(100,5);
  check(matches(name)===held,name+' turned after the end');
  // Picking the center opens details in both pages, with the same coordinates.
  const picked=[real,still].map(({w,$})=>{
   $('space').dispatchEvent(new w.PointerEvent('pointerup',{clientX:w.innerWidth*.604,clientY:w.innerHeight*.457}));
   check($('modal').open,name+' pick');const text=$('content').innerText;$('modal').close();return text;
  });
  check(picked[0]===picked[1]&&picked[0].includes(name==='Earth'?'Earth orientation: ':'Orientation: '),name+' details');
  for(const e of [real,still])await e.clock.reach(0);
 }
 // Orientation follows the clock for bodies that were not in focus.
 both(e=>{e.go('Mars');e.scrub(30060)});
 for(const name of axesOf.keys()){both(e=>e.go(name));check(real.clock.now()===30060,'Clock kept');matches(name)}
 check(worst<.05,'GPU float32 matrix '+worst+' arcsec from Horizons');
 report.textContent+=`\nGPU matrices equal the production sampler in float32; at most ${worst.toFixed(4)} arcsec from Horizons\nForward and backward scrub, play, pause, resume and endpoint PASS`;
 for(const name of ['Phobos','Deimos','Sun']){
  both(e=>e.go(name));unmoved(name);
  check(!real.target().oriented,name+' must keep its fixed map');
 }
 report.textContent+=`\n${compared} sphere draws, trails, labels and picks identical with rotation switched off; other bodies unrotated PASS`;

 // Saturn's rings and latitudes use a pole fixed in the renderer: it must be the map's pole.
 const shader=await (await fetch('renderer.js',{cache:'no-store'})).text();
 const pole=shader.match(/vec3 pole=normalize\(vec3\(([\d.,]+)\)\)/)[1].split(',').map(Number);
 const [inner,outer]=shader.match(/rr>([\d.]+) && rr<([\d.]+)/).slice(1).map(Number);
 const ring={pole:pole.map(x=>x/Math.hypot(...pole)),inner,outer};
 const tilt=separation(ring.pole,axesOf.get('Saturn').axes[0].slice(6));
 check(tilt<.05,'Saturn ring pole '+tilt);
 report.textContent+=`\nSaturn ring and map poles agree to ${tilt.toFixed(4)}° PASS`;

 // The edge of each map must not show, wherever it turns.
 const files=[['Mercury','2k_mercury.jpg'],['Venus','2k_venus_atmosphere.jpg'],['Jupiter','2k_jupiter.jpg'],['Saturn','2k_saturn.jpg'],['Uranus','2k_uranus.jpg'],['Neptune','2k_neptune.jpg']];
 const seams=async e=>{const out=[];for(const [name,file] of files){e.go(name);out.push(await seamLine(e,axesOf.get(name).axes,name,await pixelsOf(file,2048),ring))}return out};
 const say=list=>list.map(r=>`${r.name} ${r.line.toFixed(1)} (elsewhere ${r.away.toFixed(1)}, t = ${r.t}, latitude ${r.lat}, contrast ${r.contrast.toFixed(0)}, sun ${r.sun.toFixed(2)})`).join(', ');
 const edges=await seams(real);
 report.textContent+='\nMap edge at 180°, levels of 765: '+say(edges);
 check(edges.every(r=>!visible(r)),'Visible map edge');

 // 2. Map-to-screen placement, then landmarks against published positions.
 const fixture=await json('check-landmarks.json');
 for(const {name,file,sha256} of fixture.features)
  check(await digest('maps/'+file)===sha256,name+': the hand-measured center belongs to another version of '+file);
 const names=['Tycho','Copernicus','Tsiolkovskiy','Olympus Mons','Lyot','Lowell','Debussy','Hokusai'];
 check(fixture.features.map(f=>f.name).join()===names.join(),'Hand-measured features');
 const maps=new Map();
 for(const file of ['2k_moon.jpg','2k_mars.jpg','2k_mercury.jpg'])maps.set(file,await pixelsOf(file,2048));
 const found=problems(fixture,maps);
 check(found.every(p=>!p),'Hand-measured fixture: '+names.map((n,i)=>n+' '+(found[i]||'ok')).join(', '));
 // Deliberate edits in memory; each must be caught on every feature it touches.
 const all=names.map((_,i)=>i),edits=[
  ['center 12 px, Tycho',[0],f=>f[0].center[0]+=12],
  ['center 40 px, all',all,f=>f.forEach(x=>x.center[0]+=40)],
  ['outline 12 px, Tycho',[0],f=>f[0].outline.forEach(p=>p[0]+=12)],
  ['outline 1 px, all',all,f=>f.forEach(x=>x.outline.forEach(p=>p[1]+=1))],
  ['Tycho and Copernicus pictures swapped',[0,1],f=>[f[0].picture,f[1].picture]=[f[1].picture,f[0].picture]],
  ['center and outline 1 px, picture kept, all',all,f=>f.forEach(x=>{x.center[0]+=1;x.outline.forEach(p=>p[0]+=1)})],
  ['picture spacing 10 %, all',all,f=>f.forEach(x=>x.step_deg*=1.1)],
  ['center removed, Lyot',[4],f=>delete f[4].center],
  ['center not a number, Lowell',[5],f=>f[5].center[1]=NaN]
 ];
 for(const [name,touched,edit] of edits){
  const bad=structuredClone(fixture);edit(bad.features);
  const caught=problems(bad,maps);
  check(caught.every((p,i)=>touched.includes(i)?p:!p),'Fixture check missed an edit: '+name+': '+caught.join('|'));
  report.textContent+=`\nFixture edit rejected: ${name} (${caught[touched[0]]})`;
 }
 const rows=await landmarks(real,axesOf,fixture,{placement:true});
 for(const r of rows)report.textContent+=`\n${r.name} ${r.label}: ${r.offset.toFixed(2)}° from published, uncertainty ${r.uncertainty.toFixed(2)}°, limit ${r.limit}° ${r.pass?'PASS':'FAIL'}`+
  ` (${r.name==='Earth'?'coast found automatically':'hand-measured center, picture match '+r.score.toFixed(3)}; map-to-screen placement ${r.place.toFixed(2)}°, match ${r.placeScore.toFixed(3)}; t = ${r.times}${r.dim?', dim':''})`;
 check(rows.length===11&&rows.every(r=>r.pass),'Landmarks outside their limits: '+rows.filter(r=>!r.pass).map(r=>r.label));
 check(rows.every(r=>r.place<=.1&&r.placeScore>=MATCH),'Map-to-screen placement: '+rows.filter(r=>r.place>.1||r.placeScore<MATCH).map(r=>r.label));
 check(rows.late>.25,'Placement test missed a 180 s error: '+rows.late);
 report.textContent+=`\nMap-to-screen placement PASS; a deliberate 180 s error reads ${rows.late.toFixed(2)}°`;

 // 3. The same landmark test must fail when the maps are displaced.
 const wrong=await landmarks(await open('real',{displaced:true}),axesOf,fixture);
 report.textContent+='\nSelf-check, all maps displaced 2° east (Mercury 2.6°): '+wrong.map(r=>`${r.label} ${Number.isFinite(r.offset)?r.offset.toFixed(2)+'°':'not found'} ${r.pass?'MISSED':'rejected'}`).join(', ');
 check(wrong.length===11&&wrong.every(r=>!r.pass),'Landmark test accepted a displaced map');
 const lines=await seams(await open('real',{seam:true}));
 report.textContent+='\nSelf-check, automatic gradients: '+say(lines);
 check(lines.every(visible),'Seam test missed a visible map edge');
 report.textContent+='\nLandmarks PASS. Moon, Mars and Mercury centers are one observer\'s hand measurements, not automatic detections: see the crops.';
 report.textContent=report.textContent.replace('Running…','PASS in '+((performance.now()-began)/1000).toFixed(0)+' s');
}
run().catch(e=>{report.textContent+='\nFAIL '+e.stack;console.error(e)});
