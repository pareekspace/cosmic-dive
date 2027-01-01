// Compare the production WASM and GPU against an independent spherical reference.
import {createRenderer} from './renderer.js?v=travel2';
const report=document.querySelector('pre');
async function verify(){
 const canvas=document.querySelector('canvas'),renderer=createRenderer(canvas);
 const gl=canvas.getContext('webgl2');
 const {instance:{exports:math}}=await WebAssembly.instantiateStreaming(fetch('sky.wasm'));
 const rows=[], p=new Float32Array(500000);
 let maxError=0;
 for(let i=0;i<20;i++){
  const text=await (await fetch('dr4/points'+i+'.txt')).text();
  for(const line of text.trim().split('\n')){
   const [id,ra,dec,mas,g,bp]=line.split(' ');
   const a=ra*Math.PI/180,d=dec*Math.PI/180,n=rows.length;
   const v=[Math.cos(a)*Math.cos(d),Math.sin(a)*Math.cos(d),Math.sin(d)];
   for(let k=0;k<3;k++){
    const x=math.sky_xyz(+ra,+dec,+mas,k);
    maxError=Math.max(maxError,Math.abs(x-v[k]*1000/mas));
    p[5*n+k]=x;
   }
   p[5*n+3]=+g;p[5*n+4]=+bp;
   rows.push({id,v,pc:1000/mas});
  }
 }
 if(rows.length!==100000||!(maxError<1e-9))throw Error('Coordinate error: '+maxError);
 renderer.catalog(p);
 const width=1024,height=768,origin=[width*.604,height*.543],pixels=new Uint8Array(width*height*4);
 const projections=[];
 for(const [ra,dec,zoom,eyePC] of [[0,0,.3],[90,0,.3],[180,0,.3],[270,0,.3],[0,89,.3],[0,-89,.3],[315,53,2],[48,-26,1,[3,-7,4]]]){
  const a=ra*Math.PI/180,d=dec*Math.PI/180,focal=height*1.13*zoom;
  const basis=[Math.sin(a),-Math.cos(a),0,-Math.cos(a)*Math.sin(d),-Math.sin(a)*Math.sin(d),Math.cos(d),Math.cos(a)*Math.cos(d),Math.sin(a)*Math.cos(d),Math.sin(d)];
  renderer.draw({width,height,origin,focal,basis,scientific:true,objects:[],selected:-1,eyePC});
  gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
  let visible=0,missed=0;
  for(const row of rows){
   const v=eyePC?row.v.map((x,k)=>x*row.pc-eyePC[k]):row.v;
   const dot=i=>basis[i]*v[0]+basis[i+1]*v[1]+basis[i+2]*v[2];
   const z=dot(6);if(z<=0)continue;
   const x=Math.floor(origin[0]+dot(0)*focal/z),y=Math.floor(origin[1]+dot(3)*focal/z);
   if(x<1||x>=width-1||y<1||y>=height-1)continue;
   visible++;
   let peak=0;
   for(let j=y-1;j<=y+1;j++)for(let i=x-1;i<=x+1;i++)peak=Math.max(peak,pixels[(j*width+i)*4]);
   if(peak<8)missed++;
  }
  if(gl.getError()||!visible||missed)throw Error(JSON.stringify({ra,dec,visible,missed}));
  projections.push({ra,dec,zoom,eyePC,visible,missed});
 }
 report.textContent=JSON.stringify({rows:rows.length,maxCartesianErrorPc:maxError,projections},null,2);
}
verify().catch(e=>report.textContent='FAIL '+e);
