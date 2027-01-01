# Direct rim fits on the source maps: per-azimuth edge, robust circle fit, bootstrap over azimuth blocks
# and repeated over edge definition, channel, start centre. Independent of rotation and of register().
import sys,numpy as np,math
exec(open(sys.argv[2]+'/landmarks.py').read().split('SITES=')[0])
rng=np.random.default_rng(3)
# name,map,lat,lon,limit,radius of the outline (deg), relative search band, edge kinds
T=[('Tycho rim','2k_moon',-43.31,-11.36,.5,1.40,.18),('Copernicus rim','2k_moon',9.62,-20.08,.5,1.55,.18),('Tsiolkovskiy rim','2k_moon',-20.38,128.97,.5,3.05,.15),
 ('Olympus edifice scarp','2k_mars',18.65,-133.8,1,4.75,.2),('Olympus caldera','2k_mars',18.65,-133.8,1,.7,.35),
 ('Arsia caldera ring','2k_mars',-8.35,-120.09,1,1.05,.35),('Arsia outer ring','2k_mars',-8.35,-120.09,1,2.3,.2),('Lyot outer rim','2k_mars',50.47,29.3,1,2.0,.2),('Lyot inner ring','2k_mars',50.47,29.3,1,1.15,.25)]
def circ(P):
    A=np.c_[2*P,np.ones(len(P))];s=np.linalg.lstsq(A,(P**2).sum(1),rcond=None)[0];return s[0],s[1],math.sqrt(max(0,s[2]+s[0]**2+s[1]**2))
for n,f,lat,lon,lim,rad,band in T:
    m=bmp(S+f'/maps/{f}.bmp');half=rad*1.7+1.6;st=.04;g,E,N=grid(m,lat,lon,half,st);k0=len(g)//2;az=np.radians(np.arange(0,360,3));res=[]
    for ch in(0,1,3):
        G=g.sum(2) if ch==3 else g[:,:,ch]
        def at(e,q):
            x=k0+e/st;y=k0-q/st;I=np.clip(x.astype(int),0,G.shape[1]-2);J=np.clip(y.astype(int),0,G.shape[0]-2);u=x-I;v=y-J
            return (1-v)*((1-u)*G[J,I]+u*G[J,I+1])+v*((1-u)*G[J+1,I]+u*G[J+1,I+1])
        for kind in('crest','dark','rise','fall'):
            for s in((0,0),(.4,0),(-.4,0),(0,.4),(0,-.4)):
                c=np.array(s,float);R0=rad;ok=True
                for it in range(12):
                    r=np.linspace(R0*(1-band),R0*(1+band),41)[:,None];q=at(c[0]+r*np.sin(az),c[1]+r*np.cos(az));q=q-q.mean(0)
                    w=max(.18,.1*rad)
                    d=at(c[0]+(r+w)*np.sin(az),c[1]+(r+w)*np.cos(az))-at(c[0]+(r-w)*np.sin(az),c[1]+(r-w)*np.cos(az))
                    v={'crest':q,'dark':-q,'rise':d,'fall':-d}[kind];i=v.argmax(0);rr=r[i,0];P=np.c_[c[0]+rr*np.sin(az),c[1]+rr*np.cos(az)]
                    keep=(i>1)&(i<39)
                    for _ in range(4):
                        if keep.sum()<30: ok=False;break
                        a,b,R1=circ(P[keep]);e=abs(np.hypot(P[:,0]-a,P[:,1]-b)-R1);keep=e<max(.08*rad,2*np.median(e))
                    if not ok:break
                    new=np.array([a,b]);
                    if np.hypot(*new)>rad+1: ok=False;break
                    if np.hypot(*(new-c))<.005:break
                    c=.5*c+.5*new;R0=min(max(R1,rad*.85),rad*1.15)
                if not ok:continue
                scat=np.std(np.hypot(P[keep,0]-a,P[keep,1]-b));B=[]
                for _ in range(40):
                    bl=rng.integers(0,12,12);ix=np.concatenate([np.arange(k*10,k*10+10) for k in bl]);ix=ix[keep[ix]]
                    if len(ix)>30:B.append(circ(P[ix])[:2])
                bs=np.std(B,0) if len(B)>5 else np.array([9,9]);res.append((a,b,R1,keep.mean(),scat,*bs,kind))
    good=[r for r in res if r[3]>=.55];
    if not good: print(f'{n:22} no stable fit');continue
    o=np.array([r[:7] for r in good]);med=np.median(o[:,:2],0);mad=1.4826*np.median(abs(o[:,:2]-med),0);bs=np.median(o[:,5:7],0);t=np.hypot(mad,bs);off=np.hypot(o[:,0],o[:,1])
    print(f'{n:22} limit {lim}: E{med[0]:+.2f} N{med[1]:+.2f} |{math.hypot(*med):.2f}| +-{math.hypot(*t)/math.sqrt(2):.2f} (method {mad.round(2)}, bootstrap {bs.round(2)}) r {np.median(o[:,2]):.2f}; {len(o)} fits, offsets 10-90%: {np.percentile(off,10):.2f}-{np.percentile(off,90):.2f}, inside limit {(off<=lim).mean()*100:.0f}%')
    for k in('crest','dark','rise','fall'):
        z=np.array([r[:4] for r in good if r[7]==k])
        if len(z): print(f'      {k:6} n={len(z):2} E{np.median(z[:,0]):+.2f} N{np.median(z[:,1]):+.2f} r{np.median(z[:,2]):.2f} azimuths used {np.median(z[:,3])*100:.0f}%')
