// One planet's system on one TDB day, from the raw Horizons rows (own cubic between them). Environment: P (planet ID), DAY.
import {readFileSync} from 'node:fs';
const J=f=>JSON.parse(readFileSync(new URL('../../../../'+f,import.meta.url)));
export const P=+(process.env.P??799),DAYN=+(process.env.DAY??0),DATE=new Date(Date.UTC(2026,11,29+DAYN)).toISOString().slice(0,10);
export const list=J('public/ephemeris/manifest.json').bodies;
const cache=new Map();
export const raw=b=>{if(!cache.has(b.id))cache.set(b.id,J(b.raw).result.split('$$SOE')[1].split('$$EOE')[0].trim().split('\n').map(l=>l.split(',').slice(2,8).map(Number)));return cache.get(b.id)};
export const at=(b,t)=>{const R=raw(b),s=b.step,i=Math.min(R.length-2,Math.floor(t/s)),u=(t-i*s)/s;if(!u)return R[i];const a=R[i],c=R[i+1];return [0,1,2].map(k=>(1+2*u)*(1-u)**2*a[k]+u*(1-u)**2*s*a[k+3]+u*u*(3-2*u)*c[k]+u*u*(u-1)*s*c[k+3])};
export const body=id=>list.find(b=>b.id===id),day=id=>Array.from({length:145},(_,i)=>at(body(id),DAYN*86400+i*600));
export const grid={tracks:list.filter(b=>b.center===P).map(b=>({...b,states:day(b.id)}))},PN=body(P).name,SOL=grid.tracks[0]?.targetSolution,names=grid.tracks.map(t=>t.name),NUM=290*names.length;
export const JR={599:69911,699:58232,799:25362,899:24622,399:6371.0084}[P],PIT=P===699?.52:.12,states=day(P);
