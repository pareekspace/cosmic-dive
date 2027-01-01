// Instantaneous test-particle conics, not integrated Horizons trajectories.
// JPL heliocentric GM in km^3/s^2. Input ICRF state in km and km/s.
const mu=1.32712440041279419e11;
const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
const dot=(v,w)=>v[0]*w[0]+v[1]*w[1]+v[2]*w[2];
const unit=v=>v.map(c=>c/Math.hypot(...v));
export function guide({km:r,kms:v}){
 const h=cross(r,v),p=dot(h,h)/mu,radial=unit(r),tangent=cross(unit(h),radial);
 const e=cross(v,h).map((x,i)=>x/mu-radial[i]);
 return Array.from({length:241},(_,i)=>{
  const a=i*Math.PI/120;
  const d=radial.map((x,j)=>Math.cos(a)*x+Math.sin(a)*tangent[j]);
  const distance=p/(1+dot(e,d));
  return d.map(x=>distance*x);
 });
}
export function trace(paths,eye,right,up,forward,focal,ox,oy){
 return paths.map(path=>{
  let line='',start=true;
  for(const p of path){
   const delta=p.map((x,i)=>x-eye[i]),z=dot(delta,forward);
   if(z<1){start=true;continue}
   const x=ox+dot(delta,right)*focal/z,y=oy-dot(delta,up)*focal/z;
   line+=(start?'M':'L')+x.toFixed(1)+' '+y.toFixed(1);start=false;
  }
  return line;
 }).join('');
}
