# Mars volcano crops, one channel each, stretched; Seixas coast profile. Uses helpers of landmarks.py.
import sys,numpy as np,math
src=open(sys.argv[2]+'/landmarks.py').read().split('SITES=')[0];exec(src)
m=bmp(S+'/maps/2k_mars.bmp')
def view(lat,lon,half,ch,rings):
    g,E,N=grid(m,lat,lon,half,half/200);a=g[:,:,ch] if ch<3 else g.sum(2)
    # remove slow shading
    k=np.polynomial.polynomial.polyvander2d(E.ravel()/half,N.ravel()/half,[2,2]);c=np.linalg.lstsq(k,a.ravel(),rcond=None)[0];a=a-(k@c).reshape(a.shape)
    lo,hi=np.percentile(a,1),np.percentile(a,99);im=np.repeat(((a-lo)*255/(hi-lo))[:,:,None],3,2);d=np.hypot(E,N);px=half/200
    for r,col in rings: im[abs(d-r)<px*.8]=col
    im[(abs(E)<px*.7)&(d<half*.04)]=[255,0,0];im[(abs(N)<px*.7)&(d<half*.04)]=[255,0,0]
    # 1-degree ticks on both edges
    im[-10:][:,abs(((np.arange(401)-200)*px+.5)%1-.5)<px*.6]=[255,255,0];im[:, :10][abs(((np.arange(401)-200)*px+.5)%1-.5)<px*.6]=[255,255,0]
    return im
M=[255,0,255]
rows=[]
for ch in(0,3):
    rows.append(np.concatenate([view(18.65,-133.8,8,ch,[(1,M)]),view(18.65,-133.8,3,ch,[(1,M)]),view(-8.35,-120.09,6,ch,[(1,M)]),view(-8.35,-120.09,3,ch,[(1,M)]),view(50.47,29.3,4,ch,[(1,M),(2,[0,255,255])])],1))
png(sys.argv[2]+'/mars.png',np.concatenate(rows))
E8=bmp(S+'/maps/8k_earth_daymap.bmp');s=360/8192
for lat in np.arange(-6.6,-7.95,-.0879):
    j=int((.5-lat/180)*4096);r=E8[j,int((-35.6/360+.5)*8192):int((-34/360+.5)*8192)];k=np.nonzero(r[:,1]>r[:,2])[0];
    k=k[k<np.argmax(np.r_[(r[:,2]>r[:,1]+25),True]) + 0] if 0 else k
    print(f'{lat:.2f} easternmost land lon {(int((-35.6/360+.5)*8192)+k.max()+1)*s-180:.3f}')
