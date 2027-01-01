// D4: swapped/reversed grids for every body, and margin left for the shipped grid.
import fs from 'fs';import {pathToFileURL} from 'url';const P=process.cwd()+'/public/';
const {orientationSampler}=await import(pathToFileURL(P+'orientation.js'));const {instance}=await WebAssembly.instantiate(fs.readFileSync(P+'sky.wasm'),{});
const G=()=>JSON.parse(fs.readFileSync(P+'orientation.json'));const conj=q=>[-q[0],-q[1],-q[2],q[3]];
const T={};for(const [a,b] of [[0,1],[0,2],[1,2]])T[`swap ${a}-${b}`]=g=>{[g.tracks[a].states,g.tracks[b].states]=[g.tracks[b].states,g.tracks[a].states]};
T.cycle=g=>{const s=g.tracks.map(t=>t.states);g.tracks.forEach((t,i)=>t.states=s[(i+1)%3])};
for(const i of [0,1,2]){T[`reverse ${i}`]=g=>g.tracks[i].states.reverse();T[`conjugate ${i}`]=g=>g.tracks[i].states=g.tracks[i].states.map(conj);T[`reverse+conjugate ${i}`]=g=>g.tracks[i].states=g.tracks[i].states.map(conj).reverse();T[`frozen ${i}`]=g=>g.tracks[i].states.fill(g.tracks[i].states[0])}
T['reverse all']=g=>g.tracks.forEach(t=>t.states.reverse());
let bad=0;for(const [k,f] of Object.entries(T)){const g=G();f(g);try{orientationSampler(instance.exports,g);bad++;console.log('ACCEPTED',k)}catch(e){console.log('rejected',k,'-',e.message)}}
console.log('accepted',bad,'of',Object.keys(T).length);
const s=orientationSampler(instance.exports,G());let n=0;for(let t=0;t<=86400;t+=.5){for(const m of s.sample(t).values())if(!m.every(Number.isFinite))throw t;n++}console.log('shipped grid accepted; samples valid',n,'over 0..86400 s');
const rad=Math.PI/180;for(const [i,ra,dec,rate] of [[0,0,89.85,360.98562],[1,269.995,66.539,13.17636],[2,317.65,52.87,350.89198]]){const q=G().tracks[i].states;const p=[Math.cos(dec*rad)*Math.cos(ra*rad),Math.cos(dec*rad)*Math.sin(ra*rad),Math.sin(dec*rad)];let a=0,b=0;q.forEach(([x,y,z,w],j)=>{a=Math.max(a,Math.hypot(2*(x*z-w*y)-p[0],2*(y*z+w*x)-p[1],1-2*(x*x+y*y)-p[2])/rad);if(j){const [c,d,e,f]=q[j-1];b=Math.max(b,Math.abs(2*Math.asin(w*e-z*f+x*d-y*c)/rad*144/rate-1))}});console.log('margin used track',i,'pole',a.toFixed(4),'deg; rate',b.toExponential(2))}
