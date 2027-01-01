import sys,numpy as np,math
exec(open(sys.argv[2]+'/landmarks.py').read().split('SITES=')[0])
mo=bmp(S+'/maps/2k_moon.bmp');ma=bmp(S+'/maps/2k_mars.bmp')
def v(m,lat,lon,half,cs):
    n=300;g,E,N=grid(m,lat,lon,half,half/n);a=g.sum(2);k=np.polynomial.polynomial.polyvander2d(E.ravel()/half,N.ravel()/half,[1,1]);a=a-(k@np.linalg.lstsq(k,a.ravel(),rcond=None)[0]).reshape(a.shape)
    lo,hi=np.percentile(a,.5),np.percentile(a,99.5);im=np.repeat(((a-lo)*255/(hi-lo))[:,:,None],3,2);p=half/n
    for e,q,r,c in cs: d=np.hypot(E-e,N-q);im[abs(d-r)<p*.8]=c;im[d<p*3]=c
    t=np.arange(im.shape[1])*p-half;z=abs((t*2+.5)%1-.5)<p*1.2;im[-8:][:,z]=[255,255,0];im[:,:8][z[::-1]]=[255,255,0]
    return im[:600,:600]
W=[255,60,60];Y=[255,255,0];C=[0,255,255]
png(sys.argv[2]+'/views.png',np.concatenate([
 np.concatenate([v(mo,9.62,-20.08,3,[]),v(mo,9.62,-20.08,3,[(0,0,1.55,W),(.65,.25,1.55,C)]),v(ma,50.47,29.3,3.5,[])],1),
 np.concatenate([v(ma,50.47,29.3,3.5,[(0,0,1.99,W),(0,-.65,1.15,C),(-.5,0,2,Y)]),v(ma,-8.35,-120.09,4,[]),v(ma,-8.35,-120.09,4,[(0,0,1,W),(-.38,-.4,1.05,C),(0,-.9,1.05,Y)])],1)]))
