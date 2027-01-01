"""Offline: Earth orientation if the last predicted values are held constant after 2027-03-26.
Usage (project root): .sky-tools/spice/venv/bin/python tasks/SS-06A/eop.py bulletinA.txt
bulletinA.txt: https://datacenter.iers.org/data/latestVersion/bulletinA.txt (24 Dec 2026 issue)"""
import re,sys,math
P={}
for l in open(sys.argv[1]):
    m=re.match(r'\s+(20\d\d)\s+(\d+)\s+(\d+)\s+(6\d{4})\s+([\d.-]+)\s+([\d.-]+)\s+([\d.-]+)\s*$',l)
    if m: P[int(m[4])]=tuple(float(m[k]) for k in (5,6,7))
end=61490 # 2027-03-26
d0=P[end]; worst=0
print('MJD days-past  dUT1(s)  spin"  polar"  total"  metres(equator)  BulletinA 1-sigma"')
for j in sorted(P):
    if j<end: continue
    x,y,u=P[j]; spin=(u-d0[2])*15.041067; pol=math.hypot(x-d0[0],y-d0[1]); t=math.hypot(spin,pol); worst=max(worst,t)
    if (j-end)%30==0 or j in(61763,): print(j,j-end,f'{u-d0[2]:.4f} {spin:.2f} {pol:.2f} {t:.2f} {t/206265*6378137:.0f} {.00025*(j-61398)**.75*15.04:.2f}')
print('worst',f'{worst:.2f}"')
def ut1(j): # Bulletin A formula, long-term trend with the conventional seasonal UT2-UT1
    T=2000+(j-51544.03)/365.2422; a=2*math.pi*T
    return -.1561-.00061*(j-61405)-(.022*math.sin(a)-.012*math.cos(a)-.006*math.sin(2*a)+.007*math.cos(2*a))
print('formula check at end-of-table',round(ut1(61763),4),P[61763][2])
u=ut1(61347); print('NAIF predict kernel holds UT1 from about 2026-11-03: formula value',round(u,3),
 '-> error by 2027-12-24 about',round(abs(P[61763][2]-u)*15.041,1),'"; at 2027-03-27',round(abs(P[61491][2]-u)*15.041,1),'"')
