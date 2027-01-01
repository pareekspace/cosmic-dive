# Scratch copies of the candidate with deliberate faults. Project files are only symlinked.
import os,sys,json,shutil,subprocess,hashlib,numpy as np
S,P=sys.argv[1],os.getcwd()+'/public';W=S+'/www'
exec(open(S+'/lm.py').read().split('SITES=')[0])
def wbmp(p,a):
    h,w,_=a.shape;st=(w*3+3)//4*4;b=np.zeros((h,st),np.uint8);b[:,:w*3]=np.clip(a[::-1,:,::-1],0,255).astype(np.uint8).reshape(h,-1)
    import struct;open(p,'wb').write(b'BM'+struct.pack('<IHHI',54+h*st,0,0,54)+struct.pack('<IiiHHIIiiII',40,w,h,1,24,0,h*st,2835,2835,0,0)+b.tobytes())
def base(n):
    d=f'{W}/{n}';shutil.rmtree(d,ignore_errors=True);os.makedirs(d+'/maps')
    for f in os.listdir(P):
        if f!='maps':os.symlink(f'{P}/{f}',f'{d}/{f}')
    for f in os.listdir(P+'/maps'):os.symlink(f'{P}/maps/{f}',f'{d}/maps/{f}')
    return d
def put(p,write):
    if os.path.lexists(p):os.remove(p)
    write(p)
def rehash(d):
    j=json.load(open(P+'/check-landmarks.json'))
    for f in j['features']:f['sha256']=hashlib.sha256(open(f"{d}/maps/{f['file']}",'rb').read()).hexdigest()
    put(d+'/check-landmarks.json',lambda p:json.dump(j,open(p,'w')))
F=['8k_earth_daymap','2k_moon','2k_mars'];A={f:bmp(f'{S}/maps/{f}.bmp') for f in F}
def roll(d,axis,sign):
    for f in F:
        a=np.roll(A[f],sign*round(2*A[f].shape[1]/360),axis);wbmp(S+'/t.bmp',a);t=f'{d}/maps/{f}.jpg';os.remove(t)
        subprocess.run(['sips','-s','format','jpeg','-s','formatOptions','95',S+'/t.bmp','--out',t],check=True,stdout=subprocess.DEVNULL)
for n,ax,s in [('e2',1,1),('w2',1,-1),('n2',0,-1),('s2',0,1)]:d=base(n);roll(d,ax,s);rehash(d)
d=base('e2raw');roll(d,1,1)
for n,h in(('swap',1),('swapraw',0)):
    d=base(n)
    for a,b in(('2k_moon.jpg','2k_mars.jpg'),('2k_mars.jpg','2k_moon.jpg')):put(f'{d}/maps/{a}',lambda p,b=b:os.symlink(f'{P}/maps/{b}',p))
    if h:rehash(d)
def edit(n,f):
    d=base(n);j=json.load(open(P+'/check-landmarks.json'));f(j);put(d+'/check-landmarks.json',lambda p:json.dump(j,open(p,'w')));return d
def c(j):j['features'][0]['center'][0]+=12
def cm(j):next(f for f in j['features'] if f['name']=='Lowell')['center'][1]+=30
edit('centre',c);edit('centreall',lambda j:[f['center'].__setitem__(0,f['center'][0]+40) for f in j['features']])
# Outline moved 12 px and the developer's own script rerun, in a scratch copy
q=S+'/rb';shutil.rmtree(q,ignore_errors=True);os.makedirs(q+'/acquisition');shutil.copy('acquisition/landmarks.rb',q+'/acquisition/');shutil.copytree(P+'/maps',q+'/public/maps');shutil.copy(P+'/check-landmarks.json',q+'/public/')
r=lambda:subprocess.run(['ruby','--disable-gems',q+'/acquisition/landmarks.rb'],check=True,capture_output=True,text=True).stdout
print('RERUN UNCHANGED\n'+r(),'byte-identical:',open(q+'/public/check-landmarks.json','rb').read()==open(P+'/check-landmarks.json','rb').read())
j=json.load(open(q+'/public/check-landmarks.json'))
for p in j['features'][0]['outline']:p[0]+=12
json.dump(j,open(q+'/public/check-landmarks.json','w'));print('TYCHO OUTLINE +12 px\n'+r());d=base('outline');put(d+'/check-landmarks.json',lambda p:shutil.copy(q+'/public/check-landmarks.json',p))
# v1 page
d=base('v1');o='/private/tmp/claude-501/s/836658599449/scratchpad/before-ss03-v2/public'
for f in os.listdir(o):put(f'{d}/{f}',lambda p,f=f:os.symlink(f'{o}/{f}',p))
os.remove(d+'/check-landmarks.json')
