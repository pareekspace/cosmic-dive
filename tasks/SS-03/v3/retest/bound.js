// Runs the page's own problems()/pixelsOf()/bilinear() with the browser's decoder.
window.bound=async()=>{
 let src=await (await fetch('/new/verify-orientation-playback.js')).text();
 src=src.replace(/^import .*$/m,'').replace(/^run\(\)\.catch.*$/m,'')+'\nexport {problems,pixelsOf,bilinear,LEVELS};';
 const base=document.createElement('base');base.href='/new/';document.head.append(base);
 const m=await import(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));
 const fix=await (await fetch('/new/check-landmarks.json')).json(),maps=new Map();for(const f of ['2k_moon.jpg','2k_mars.jpg'])maps.set(f,await m.pixelsOf(f,2048));
 const P=360/2048,out={LEVELS:m.LEVELS,shipped:m.problems(fix,maps),features:[]};
 // worst level difference between the stored picture and the map around center+(dx,dy) pixels
 const worst=(f,dx,dy,pic=f.picture)=>{const map=maps.get(f.file),cy=f.center[1]+dy,ck=Math.cos((90-f.center[1]*P)*Math.PI/180);let w=0;const d=[];pic.forEach((v,n)=>{const x=f.center[0]+dx+(n%31-15)*f.step_deg/ck/P-.5,y=cy+(Math.floor(n/31)-15)*f.step_deg/P-.5;const s=[0,1,2].reduce((a,c)=>a+m.bilinear(map.data,map.width,x,y,c),0);w=Math.max(w,Math.abs(s-v))});return w};
 const at=(f,dx,dy)=>{const map=maps.get(f.file),ck=Math.cos((90-f.center[1]*P)*Math.PI/180);return f.picture.map((_,n)=>Math.round([0,1,2].reduce((a,c)=>a+m.bilinear(map.data,map.width,f.center[0]+dx+(n%31-15)*f.step_deg/ck/P-.5,f.center[1]+dy+(Math.floor(n/31)-15)*f.step_deg/P-.5,c),0)))};
 fix.features.forEach((f,i)=>{const r={name:f.name,shipped:+worst(f,0,0).toFixed(2),one:[],first:[]};
  for(let a=0;a<8;a++){const c=Math.cos(a*Math.PI/4),s=Math.sin(a*Math.PI/4);r.one.push(+worst(f,c,s).toFixed(1));
   let hit=null;for(let d=.01;d<=2;d+=.01){const b=structuredClone(fix);b.features[i].picture=at(f,d*c,d*s);if(m.problems(b,maps)[i]){hit=+d.toFixed(2);break}}r.first.push(hit)}
  // single picture sample
  let lo=null;for(let d=1;d<60;d++){const b=structuredClone(fix);b.features[i].picture[480]+=d;if(m.problems(b,maps)[i]){lo=d;break}}r.onePixelLevels=lo;
  // center edit, radius edit
  for(const [k,ed] of [['center',(q,d)=>q.center[0]+=d],['radius',(q,d)=>q.radius_deg+=d]]){r[k]=null;for(let d=.001;d<.2;d+=.001){const b=structuredClone(fix);ed(b.features[i],d);if(m.problems(b,maps)[i]){r[k]=+d.toFixed(3);break}}}
  out.features.push(r)});
 base.remove();return out};
