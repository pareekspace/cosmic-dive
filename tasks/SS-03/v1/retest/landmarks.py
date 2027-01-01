# Gate E: locate features in the source maps only (no rotation model involved). Tester's own code.
import numpy as np,struct,zlib,sys,math
S=sys.argv[1]
def bmp(f):
    b=open(f,'rb').read();off,=struct.unpack('<I',b[10:14]);w,h=struct.unpack('<ii',b[18:26]);bpp,=struct.unpack('<H',b[28:30]);n=bpp//8;st=(w*n+3)//4*4
    a=np.frombuffer(b,np.uint8,st*abs(h),off).reshape(abs(h),st)[:,:w*n].reshape(abs(h),w,n)[:,:,[2,1,0]]
    return (a if h<0 else a[::-1]).astype(float)
def png(f,a):
    a=np.clip(a,0,255).astype(np.uint8);h,w,_=a.shape
    c=lambda t,d:struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d))
    open(f,'wb').write(b'\x89PNG\r\n\x1a\n'+c(b'IHDR',struct.pack('>IIBBBBB',w,h,8,2,0,0,0))+c(b'IDAT',zlib.compress(b''.join(b'\0'+r.tobytes() for r in a)))+c(b'IEND',b''))
def samp(m,lat,lon):
    H,W,_=m.shape;x=(lon/360+.5)*W-.5;y=(.5-lat/180)*H-.5
    i=np.floor(x).astype(int);j=np.clip(np.floor(y).astype(int),0,H-2);u=(x-i)[...,None];v=(y-j)[...,None]
    g=lambda a,b:m[b,a%W]
    return (1-v)*((1-u)*g(i,j)+u*g(i+1,j))+v*((1-u)*g(i,j+1)+u*g(i+1,j+1))
def grid(m,lat,lon,half,step):
    # local tangent offsets east/north in degrees on the sphere
    k=np.arange(-half,half+step/2,step);E,N=np.meshgrid(k,k[::-1])
    c=np.radians(np.hypot(E,N));az=np.arctan2(E,N);p=math.radians(lat)
    la=np.arcsin(math.sin(p)*np.cos(c)+math.cos(p)*np.sin(c)*np.cos(az))
    lo=math.radians(lon)+np.arctan2(np.sin(az)*np.sin(c)*math.cos(p),np.cos(c)-math.sin(p)*np.sin(la))
    return samp(m,np.degrees(la),np.degrees(lo)),E,N
SITES=[('Tycho','2k_moon',-43.31,-11.36,1.4,.5),('Copernicus','2k_moon',9.62,-20.08,1.53,.5),('Tsiolkovskiy','2k_moon',-20.38,128.97,3.05,.5),
 ('Olympus','2k_mars',18.65,-133.8,.7,1),('Arsia','2k_mars',-8.35,-120.09,.95,1),('Lyot','2k_mars',50.47,29.3,2.0,1)]
