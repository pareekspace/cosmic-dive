"""Offline: slerp error against knot spacing, one year, from cached kernels only.
Run from the project root: .sky-tools/spice/venv/bin/python tasks/SS-06A/orient.py
Error = rotation angle between slerped and direct SPICE matrices at 3 fractions of
400 random intervals (seed 6). Earth uses ITRF93 only inside the high-precision file."""
import glob, numpy as np, spiceypy as s
for k in glob.glob('.sky-tools/spice/kernels/*'): s.furnsh(k)
T0=(2461403.5-2451545)*86400; YEAR=365*86400
AS=180/np.pi*3600
B=[(199,'IAU_MERCURY'),(299,'IAU_VENUS'),(399,'ITRF93'),(301,'MOON_ME'),(499,'IAU_MARS')]
B+=[(i,'IAU_'+n) for i,n in [(401,'PHOBOS'),(402,'DEIMOS'),(599,'JUPITER'),(501,'IO'),(502,'EUROPA'),(503,'GANYMEDE'),(504,'CALLISTO'),
 (699,'SATURN'),(601,'MIMAS'),(602,'ENCELADUS'),(603,'TETHYS'),(604,'DIONE'),(605,'RHEA'),(606,'TITAN'),(608,'IAPETUS'),
 (799,'URANUS'),(705,'MIRANDA'),(701,'ARIEL'),(702,'UMBRIEL'),(703,'TITANIA'),(704,'OBERON'),(899,'NEPTUNE'),(801,'TRITON')]]
def ang(A,C):
    D=A@C.T; v=np.array([D[2,1]-D[1,2],D[0,2]-D[2,0],D[1,0]-D[0,1]])/2
    return np.arctan2(np.linalg.norm(v),(np.trace(D)-1)/2)*AS
def rot(D,f):   # D^f by axis-angle: identical to slerp
    v=np.array([D[2,1]-D[1,2],D[0,2]-D[2,0],D[1,0]-D[0,1]])/2; n=np.linalg.norm(v)
    a=np.arctan2(n,(np.trace(D)-1)/2); k=v/n; K=np.array([[0,-k[2],k[1]],[k[2],0,-k[0]],[-k[1],k[0],0]])
    return np.eye(3)+np.sin(a*f)*K+(1-np.cos(a*f))*K@K
H=[600,1800,3600,7200,10800,21600]
print('Nereid 802 pole in pck00011:',s.bodfnd(802,'POLE_RA'))
print('max arcsec by knot spacing; -- where a step turns > 120 deg\nbody frame deg/day '+' '.join(f'{h//60}m' for h in H))
for i,f in B:
    span=87*86400 if i==399 else YEAR; m=lambda t:s.pxform('J2000',f,T0+t)
    D=m(60)@m(0).T; rate=ang(D,np.eye(3))/3600*1440; out=[]
    for h in H:
        if rate*h/86400>120: out.append('--'); continue
        rng=np.random.default_rng(6); e=0
        for n in rng.integers(0,int(span//h),400):
            a=m(n*h); D=m((n+1)*h)@a.T
            for q in (.25,.5,.75): e=max(e,ang(rot(D,q)@a,m((n+q)*h)))
        out.append(f'{e:.2g}')
    print(i,f,f'{rate:.2f}',*out)
