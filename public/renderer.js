import {load as read} from './load.js?v=stall1';
// Browser graphics host. The scientific frame stays in double precision until projection.
const quad = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`;
const common = `#version 300 es
precision highp float;
uniform vec2 origin;
uniform float focal;
uniform mat3 basis;
out vec4 frag;
const float pi=3.14159265359;
vec3 ray(){return normalize(vec3(gl_FragCoord.xy-origin,focal));}
vec2 uv(vec3 n){return vec2(atan(n.y,n.x)/(2.*pi)+.5,.5-asin(clamp(n.z,-1.,1.))/pi);}
`;
const sky = common+`
uniform sampler2D panorama;
void main(){
 vec3 v=basis*ray();
 vec3 c=texture(panorama,uv(v.xzy)).rgb;
 frag=vec4(c*vec3(.60,.68,.79)+vec3(.003,.009,.022),1.);
}`;
const globe = common+`
uniform vec3 center,light;
uniform sampler2D surface,night,clouds,rings;
uniform int kind;
uniform bool oriented;
uniform mat3 orientation; // ICRF to body-fixed, for the maps only.
// The map edge at 180 degrees rotates into view: gradients that ignore the
// jump in longitude avoid a line of coarse mipmap texels along it.
vec4 look(sampler2D map,vec2 p,vec2 dx,vec2 dy){return oriented?textureGrad(map,p,dx,dy):texture(map,p);}
void main(){
 vec3 r=ray();
 float t=dot(center,r);
 // Distance to the ray in body radii, avoiding subtraction of squared distances.
 vec3 perp=t*r-center;
 float d=length(perp);
 float enter=t-sqrt(max(0.,1.-d*d));
 vec3 rd=basis*r, c=basis*center;
 if(kind==3){
   vec3 pole=normalize(vec3(.0855,.0732,.99365));
   float tr=dot(c,pole)/dot(rd,pole);
   vec3 q=tr*rd-c;
   float rr=length(q);
   if(rr>1.15 && rr<2.36 && tr>0. && (d>=1. || tr<enter)){
     vec4 ring=texture(rings,vec2((rr-1.15)/1.21,.5));
     float sh=dot(q,light)<0. && length(cross(q,light))<1. ? .18:1.;
     frag=vec4(vec3(.93,.84,.68)*sh,ring.a*.88);
     return;
   }
 }
 if(t<=0.)discard;
 if(d>1.){
   if(kind==1){
     float lit=smoothstep(-.25,.7,dot(normalize(basis*perp),light));
     frag=vec4(.19,.56,1.,lit*(.62*exp(-115.*(d-1.))+.13*exp(-21.*(d-1.))));
   }else if(kind==2){frag=vec4(1.,.47,.11,.6*exp(-6.*(d-1.))+.15*exp(-1.7*(d-1.)));}
   else discard;
   return;
 }
 vec3 n=normalize(basis*(perp-r*sqrt(max(0.,1.-d*d))));
 // Light, rim and glint below keep the ICRF normal.
 vec2 tex=uv(oriented?orientation*n:n);if(kind==3)tex.y=.5-asin(clamp(dot(n,normalize(vec3(.0855,.0732,.99365))),-1.,1.))/pi;
 vec2 dx=dFdx(tex),dy=dFdy(tex);dx.x-=round(dx.x);dy.x-=round(dy.x);
 vec3 albedo=look(surface,tex,dx,dy).rgb;
 float cosine=dot(n,light);
 float rim=1.-max(0.,dot(n,-rd));
 float sun=pow(max(0.,cosine),.55);
 vec3 col=albedo*(.055+1.22*sun);
 if(kind==1){
   float cloud=look(clouds,tex,dx,dy).r;
   float ocean=smoothstep(.028,.13,albedo.b-albedo.r);
   vec3 base=mix(albedo*vec3(.96,1.05,1.12),vec3(.98,1.,1.),cloud*.94);
   col=base*(.042+1.3*sun);
   col+=look(night,tex,dx,dy).rgb*vec3(1.35,1.03,.76)*(1.-smoothstep(-.28,.06,cosine))*(1.-cloud*.68);
   col+=vec3(.95,.90,.77)*pow(max(0.,dot(reflect(-light,n),-rd)),80.)*ocean*.47;
   col+=vec3(.12,.43,.96)*(.14*pow(rim,1.4)+.96*pow(rim,4.))*smoothstep(-.25,.5,cosine);
 }
 if(kind==2)col=albedo*vec3(1.6,1.23,.86)+vec3(.22,.085,.012);
 frag=vec4(col,1.);
}`;
const gaiaVS=`#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec2 phot;
uniform mat3 basis;uniform vec2 origin,res;uniform float focal;uniform int selected;uniform vec3 eyePC,focusDelta;uniform float marker;
out vec3 color;flat out int highlighted;
void main(){
 highlighted=int(gl_VertexID==selected);vec3 v=transpose(basis)*normalize(gl_VertexID==selected?focusDelta:p-eyePC);
 gl_Position=vec4(2.*(v.xy*focal+origin*v.z)/res-v.z,0.,v.z);
 float a=clamp(pow(10.,.08*(11.-phot.x)),.12,1.);
 color=mix(vec3(.5,.7,1.),vec3(1.,.4,.17),clamp((phot.y+.25)/3.5,0.,1.))*a;
 gl_PointSize=1.+2.*a;
 if(gl_VertexID==selected){color=normalize(color);gl_PointSize=marker;}
}`;
export function createRenderer(canvas){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false});
 if(!gl)throw Error('WebGL2 is required.');
 function program(v,f){
  const p=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
   const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
   gl.attachShader(p,s);
  }
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  const uniforms={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
   const {name}=gl.getActiveUniform(p,i);uniforms[name]=gl.getUniformLocation(p,name);
  }
  return {p,u:uniforms};
 }
 const bg=program(quad,sky),body=program(quad,globe);
 const stars=program(gaiaVS,`#version 300 es
 precision mediump float;in vec3 color;flat in int highlighted;out vec4 frag;
 void main(){float d=length(gl_PointCoord-.5);frag=vec4(color*(highlighted==1?1.-smoothstep(.08,.5,d):1.),1.);}`);
 const maps=new Map();
 async function load(file){
  const bytes=await read('maps/'+file),url=URL.createObjectURL(new Blob([bytes],{type:file.endsWith('.png')?'image/png':'image/jpeg'}));
  const img=new Image();img.src=url;
  await img.decode().catch(()=>{throw Error('maps/'+file+' is damaged')});
  const limit=Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),innerWidth<800?2048:4096);
  const pixels=img.width>limit?await createImageBitmap(img,{resizeWidth:limit,resizeHeight:limit/2,resizeQuality:"high"}):img;
  const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,pixels);pixels.close?.();
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.generateMipmap(gl.TEXTURE_2D);maps.set(file,tex);
  return url; // The same bytes for the page. Its owner revokes it.
 }
 function bind(u,unit,name){
  gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,maps.get(name));gl.uniform1i(u,unit);
 }
 let count=0;
 function catalog(data){
  const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
  gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);count=data.length/5;
  for(const i of [0,1]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i?2:3,gl.FLOAT,false,20,i*12)}
 }
 function draw({width,height,origin,focal,basis,objects,scientific,selected,eyePC=[0,0,0],focusDelta=[0,0,1],marker=10}){
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
  gl.viewport(0,0,width,height);
  function use({p,u}){
   gl.useProgram(p);gl.uniformMatrix3fv(u.basis,false,basis);gl.uniform2fv(u.origin,origin);gl.uniform1f(u.focal,focal);return u;
  }
  gl.disable(gl.BLEND);
  if(scientific){
   gl.clearColor(.004,.009,.021,1);gl.clear(gl.COLOR_BUFFER_BIT);
   const u=use(stars);gl.uniform2f(u.res,width,height);gl.uniform1i(u.selected,selected);
   gl.uniform3fv(u.eyePC,eyePC);gl.uniform3fv(u.focusDelta,focusDelta);gl.uniform1f(u.marker,marker);
   gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.drawArrays(gl.POINTS,0,count);
  }else{const u=use(bg);bind(u.panorama,0,'8k_stars_milky_way.jpg');gl.drawArrays(gl.TRIANGLES,0,3)}
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  const u=use(body);
  bind(u.night,1,'2k_earth_nightmap.jpg');bind(u.clouds,2,'2k_earth_clouds.jpg');bind(u.rings,3,'rings.png');
  gl.enable(gl.SCISSOR_TEST);
  for(const o of objects){
   if(o.radius<.45||!maps.has(o.file))continue;
   const box=Math.ceil(o.radius*(o.id===10?5:o.id===699?3:1.45)+3);
   const left=Math.max(0,Math.floor(o.x-box)),bottom=Math.max(0,Math.floor(o.y-box));
   const right=Math.min(width,Math.ceil(o.x+box)),top=Math.min(height,Math.ceil(o.y+box));
   if(right<=left||top<=bottom)continue;
   gl.scissor(left,bottom,right-left,top-bottom);
   gl.uniform3fv(u.center,o.center);gl.uniform3fv(u.light,o.light);
   gl.uniform1i(u.kind,({399:1,10:2,699:3})[o.id]||0);
   gl.uniform1i(u.oriented,o.orientation?1:0);
   if(o.orientation)gl.uniformMatrix3fv(u.orientation,true,o.orientation); // Rows are the body axes.
   bind(u.surface,0,o.file);gl.drawArrays(gl.TRIANGLES,0,3);
  }
  gl.disable(gl.SCISSOR_TEST);
 }
 return {load,draw,catalog};
}