maps={}
for n,f,lat,lon,rad,lim in SITES:
    m=maps.setdefault(f,bmp(S+f'/maps/{f}.bmp'));half=max(rad*2.2,3);step=.03
    g,E,N=grid(m,lat,lon,half+1.6,step);G=g.sum(2)
    ang=np.radians(np.arange(0,360,3));res=[]
    k0=len(G)//2
    def at(e,n):
        x=k0+e/step;y=k0-n/step;i=np.floor(x).astype(int);j=np.floor(y).astype(int);u=x-i;v=y-j
        return (1-v)*((1-u)*G[j,i]+u*G[j,i+1])+v*((1-u)*G[j+1,i]+u*G[j+1,i+1])
    # method 1: circle with the strongest one-signed radial brightness step (both signs), median over azimuth quadrant-balanced
    cs=np.arange(-1.5,1.501,.1)
    for sign in (1,-1):
        best=(-1e9,)
        for r in np.arange(rad*.75,rad*1.25,rad*.05):
            for a in cs:
                for b in cs:
                    q=lambda rr:at(a+rr*np.sin(ang),b+rr*np.cos(ang))
                    s=sign*(q(r+.12)-q(r-.12)).mean()
                    if s>best[0]: best=(s,a,b,r)
        res.append(('ring'+('+' if sign>0 else '-'),best[1],best[2],best[3]))
    # method 2: point symmetry (rotational average residual) about the centre within 1.15 rad
    best=(9e9,)
    for a in cs:
        for b in cs:
            v=0;w=0
            for r in np.arange(.2,rad*1.2,.12):
                q=at(a+r*np.sin(ang),b+r*np.cos(ang));v+=((q-q.mean())**2).sum()*r;w+=len(q)*r
            v/=w
            if v<best[0]:best=(v,a,b)
    res.append(('axisym',best[1],best[2],0))
    print(f'{n:13} limit {lim}  '+'  '.join(f'{k}: E{a:+.2f} N{b:+.2f} |{math.hypot(a,b):.2f}|'+(f' r{r:.2f}' if r else '') for k,a,b,r in res))
    # enlarged crop: magenta cross at the published position, limit circle, nominal rim dotted, 0.5 deg ticks
    g,E,N=grid(m,lat,lon,half,half/300);im=g.copy();lo,hi=np.percentile(im,1),np.percentile(im,99);im=(im-lo)*255/(hi-lo)
    d=np.hypot(E,N);px=half/300
    im[abs(d-lim)<px]=[255,0,255];im[(abs(d-rad)<px)&(np.round(np.degrees(np.arctan2(E,N))/4)%2==0)]=[0,255,255]
    im[(abs(E)<px*.7)&(d<.15)]=[255,0,0];im[(abs(N)<px*.7)&(d<.15)]=[255,0,0]
    im[-12:][:,(np.abs((np.arange(im.shape[1])*px)%.5)<px)]=[255,255,0]
    png(S+f'/crop-{n}.png',im);maps[n]=im
row=lambda a:np.concatenate([maps[k] for k in a],1)
png(R:=sys.argv[2]+'/craters.png',np.concatenate([row(['Tycho','Copernicus','Tsiolkovskiy']),row(['Olympus','Arsia','Lyot'])]))
# Earth: extreme land pixel near the published cape, full 8192 map and 2x2-averaged 4096 map (runtime size)
e8=bmp(S+'/maps/8k_earth_daymap.bmp');e4=(e8[::2,::2]+e8[1::2,::2]+e8[::2,1::2]+e8[1::2,1::2])/4
for n,lat,lon,(de,dn) in [('Agulhas',-34.833,20.,(0,-1)),('Almadies',14.741,-17.53,(-1,0)),('Seixas',-7.149,-34.797,(1,0))]:
    for tag,m in(('8192',e8),('4096',e4)):
        for crit in('g>b','r>b','lum'):
            H,W,_=m.shape;s=360/W;x0=int((lon/360+.5)*W);y0=int((.5-lat/180)*H);h=int(1.5/s)
            c=m[y0-h:y0+h+1,x0-h:x0+h+1]
            if crit=='lum':
                sea=np.percentile(c[:,:,0],10);land=np.percentile(c[:,:,0],90);L=c[:,:,0]>(sea+land)/2
            else: L=c[:,:,1 if crit=='g>b' else 0]>c[:,:,2]
            # largest 4-connected component
            seen=np.zeros_like(L);big=[]
            for j,i in zip(*np.nonzero(L)):
                if seen[j,i]:continue
                q=[(j,i)];seen[j,i]=1
                for a,b in q:
                    for y,x in((a+1,b),(a-1,b),(a,b+1),(a,b-1)):
                        if 0<=y<L.shape[0] and 0<=x<L.shape[1] and L[y,x] and not seen[y,x]: seen[y,x]=1;q.append((y,x))
                if len(q)>len(big):big=q
            P=np.array(big);la=90-(P[:,0]+y0-h+.5)*s;lo=(P[:,1]+x0-h+.5)*s-180
            # land pixels' outer edge
            t=lo*de+la*dn;k=t>t.max()-s/2;la1=la[k].mean()+dn*s/2;lo1=lo[k].mean()+de*s/2
            dE=(lo1-lon)*math.cos(math.radians(lat));dN=la1-lat
            print(f'{n:9}{tag} {crit}: tip {la1:.3f},{lo1:.3f}  dE {dE:+.3f} dN {dN:+.3f} |{math.hypot(dE,dN):.3f}| texel {s:.3f}')
