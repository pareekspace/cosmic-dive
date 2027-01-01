# python mercury.py <map.bmp> <out dir>  True-shape crops of the shipped Mercury map, axis ticks in map pixels.
import numpy as np,struct,sys
def rd(f):
    b=open(f,'rb').read();o,=struct.unpack('<I',b[10:14]);w,h=struct.unpack('<ii',b[18:26]);bp,=struct.unpack('<H',b[28:30]);s=(w*bp//8+3)//4*4
    a=np.frombuffer(b,np.uint8,s*abs(h),o).reshape(abs(h),s)[:,:w*bp//8].reshape(abs(h),w,bp//8)[:,:,:3].astype(float).sum(2);return a[::-1] if h>0 else a
def wr(f,a):
    h,w=a.shape;s=(w*3+3)//4*4;d=np.zeros((h,s),np.uint8);d[:,:w*3]=np.repeat(a[::-1].astype(np.uint8)[:,:,None],3,2).reshape(h,-1)
    open(f,'wb').write(b'BM'+struct.pack('<IHHI',54+d.size,0,0,54)+struct.pack('<IiiHHIIiiII',40,w,h,1,24,0,d.size,2835,2835,0,0)+d.tobytes())
A=rd(sys.argv[1]);H,W=A.shape;P=360/W
def bil(x,y):
    i=np.floor(x).astype(int);j=np.clip(np.floor(y).astype(int),0,H-2);u=x-i;v=y-j
    return (1-v)*((1-u)*A[j,i%W]+u*A[j,(i+1)%W])+v*((1-u)*A[j+1,i%W]+u*A[j+1,(i+1)%W])
def crop(name,lat,lonE,half,n=800):
    g=(np.arange(n)+.5)/n*2-1;E,N=np.meshgrid(g*half,-g*half);y=(90-(lat+N))/P-.5;x=((lonE+E/np.cos(np.radians(lat)))+180)/P-.5
    z=bil(x,y);lo,hi=np.percentile(z,[1,99.5]);im=np.clip((z-lo)/(hi-lo),0,1)*255
    for k in range(-int(half),int(half)+1): # 1 deg ticks along the frame, east and north of the crop centre
        q=int((k/half+1)/2*n);q=min(max(q,1),n-2);l=30 if k==0 else 14
        im[:l,q-1:q+1]=255;im[-l:,q-1:q+1]=255;im[n-q-1:n-q+1,:l]=255;im[n-q-1:n-q+1,-l:]=255
    wr(f'{sys.argv[2]}/{name}.bmp',im)
if __name__=='__main__':
    # crop centres are offset from the published points by a hidden seeded amount
    r=np.random.default_rng(7)
    import json
    off={}
    for n,lat,lon,h in (('debussy',-33.95,12.54,4),('hokusai',57.84,16.65,5),('kuiper',-11.34,-31.32,4),('debussy-wide',-33.95,12.54,12),('hokusai-wide',57.84,16.65,14),('kuiper-wide',-11.34,-31.32,12)):
        o=r.uniform(-.3,.3,2)*h;off[n]=[lat,lon,h,*o];crop(n,lat+o[0],lon+o[1]/np.cos(np.radians(lat)),h)
    json.dump(off,open(sys.argv[2]+'/offsets.json','w'))
