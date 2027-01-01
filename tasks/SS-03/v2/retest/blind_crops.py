# Unmarked crops whose centre is displaced from the official point by a hidden random amount (blind.json, not printed).
import sys,json,math,secrets,numpy as np
exec(open(sys.argv[1]+'/lm.py').read().split('SITES=')[0])
rng=np.random.default_rng(secrets.randbits(64))
F=[('Tsiolkovskiy','2k_moon',-20.38,128.97,3.04),('Copernicus','2k_moon',9.62,-20.08,1.58),('Lyot','2k_mars',50.47,29.3,1.99),('Lowell','2k_mars',-51.96,-81.5,1.71),('Ptolemaeus','2k_mars',-45.88,-157.6,1.40),('Tycho','2k_moon',-43.31,-11.36,1.42)]
B={};n=450
for name,f,lat,lon,rad in F:
    m=bmp(S+f'/maps/{f}.bmp');half=rad*1.55;a=rng.uniform(0,2*math.pi);d=rad*rng.uniform(.05,.3);e,q=d*math.sin(a),d*math.cos(a)
    la=lat+q;lo=lon+e/math.cos(math.radians(lat));B[name]=dict(centre=[la,lo],half=half,n=n)
    g,E,N=grid(m,la,lo,half,half/n);out=[]
    for ch in(3,0):
        G=g.sum(2) if ch==3 else g[:,:,1]
        k=np.polynomial.polynomial.polyvander2d(E.ravel()/half,N.ravel()/half,[1,1]);G=G-(k@np.linalg.lstsq(k,G.ravel(),rcond=None)[0]).reshape(G.shape)
        l,h=np.percentile(G,.7),np.percentile(G,99.3);im=np.repeat(((G-l)*255/(h-l))[:,:,None],3,2)[:900,:900]
        for t in range(0,900,50): L=22 if t%100==0 else 10;im[t:t+2,:L]=[255,255,0];im[t:t+2,-L:]=[255,255,0];im[:L,t:t+2]=[255,255,0];im[-L:,t:t+2]=[255,255,0]
        out.append(im)
    png(S+f'/blind-{name}.png',np.concatenate(out,1))
json.dump(B,open(S+'/blind.json','w'));print('written')
