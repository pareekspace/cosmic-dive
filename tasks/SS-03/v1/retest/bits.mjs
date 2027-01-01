import fs from 'fs';const L=async f=>(await WebAssembly.instantiate(fs.readFileSync(f),{})).instance.exports;
const a=await L(process.argv[2]),b=await L(process.argv[3]);console.log(Object.keys(a),Object.keys(b));
let x=1234567;const r=()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/2**32};const v=()=>(r()*2-1)*10**(r()*14);let bad=0;const f=new Float64Array(2),u=new BigUint64Array(f.buffer);
const eq=(p,q)=>{f[0]=p;f[1]=q;if(u[0]!==u[1])bad++};
for(let i=0;i<1e6;i++){const A=[r()*360,r()*180-90,r()*800,i%3];eq(a.sky_xyz(...A),b.sky_xyz(...A));const C=Array.from({length:9},v);eq(a.sky_relative(...C),b.sky_relative(...C))}
console.log('2,000,000 calls, bit differences',bad);
