# Global circle vote with no start position: every edge pixel votes along its own gradient line (either sign,
# so directional shading does not bias it). Search +-2.5 deg. Control: crop displaced by a known 0.8 deg.
import sys,numpy as np,math
exec(open(sys.argv[2]+'/landmarks.py').read().split('SITES=')[0])
T=[('Tycho','2k_moon',-43.31,-11.36,.5,1.4),('Copernicus','2k_moon',9.62,-20.08,.5,1.55),('Tsiolkovskiy','2k_moon',-20.38,128.97,.5,3.05),
('Olympus edifice','2k_mars',18.65,-133.8,1,4.75),('Olympus caldera','2k_mars',18.65,-133.8,1,.7),('Arsia caldera r~1.05','2k_mars',-8.35,-120.09,1,1.05),('Arsia ring r~2.3','2k_mars',-8.35,-120.09,1,2.3),('Lyot rim','2k_mars',50.47,29.3,1,2.0),('Lyot inner ring','2k_mars',50.47,29.3,1,1.15)]
def smooth(G,s,st):
    k=np.arange(-int(3*s/st),int(3*s/st)+1)*st;w=np.exp(-k*k/2/s/s);w/=w.sum()
    G=np.apply_along_axis(lambda x:np.convolve(x,w,'same'),0,G);return np.apply_along_axis(lambda x:np.convolve(x,w,'same'),1,G)
def peak(m,lat,lon,rad,ch,sm,rl,rh,pw):
    st=.05;half=rad*rh+2.9;g,E,N=grid(m,lat,lon,half,st);G=smooth(g.sum(2) if ch==3 else g[:,:,ch],sm,st)
    gn,ge=np.gradient(G,st);gn=-gn;mag=np.hypot(ge,gn);mag[:6]=mag[-6:]=0;mag[:,:6]=mag[:,-6:]=0
    w=np.minimum(mag,np.percentile(mag,97))**pw;ue=ge/(mag+1e-9);un=gn/(mag+1e-9);H=np.zeros((101,101))
    k=mag>np.percentile(mag,50)
    for r in np.arange(rad*rl,rad*rh,.05):
        for s in(1,-1):
            x=E[k]+s*r*ue[k];y=N[k]+s*r*un[k];i=np.round((x+2.5)/.05).astype(int);j=np.round((y+2.5)/.05).astype(int);q=(i>=0)&(i<=100)&(j>=0)&(j<=100)
            H+=np.bincount(j[q]*101+i[q],w[k][q]/r,10201).reshape(101,101)
    H=smooth(H,max(.12,.07*rad),.05);j,i=np.unravel_index(H.argmax(),H.shape);return i*.05-2.5,j*.05-2.5,(H.max()-H.mean())/H.std()
for n,f,lat,lon,lim,rad in T:
    m=bmp(S+f'/maps/{f}.bmp');V=[(ch,sm,a,b,p) for ch in(0,1,3) for sm in(.1,.18) for a,b in((.8,1.2),(.88,1.12)) for p in(.5,1)]
    o=np.array([peak(m,lat,lon,rad,*v) for v in V]);c=np.array([peak(m,lat+.8,lon,rad,*v)[:2] for v in V]);c[:,1]+=.8
    med=np.median(o[:,:2],0);sd=1.4826*np.median(abs(o[:,:2]-med),0);off=np.hypot(o[:,0],o[:,1]);cm=np.median(c,0)
    print(f'{n:21} limit {lim}: E{med[0]:+.2f} N{med[1]:+.2f} |{math.hypot(*med):.2f}| sd {sd[0]:.2f},{sd[1]:.2f} range {off.min():.2f}-{off.max():.2f} inside {int((off<=lim).sum())}/{len(V)}; displaced-crop repeat E{cm[0]:+.2f} N{cm[1]:+.2f}; peak {np.median(o[:,2]):.1f} sigma')
