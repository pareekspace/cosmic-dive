# Centre that maximises ring structure: between-radius variance / total variance of brightness around it.
# Spread over channel, radius range and dropping each azimuth quadrant = uncertainty. Map only.
import sys,numpy as np,math
exec(open(sys.argv[2]+'/landmarks.py').read().split('SITES=')[0])
from concurrent.futures import ProcessPoolExecutor
T=[('Tycho','2k_moon',-43.31,-11.36,1.4,.5,1.2),('Copernicus','2k_moon',9.62,-20.08,1.53,.5,1.2),('Tsiolkovskiy','2k_moon',-20.38,128.97,3.05,.5,1.6),
('Olympus edifice','2k_mars',18.65,-133.8,5,1,2),('Olympus caldera','2k_mars',18.65,-133.8,.8,1,1.2),('Arsia caldera','2k_mars',-8.35,-120.09,1.4,1,2),('Lyot','2k_mars',50.47,29.3,2,1,1.6)]
def run(a):
    n,f,lat,lon,rad,lim,se=a;m=bmp(S+f'/maps/{f}.bmp');half=rad*1.6+se+.2;st=max(.05,rad/40)
    g,E,N=grid(m,lat,lon,half,st);k0=len(g)//2;az=np.radians(np.arange(2,360,4));out=[]
    for ch in(0,1,3):
        G=g.sum(2) if ch==3 else g[:,:,ch]
        k=np.polynomial.polynomial.polyvander2d(E.ravel()/half,N.ravel()/half,[1,1]);G=G-(k@np.linalg.lstsq(k,G.ravel(),rcond=None)[0]).reshape(G.shape)
        for lo,hi in((.3,1.3),(.5,1.5),(.2,1.1)):
            r=np.arange(lo*rad,hi*rad,max(st,.05))[:,None]
            c=np.arange(-se,se+.01,.1);Q=np.zeros((5,len(c),len(c)))
            for i,a0 in enumerate(c):
                for j,b0 in enumerate(c):
                    x=k0+(a0+r*np.sin(az))/st;y=k0-(b0+r*np.cos(az))/st;I=x.astype(int);J=y.astype(int);u=x-I;v=y-J
                    q=(1-v)*((1-u)*G[J,I]+u*G[J,I+1])+v*((1-u)*G[J+1,I]+u*G[J+1,I+1])
                    for d in range(5):
                        z=q if d==4 else q[:,(az//(math.pi/2)).astype(int)!=d]
                        Q[d,i,j]=z.mean(1).var()/z.var()
            for d in range(5):
                i,j=np.unravel_index(Q[d].argmax(),Q[d].shape);out.append((c[i],c[j],Q[d].max(),abs(c[i])>se-.05 or abs(c[j])>se-.05))
    o=np.array(out);med=np.median(o[:,:2],0);mad=1.4826*np.median(abs(o[:,:2]-med),0)
    return f'{n:16} limit {lim}: median E{med[0]:+.2f} N{med[1]:+.2f} |{math.hypot(*med):.2f}| spread(1s) E{mad[0]:.2f} N{mad[1]:.2f}; {(np.hypot(o[:,0],o[:,1])<=lim).sum()}/{len(o)} variants inside limit; at search edge {int(o[:,3].sum())}; ring score {np.median(o[:,2]):.2f}'
if __name__=='__main__':
    import multiprocessing as mp
    with mp.get_context('fork').Pool(7) as p:
        for l in p.imap(run,T): print(l,flush=True)
