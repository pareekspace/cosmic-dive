import json,math,sys,numpy as np
S,R=sys.argv[1:3];B=json.load(open(S+'/blind.json'));P=json.load(open(R+'/blind_picks.json'));rng=np.random.default_rng(1)
O={'Tsiolkovskiy':(-20.38,128.97,.5),'Copernicus':(9.62,-20.08,.5),'Tycho':(-43.31,-11.36,.5),'Lyot':(50.47,29.34,1),'Lowell':(-51.96,-81.5,1),'Ptolemaeus':(-45.88,-157.6,1)}
def fit(p):
    A=np.c_[2*p,np.ones(len(p))];s=np.linalg.lstsq(A,(p**2).sum(1),rcond=None)[0];return np.array([s[0],s[1],math.sqrt(max(0,s[2]+s[0]**2+s[1]**2))])
def vec(la,lo):la,lo=map(math.radians,(la,lo));return np.array([math.cos(la)*math.cos(lo),math.cos(la)*math.sin(lo),math.sin(la)])
def off(b,e,n,o):
    la0,lo0=map(math.radians,b['centre']);c=math.radians(math.hypot(e,n));a=math.atan2(e,n);la=math.asin(math.sin(la0)*math.cos(c)+math.cos(la0)*math.sin(c)*math.cos(a));lo=lo0+math.atan2(math.sin(a)*math.sin(c)*math.cos(la0),math.cos(c)-math.sin(la0)*math.sin(la))
    la,lo=math.degrees(la),math.degrees(lo);return (lo-o[1])*math.cos(math.radians(o[0])),la-o[0],math.degrees(np.linalg.norm(vec(la,lo)-vec(*o[:2]))),la,lo
out={}
for n,o in O.items():
    b=B[n];s=b['half']/b['n']
    for k,p in P[n].items():
        p=np.array(p,float);p=np.c_[(p[:,0]-450)*s,(450-p[:,1])*s];f=fit(p);E,N,d,la,lo=off(b,f[0],f[1],o);res=np.std(np.hypot(p[:,0]-f[0],p[:,1]-f[1])-f[2]);M=[]
        for _ in range(4000):
            i=rng.permutation(len(p))[:max(5,len(p)*2//3)];g=fit(p[i]+rng.normal(0,max(.12 if o[2]<1 else .15,res*.7),(len(i),2)));M.append(off(b,g[0],g[1],o)[:3])
        M=np.array(M);u=math.sqrt(M[:,:2].var(0).mean());out[n+' '+k]=dict(lat=la,lon=lo,E=E,N=N,offset=d,u=u,limit=o[2])
        print(f'{n+" "+k:26} limit {o[2]}: centre {la:.2f},{lo:.2f} E{E:+.2f} N{N:+.2f} |{d:.2f}| +-{u:.2f} r{f[2]:.2f} scatter {res:.2f}; MC 5/95% {np.percentile(M[:,2],5):.2f}/{np.percentile(M[:,2],95):.2f}; {"PASS" if d<=o[2] else "OVER"}; crosses limit within 1u: {d+u>o[2]}')
json.dump(out,open(R+'/blind_fit.json','w'),indent=1)
