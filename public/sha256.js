// SHA-256 (FIPS 180-4) as lowercase hex. The browser's own version exists only on HTTPS and
// localhost; elsewhere, such as a phone on the local network, the same digest is computed here.
const fraction=(x,root)=>{const y=x**(1/root);return Math.floor((y-Math.floor(y))*2**32)|0};
const primes=[];
for(let n=2;primes.length<64;n++)if(primes.every(p=>n%p))primes.push(n);
const K=primes.map(p=>fraction(p,3)),START=primes.slice(0,8).map(p=>fraction(p,2));

export function sha256(bytes){
 const size=bytes.length,padded=new Uint8Array((size+72>>6)*64),view=new DataView(padded.buffer);
 padded.set(bytes);padded[size]=128;
 view.setUint32(padded.length-8,Math.floor(size/2**29));view.setUint32(padded.length-4,size*8>>>0);
 const h=Int32Array.from(START),w=new Int32Array(64);
 for(let at=0;at<padded.length;at+=64){
  for(let i=0;i<16;i++)w[i]=view.getInt32(at+4*i);
  for(let i=16;i<64;i++){
   const x=w[i-15],y=w[i-2];
   w[i]=w[i-16]+w[i-7]+((x>>>7|x<<25)^(x>>>18|x<<14)^x>>>3)+((y>>>17|y<<15)^(y>>>19|y<<13)^y>>>10);
  }
  let [a,b,c,d,e,f,g,k]=h;
  for(let i=0;i<64;i++){
   const s=k+((e>>>6|e<<26)^(e>>>11|e<<21)^(e>>>25|e<<7))+(e&f^~e&g)+K[i]+w[i]|0;
   const t=((a>>>2|a<<30)^(a>>>13|a<<19)^(a>>>22|a<<10))+(a&b^a&c^b&c)|0;
   k=g;g=f;f=e;e=d+s|0;d=c;c=b;b=a;a=s+t|0;
  }
  [a,b,c,d,e,f,g,k].forEach((v,i)=>h[i]+=v);
 }
 return [...h].map(v=>(v>>>0).toString(16).padStart(8,'0')).join('');
}

export async function digest(bytes,subtle=globalThis.crypto?.subtle){
 if(!subtle)return sha256(bytes);
 return [...new Uint8Array(await subtle.digest('SHA-256',bytes))].map(v=>v.toString(16).padStart(2,'0')).join('');
}
