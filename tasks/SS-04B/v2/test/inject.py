# python3 inject.py <scratch copy of public>: adds adjustable faults to the scratch check page. Never run on public/.
import sys
p=sys.argv[1]+'/verify-orientation-playback.js';s=open(p).read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a);s=s.replace(a,b)
r("  ${seam?`const source","""  {const src=WebGL2RenderingContext.prototype.shaderSource;
  WebGL2RenderingContext.prototype.shaderSource=function(s,text){
   if(text.includes('oriented?textureGrad(map,p,dx,dy):texture(map,p)')){
    text=text.replace('uniform bool oriented;','uniform bool oriented;uniform vec4 inj;uniform float noring;')
     .replace('oriented?textureGrad(map,p,dx,dy):texture(map,p)','oriented?mix(textureGrad(map,p,dx,dy),texture(map,p),inj.w):texture(map,p)')
     .replace('if(rr>1.15','if(noring<.5&&rr>1.15')
     .replace('look(surface,tex,dx,dy).rgb;','look(surface,tex,dx,dy).rgb;if(oriented){float e=min(tex.x,1.-tex.x)*360.;if(inj.z<.5?e<inj.y:tex.x<.5)albedo+=inj.x/765.;}');
    if(!text.includes('e<inj.y'))throw Error('injection failed');
   }
   return src.call(this,s,text)}}
  ${seam?`const source""")
r("  if(gl.getUniformLocation(p,'center'))spheres.push","  if(gl.getUniformLocation(p,'inj')){gl.uniform4f(gl.getUniformLocation(p,'inj'),...(window.INJ??[0,0,0,0]));gl.uniform1f(gl.getUniformLocation(p,'noring'),window.NORING??0)}\n  if(gl.getUniformLocation(p,'center'))spheres.push")
r("for(const shift of [[0,0],[1,0],[0,1],[1,1]]){","for(const shift of window.SHIFTS??[[0,0],[1,0],[0,1],[1,1]]){")
r("function ringCovers(u,axes,lat,lon,half,{pole,inner,outer}){","function ringCovers(u,axes,lat,lon,half,{pole,inner,outer}){\n if(window.BLOCK)return true;")
r(" const real=await open('real'),still=await open('still',{still:true});",""" const q=new URLSearchParams(location.search);
 if(q.get('block'))window.BLOCK=1;
 if(q.get('mode')){
  const files={Mercury:'2k_mercury.jpg',Venus:'2k_venus_atmosphere.jpg',Jupiter:'2k_jupiter.jpg',Saturn:'2k_saturn.jpg',Uranus:'2k_uranus.jpg',Neptune:'2k_neptune.jpg'};
  const e=await open('real'),pole=[.0855,.0732,.99365],ring={pole:pole.map(x=>x/Math.hypot(...pole)),inner:1.15,outer:2.36},out=[];
  if(q.get('mode')==='ring'){
   const {axes}=axesOf.get('Saturn');e.go('Saturn');e.scrub(0);
   for(const lat of [-45,-30,-15,-8,-4,0,4,8,15,30,45])for(const i of [0,120,256]){
    e.scrub(i*180);face(e,toICRF(axes[i],site(lat,180)));
    window.NORING=0;const a=crop(e,axes[i],lat,180,1.5,.05);window.NORING=1;const b=crop(e,axes[i],lat,180,1.5,.05);window.NORING=0;
    let n=0;a.data.forEach((v,k)=>{if(v!==b.data[k])n++});
    out.push({lat,i,predicted:ringCovers(e.target(),axes[i],lat,180,1.8,ring),changed:n});
   }
  }else for(const name of q.get('bodies').split(',')){
   const map=await pixelsOf(files[name],2048);e.go(name);
   const one=async(label,inj,shifts)=>{window.INJ=inj;window.SHIFTS=shifts;const r=await seamLine(e,axesOf.get(name).axes,name,map,ring);out.push([name,label,+r.line.toFixed(2),+r.away.toFixed(2),r.lat,+r.sun.toFixed(2),+r.contrast.toFixed(0)])};
   await one('clean',[0,0,0,0]);
   if(q.get('mode')==='shift'){for(const s of [[0,0],[1,0],[0,1],[1,1]])await one('auto gradient, placement '+s,[0,0,0,1],[s]);continue}
   for(const g of [1,.5,.25,.12])await one('auto gradient x'+g,[0,0,0,g]);
   for(const w of [.05,.1,.25])for(const a of [10,20,40,80,-10,-20,-40,-80])await one('band half-width '+w+' amp '+a,[a,w,0,0]);
   for(const a of [10,20,40,-10,-20,-40])await one('one-sided step amp '+a,[a,0,1,0]);
  }
  report.textContent='DONE '+JSON.stringify(out);return;
 }
 const real=await open('real'),still=await open('still',{still:true});""")
open(p,'w').write(s)
