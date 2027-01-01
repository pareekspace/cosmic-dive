// Seam at 180 deg: second difference across the meridian against 16 neighbouring meridians. ctl = shader without textureGrad.
window.seamTest=async()=>{
 const REF=await (await fetch('/new/check-orientation.json')).json(),res=[],cv=document.createElement('canvas');cv.width=1000;cv.height=1000;const g=cv.getContext('2d');
 for(const ctl of [false,true]){
  const e=await open('new',{pre:ctl?`(()=>{const p=WebGL2RenderingContext.prototype,s=p.shaderSource;p.shaderSource=function(a,b){s.call(this,a,b.replace('oriented?textureGrad(map,p,dx,dy):texture(map,p)','texture(map,p)'))}})();`:''});
  for(const [w,h,zi] of [[1024,768,0],[1024,768,3],[375,667,0]]){e.f.style.width=w+'px';e.f.style.height=h+'px';e.w.innerWidth;
   for(const [n,i,t,la] of [['Earth',0,0,-10],['Moon',1,0,0],['Mars',2,54000,5]]){
    e.scrub(0);e.go(n);for(let z=0;z<zi;z++){e.$('plus').click();e.tick(100,30)}e.scrub(t);
    const ax=REF.references[i].axes[t/180];e.face(mulT(ax,[-Math.cos(la*rad),0,Math.sin(la*rad)]));e.tick(100,60);
    const px=e.pixels(),u=e.draws.filter(o=>o.oriented).at(-1),W=e.gl.drawingBufferWidth,H=e.gl.drawingBufferHeight;
    const at=(a,o)=>{const q=mulT(ax,[Math.cos(a*rad)*Math.cos(o*rad),Math.cos(a*rad)*Math.sin(o*rad),Math.sin(a*rad)]),p=[0,1,2].map(k=>u.center[k]+dot(u.basis.slice(3*k,3*k+3),q));return [u.origin[0]+u.focal*p[0]/p[2],u.origin[1]+u.focal*p[1]/p[2]]};
    const line=o=>{let s=0,c=0;for(let a=-35;a<=35;a+=.5){const [x,y]=at(a,o),X=Math.round(x-.5),Y=Math.round(y-.5);if(X<4||Y<4||X>W-5||Y>H-5)continue;const G=d=>px[4*(Y*W+X+d)+1];let m=0;for(let d=-2;d<=2;d++)m=Math.max(m,Math.abs(2*G(d)-G(d-2)-G(d+2)));s+=m;c++}return s/c};
    const oth=[];for(let o=-24;o<=24;o+=3)if(o)oth.push(line(180+o));oth.sort((a,b)=>a-b);const R=u.focal/Math.sqrt(u.center[2]**2-1),f=x=>+x.toFixed(2);
    res.push({control:ctl,n,size:w+'x'+h,zoom:zi,R:Math.round(R),seam:f(line(180)),neighbourMedian:f(oth[8]),neighbourMax:f(oth.at(-1))});
    if(w===1024&&!(ctl&&zi)){const [x,y]=at(la,180),s=Math.min(330,R*.9),row=ctl?2:zi?1:0,im=new ImageData(W,H);for(let r=0;r<H;r++)im.data.set(px.subarray((H-1-r)*W*4,(H-r)*W*4),r*W*4);for(let k=0;k<im.data.length;k++)im.data[k]=k%4===3?255:n==='Moon'?Math.min(255,im.data[k]*7):im.data[k];const c=document.createElement('canvas');c.width=W;c.height=H;c.getContext('2d').putImageData(im,0,0);g.drawImage(c,x-s,H-y-s,2*s,2*s,i*333,row*333,333,333)}
   }}
  e.f.remove()}
 await save('seam.json',res);const b=await new Promise(r=>cv.toBlob(r,'image/png'));await fetch('/save/seam.png',{method:'POST',body:b});return res};
