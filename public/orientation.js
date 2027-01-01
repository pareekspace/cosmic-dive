// Body-fixed orientation of every body with a rotation model, on the shared TDB clock.
// Unit quaternions q = [x, y, z, w] with v_body = q v_ICRF q*. The Blood f64
// export interpolates and returns M, row by row: v_body = M v_ICRF.
import {bodies,WEEK,WEEKS} from './mars.js?v=week1';
const rad=Math.PI/180;
const vector=([ra,dec])=>[Math.cos(dec*rad)*Math.cos(ra*rad),Math.cos(dec*rad)*Math.sin(ra*rad),Math.sin(dec*rad)];

// Plausibility only, never used to compute orientation. The manifest gives the expected pole
// (ICRF degrees) and spin about +Z (degrees per day, negative for Venus, Uranus, its moons and
// Triton) at the start of each week, from the kernel's constants and not from its rotation code.
// The poles of Mimas, Tethys and Miranda move by up to 2.5 degrees over the coverage.
// Rejects swapped bodies, another week's rotation and reversed time, well-formed otherwise.
function turns({name,orientation:{states,step,expected,within_deg:within,margin}},index){
 const count=WEEK/step+1,from=vector(expected[index]),to=vector(expected[index+1]);
 if(!(states instanceof Float64Array)||states.length!==4*count)return false;
 for(let i=0;i<count;i++){
  const n=4*i,x=states[n],y=states[n+1],z=states[n+2],w=states[n+3],f=i/(count-1);
  if(!(Math.abs(Math.hypot(x,y,z,w)-1)<1e-14))return false;
  const pole=[2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)];
  if(!(Math.hypot(...pole.map((v,k)=>v-from[k]-f*(to[k]-from[k])))<=within*rad))return false;
  if(i===0)continue;
  const a=states[n-4],b=states[n-3],c=states[n-2],d=states[n-1];
  const rate=expected[index][2]+f*(expected[index+1][2]-expected[index][2]);
  // Continuous in sign, and no more than 29% beyond the expected turn, whose half a quaternion holds.
  if(!(a*x+b*y+c*z+d*w>Math.cos(1.29*Math.abs(rate)*step/86400/2*rad)))return false;
  // Turn about +Z since the previous state, in degrees per day.
  const turn=2*Math.asin(w*c-z*d+x*b-y*a)/rad*86400/step;
  if(!(Math.abs(turn/rate-1)<margin))return false;
 }
 return true;
}
const table=(expected)=>Array.isArray(expected)&&expected.length===WEEKS+1&&
 expected.every(row=>Array.isArray(row)&&row.length===3&&row.every(Number.isFinite)&&row[2]);

// Rejects a bad week outright. There is no fallback orientation.
export function orientationSampler(math,week){
 const {start,end,tracks,rotation,earthOrientation:earth}=week??{};
 if(week?.frame!=='ICRF'||week.time!=='TDB seconds from epoch'||week.epochJD_TDB!==2461403.5||week.correction!=='NONE'||
    week.interpolation?.rotation!=='slerp'||rotation?.direction!=='ICRF to body-fixed: v_body = q v q*'||rotation.order!=='x, y, z, w'||
    !Array.isArray(rotation.kernels)||rotation.kernels.length!==3||!rotation.kernels.every(k=>/^[a-f0-9]{64}$/.test(k?.sha256))||
    !/^eop\.\d{6}\.p\d{6}$/.test(earth?.file)||!Number.isFinite(earth.longRangeFrom)||
    !Number.isInteger(start/WEEK)||start<0||end!==start+WEEK||end>WEEK*WEEKS||
    !Array.isArray(tracks)||tracks.map(t=>t?.id).join()!==[...bodies.keys()].join())
  throw Error('Incompatible orientation or reference frame');
 for(const t of tracks){
  const {frame,name}=bodies.get(t.id),turn=t.orientation;
  if(frame?turn?.frame!==frame||typeof turn.model!=='string'||!turn.model||![600,1800,3600].includes(turn.step)||
     !(turn.within_deg<=(t.id===301?2:.2))||!(turn.margin<=(t.id===301?.01:.001))||
     !table(turn.expected)||!turns(t,start/WEEK):turn!==undefined)
   throw Error('Incompatible orientation of '+name);
 }
 const turning=tracks.filter(t=>t.orientation).map(t=>({id:t.id,...t.orientation}));
 return {
  start,end,
  sample(seconds){
   if(!Number.isFinite(seconds)||seconds<start||seconds>end)throw new RangeError('Time outside orientation data');
   return new Map(turning.map(({id,states,step})=>{
    const i=Math.min(Math.floor((seconds-start)/step),WEEK/step-1),t=(seconds-start)/step-i,n=4*i;
    return [id,Array.from({length:9},(_,k)=>math.sky_orientation(states[n],states[n+1],states[n+2],states[n+3],
     states[n+4],states[n+5],states[n+6],states[n+7],t,k))];
   }));
  }
 };
}
