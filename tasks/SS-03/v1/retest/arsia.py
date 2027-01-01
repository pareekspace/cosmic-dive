import sys,numpy as np,math
src=open(sys.argv[2]+'/landmarks2.py').read().split('M=[255')[0];exec(src)
M=[255,0,255];Y=[255,255,0];C=[0,255,255]
def v2(lat,lon,half,ch,cs):
    im=view(lat,lon,half,ch,[]);k=(np.arange(401)-200)*half/200;E,N=np.meshgrid(k,k[::-1])
    for e,n,r,c in cs:
        d=np.hypot(E-e,N-n);im[abs(d-r)<half/200*.7]=c;im[d<half/80]=c
    return im
A=(-8.35,-120.09)
png(sys.argv[2]+'/arsia.png',np.concatenate([
 np.concatenate([v2(*A,5,0,[]),v2(*A,5,0,[(0,0,1,M),(0,-.8,1.05,Y),(0,-.8,2.3,Y)]),v2(*A,5,0,[(-.4,0,1.05,C),(-.4,0,2.3,C)])],1),
 np.concatenate([v2(18.65,-133.8,7,0,[(0,0,1,M),(-.2,0,4.75,Y)]),v2(18.65,-133.8,3,0,[(0,0,1,M),(.1,-.4,.7,Y)]),v2(50.47,29.3,3,3,[(0,0,1,M),(0,0,1.15,Y),(0,0,2,C)])],1)]))
