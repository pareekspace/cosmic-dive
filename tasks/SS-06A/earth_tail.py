"""What Horizons does with Earth orientation after its prediction ends, from its own body-fixed +X axis.
Usage (project root): .sky-tools/spice/venv/bin/python tasks/SS-06A/earth_tail.py CACHE_DIR bulletinA.txt
Implied UT1-UTC = hour angle of +X against IAU 1976/80 sidereal time built from SPICE's true-of-date frame
(polar motion's small effect on +X longitude ignored). Also compares both files with the cached SPICE kernels."""
import datetime,json,re,sys,glob,numpy as np,spiceypy as s
for k in glob.glob('.sky-tools/spice/kernels/*'): s.furnsh(k)
s.lmpool(["FRAME_TOD=1400001","FRAME_1400001_NAME='TOD'","FRAME_1400001_CLASS=5","FRAME_1400001_CLASS_ID=1400001","FRAME_1400001_CENTER=399",
 "FRAME_1400001_RELATIVE='J2000'","FRAME_1400001_DEF_STYLE='PARAMETERIZED'","FRAME_1400001_FAMILY='TRUE_EQUATOR_AND_EQUINOX_OF_DATE'",
 "FRAME_1400001_PREC_MODEL='EARTH_IAU_1976'","FRAME_1400001_NUT_MODEL='EARTH_IAU_1980'","FRAME_1400001_ROTATION_STATE='ROTATING'"])
D,B=sys.argv[1:3]
def rows(n):
    r=json.load(open(f'{D}/{n}.json'))['result']; h,b=r.split('$$SOE'); print(n,re.findall(r'EOP (?:file|coverage)\s*:[^\n]*',h))
    return [(float(l.split(',')[0]),np.array([float(x) for x in l.split(',')[2:5]])) for l in b.split('$$EOE')[0].strip().split('\n')]
AS=206264.806
sep=lambda a,b:np.linalg.norm(np.cross(a,b))/np.linalg.norm(a)/np.linalg.norm(b)*AS
m=[]
for jd,v in rows('axis-301'): m.append(sep(v,s.pxform('MOON_ME','J2000',(jd-2451545)*86400)[:,0]))
print('Moon +X, Horizons ME vs DE440 kernel ME, year: max arcsec',round(max(m),3),'min',round(min(m),3))
P={}
for l in open(B):
    q=re.match(r'\s+(20\d\d)\s+(\d+)\s+(\d+)\s+(6\d{4})\s+([\d.-]+)\s+([\d.-]+)\s+([\d.-]+)\s*$',l)
    if q: P[int(q[4])]=float(q[7])
print('date | Horizons-SPICE ITRF93 " | implied UT1-UTC s | Bulletin A | difference "')
for jd,v in rows('axis-399'):
    et=(jd-2451545)*86400; c=''
    if et<859420800: c=f"{sep(v,s.pxform('ITRF93','J2000',et)[:,0]):.4f}"
    x=s.pxform('J2000','TOD',et)@v; ha=np.arctan2(x[1],x[0])
    utc=jd-69.184/86400; d=utc-2451545; f=((utc-.5)%1)*86400
    def gast(u):
        T=(d+u/86400)/36525; T0=T-((f+u)/86400)/36525
        g=24110.54841+8640184.812866*T0+.093104*T0**2-6.2e-6*T0**3+(f+u)*(1.002737909350795+5.9006e-11*T0-5.9e-15*T0**2)
        om=np.radians(125.04452-1934.136261*T); M=s.pxform('J2000','TOD',et)
        eps=np.radians(23.439291-.0130042*T)
        # nutation in longitude from the angle between true and mean equinox (truncated series)
        L=np.radians(280.4665+36000.7698*T); Lm=np.radians(218.3165+481267.8813*T)
        ls=np.radians(357.52772+35999.05034*T)
        dpsi=-17.1996*np.sin(om)-1.3187*np.sin(2*L)-.2274*np.sin(2*Lm)+.2062*np.sin(2*om)+.1426*np.sin(ls)+.0712*np.sin(np.radians(134.96298+477198.867398*T))
        return g/86400*2*np.pi+(dpsi*np.cos(eps)+.00264*np.sin(om))/AS
    e=(ha-gast(0)+np.pi)%(2*np.pi)-np.pi; u=e/(2*np.pi*1.002737909/86400)
    j=utc-2400000.5; b=P.get(round(j)); b=b if b is not None else float('nan')
    if (round(jd-2461403.5)%15==0) or 75<jd-2461403.5<100: print(f'{datetime.date(2026,12,29)+datetime.timedelta(round(jd-2461403.5))} {c or "-":>7} {u:.4f} {b:.4f} {(u-b)*15.041:.2f}')
