# Map registration from extra compact features (coordinates: IAU Gazetteer values from the tester's memory, about 0.05 deg).
import sys,numpy as np,math
exec(open(sys.argv[2]+'/landmarks.py').read().split('SITES=')[0])
moon=bmp(S+'/maps/2k_moon.bmp');mars=bmp(S+'/maps/2k_mars.bmp');tiles=[]
def tile(m,lat,lon,half,rs,marks=()):
    g,E,N=grid(m,lat,lon,half,half/150);a=g.sum(2);lo,hi=np.percentile(a,1),np.percentile(a,99);im=np.repeat(((a-lo)*255/(hi-lo))[:,:,None],3,2);px=half/150
    for (r,e,n,c) in rs:
        d=np.hypot(E-e,N-n);im[abs(d-r)<px*.7]=c;im[d<px*1.5]=c
    return im[:301,:301]
C=[255,0,0];Y=[255,255,0];G=[0,255,255]
def cent(m,lat,lon,rad,sign):
    out=[]
    for w in(1.3,1.7,2.2):
        g,E,N=grid(m,lat,lon,rad*w+.6,.03);a=g.sum(2)*sign;d=np.hypot(E,N)
        ring=a[d>rad*w+.2];a=a-np.median(ring);e0=n0=0
        for _ in range(20):
            k=np.hypot(E-e0,N-n0)<rad*w;p=np.clip(a-.35*a[k].max(),0,None)*k;e0,n0=(E*p).sum()/p.sum(),(N*p).sum()/p.sum()
        out.append((e0,n0))
    return np.array(out)
r1=[];tot={'moon':[],'mars':[]}
for nm,body,lat,lon,km,sg in [('Kepler','moon',8.12,-38.01,29.5,1),('Aristarchus','moon',23.73,-47.49,40,1),('Proclus','moon',16.09,46.89,27,1),('Giordano Bruno','moon',35.97,102.89,22,1),('Byrgius A','moon',-24.54,-63.83,19,1),('Dionysius','moon',2.77,17.29,17.3,1),('Censorinus','moon',-.42,32.71,4,1),('Korolev','mars',72.77,164.58,81,1)]:
    m=moon if body=='moon' else mars;rad=max(km/2/(30.32 if body=='moon' else 59.27),.25)
    o=cent(m,lat,lon,rad,sg);e,n=o.mean(0);tot[body].append((e,n));print(f'{body} {nm:15} centroid E{e:+.2f} N{n:+.2f} |{math.hypot(e,n):.2f}| range {np.ptp(o,0).round(2)}')
    r1.append(tile(m,lat,lon,2,[(rad,0,0,C),(.05,e,n,Y)]))
t=np.array(tot['moon']);print('Moon mean',t.mean(0).round(3),'median',np.median(t,0).round(3),'sd',t.std(0,ddof=1).round(3))
r2=[tile(moon,9.62,-20.08,3,[(1.55,0,0,C)]),tile(moon,9.62,-20.08,3,[(1.55,.8,.2,Y)]),tile(moon,9.62,-20.08,3,[]),tile(moon,-43.31,-11.36,3,[]),tile(moon,51.62,-9.38,3,[(1.66,0,0,C)]),
 tile(mars,-5.37,137.81,3,[(1.3,0,0,C)]),tile(mars,-2.71,16.77,6,[(3.87,0,0,C)]),tile(mars,72.77,164.58,3,[(.69,0,0,C)])]
png(sys.argv[2]+'/registration.png',np.concatenate([np.concatenate(r1,1),np.concatenate(r2,1)]))
