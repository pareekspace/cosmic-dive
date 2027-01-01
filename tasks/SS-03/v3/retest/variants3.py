# Fixture edits, one per scratch copy of the v3 page. Project files are only symlinked.
import os,sys,json,shutil,subprocess,math
S,P=sys.argv[1],os.getcwd()+'/public';W=S+'/www';J=lambda:json.load(open(P+'/check-landmarks.json'))
def base(n,src=None):
    d=f'{W}/{n}';shutil.rmtree(d,ignore_errors=True);os.makedirs(d)
    for f in os.listdir(P):
        if f not in('maps','check-landmarks.json'):os.symlink(f'{P}/{f}',f'{d}/{f}')
    os.symlink(src or P+'/maps',d+'/maps');return d
F=lambda j,n:next(f for f in j['features'] if f['name']==n)
def shift(f,dx,dy=0):
    for p in f['outline']:p[0]+=dx;p[1]+=dy
def measured(f):f['lonE']=f['center'][0]*360/2048-180;f['lat']=90-f['center'][1]*360/2048
E={'c12':lambda j:F(j,'Tycho')['center'].__setitem__(0,F(j,'Tycho')['center'][0]+12),
'c40all':lambda j:[f['center'].__setitem__(0,f['center'][0]+40) for f in j['features']],
'c1':lambda j:F(j,'Lyot')['center'].__setitem__(1,F(j,'Lyot')['center'][1]+1),
'c01':lambda j:F(j,'Copernicus')['center'].__setitem__(0,F(j,'Copernicus')['center'][0]+.1),
'outpoint':lambda j:F(j,'Lowell')['outline'][3].__setitem__(0,F(j,'Lowell')['outline'][3][0]+2),
'outall':lambda j:shift(F(j,'Olympus Mons'),0,3),
'pic1':lambda j:F(j,'Tsiolkovskiy')['picture'].__setitem__(480,F(j,'Tsiolkovskiy')['picture'][480]+30),
'picswap':lambda j:F(j,'Lyot').__setitem__('picture',F(j,'Lowell')['picture']),
'radius':lambda j:F(j,'Tycho').__setitem__('radius_deg',F(j,'Tycho')['radius_deg']+.05),
'hash':lambda j:F(j,'Lowell').__setitem__('sha256','0'+F(j,'Lowell')['sha256'][1:]),
'missing':lambda j:j['features'].pop(),
'posfar':lambda j:F(j,'Tycho').__setitem__('lonE',-10.0),
'pos03':lambda j:F(j,'Tycho').__setitem__('lonE',F(j,'Tycho')['lonE']+.3),
'posmeas':lambda j:[measured(f) for f in j['features']],
'uncert':lambda j:[f.__setitem__('uncertainty_deg',.01) for f in j['features']]}
for n,f in E.items():
    d=base(n);j=J();f(j);json.dump(j,open(d+'/check-landmarks.json','w'))
def regen(n,f,maps):
    q=f'{S}/rb-{n}';shutil.rmtree(q,ignore_errors=True);os.makedirs(q+'/acquisition');os.makedirs(q+'/public');shutil.copy('acquisition/landmarks.rb',q+'/acquisition/');shutil.copytree(maps,q+'/public/maps')
    j=J();f(j);json.dump(j,open(q+'/public/check-landmarks.json','w'))
    print(n,subprocess.run(['ruby','--disable-gems',q+'/acquisition/landmarks.rb'],check=True,capture_output=True,text=True).stdout)
    shutil.copy(q+'/public/check-landmarks.json',base(n,maps)+'/check-landmarks.json')
regen('regen1',lambda j:shift(F(j,'Tycho'),1),P+'/maps')
regen('e2cons',lambda j:[shift(f,11) for f in j['features']],f'{W}/e2mm/maps')
