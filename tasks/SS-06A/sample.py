"""Interpolation error against real Horizons rows. Usage: python tasks/SS-06A/sample.py CACHE_DIR
Rows between knots are withheld. H3 = cubic Hermite (runtime method); H5 = quintic Hermite with
acceleration from 4th-order differences of dense velocity; Cn = degree-n Chebyshev least squares."""
import json,sys,re,numpy as np
D=sys.argv[1]
def load(n):
    r=json.load(open(f'{D}/{n}.json'))['result']; h,b=r.split('$$SOE'); L=b.split('$$EOE')[0].strip().split('\n')
    a=np.array([[float(x) for x in l.split(',')[2:8]] for l in L]); jd=np.array([float(l.split(',')[0]) for l in L])
    return h,jd,a
PL={199:'Mercury',299:'Venus',399:'Earth',499:'Mars',599:'Jupiter',699:'Saturn',799:'Uranus',899:'Neptune'}
ORD=[199,299,399,499,599,699,799,899,301,401,402,501,502,503,504,601,602,603,604,605,606,608,701,702,703,704,705,801,802]
if len(sys.argv)<3:
    print('SPANS id | target source | center source | rows | min r km | max speed | est600 mm = r(wh)^4/384 worst over daily states | new-moon limit mm | longest dividing step meeting limit/2')
    tot=0
    for i in ORD:
        h,jd,a=load(f'span-{i}'); src=re.findall(r'\{source: ([^}]*)\}',h); r=np.linalg.norm(a[:,:3],axis=1)
        w=np.linalg.norm(np.cross(a[:,:3],a[:,3:]),axis=1)/r**2; e=(r*(w*600)**4/384).max()*1e6
        lim=max(10,2*e); lim={401:20000,402:200,301:10}.get(i,lim)
        st=[s for s in (600,900,1200,1800,3600,7200,10800,14400,21600) if e*(s/600)**4<=lim/2*1.0001]; s=max(st) if st else 600
        print(i,src,len(a),f'{r.min():.0f} {np.linalg.norm(a[:,3:],axis=1).max():.3f} {e:.3g}',f'{lim:.3g}' if i not in PL else '-',s if i not in PL else '-')
    sys.exit()
def H3(a,k,h):
    n=(len(a)-1)//k; K=a[::k][:n+1]; er=0; sq=0;c=0
    for j in range(1,k):
        t=j/k;u=1-t;p=K[:-1,:3]*(u*u*(1+2*t))+K[1:,:3]*(t*t*(1+2*u))+h*(t*u*u*K[:-1,3:]-t*t*u*K[1:,3:])
        d=np.linalg.norm(p-a[j::k,:3][:n],axis=1);er=max(er,d.max());sq+=(d*d).sum();c+=len(d)
    return er*1e6,(sq/c)**.5*1e6
def H5(a,k,h,dt):
    v=a[:,3:]; A=np.gradient(v,dt,axis=0,edge_order=2); A[2:-2]=(-v[4:]+8*v[3:-1]-8*v[1:-3]+v[:-4])/(12*dt)
    n=(len(a)-1)//k; K=a[::k][:n+1]; AK=A[::k][:n+1]; s=slice(1,n-1); er=0
    for j in range(1,k):
        t=j/k; b=[1-10*t**3+15*t**4-6*t**5,t-6*t**3+8*t**4-3*t**5,(t*t-3*t**3+3*t**4-t**5)/2,(t**3-2*t**4+t**5)/2,-4*t**3+7*t**4-3*t**5,10*t**3-15*t**4+6*t**5]
        p=b[0]*K[:-1,:3]+b[1]*h*K[:-1,3:]+b[2]*h*h*AK[:-1]+b[3]*h*h*AK[1:]+b[4]*h*K[1:,3:]+b[5]*K[1:,:3]
        er=max(er,np.linalg.norm(p-a[j::k,:3][:n],axis=1)[s].max())
    return er*1e6
def cheb(a,k,deg):
    n=(len(a)-1)//k; x=np.linspace(-1,1,k+1); fit=np.r_[0:k+1:2]; V=np.polynomial.chebyshev.chebvander(x,deg); pin=np.linalg.pinv(V[fit]); er=0
    for i in range(n):
        p=a[i*k:(i+1)*k+1,:3]; c=p[0]; er=max(er,np.linalg.norm(V@(pin@(p-c)[fit])-(p-c),axis=1)[1::2].max())
    return er*1e6
for n,dt,ks,ch in [('401-5m',300,(2,4),[(24,10),(48,16)]),('601-5m',300,(2,4,6),[(72,12),(144,18)]),('501-5m',300,(2,4,6,12),[(144,12),(288,20)]),
  ('301-30m',1800,(2,4,6),[(192,12)]),('599-30m',1800,(2,4),[(48,14)]),('899-1h',3600,(2,3,6),[(96,14)]),('399-1h',3600,(2,3,6),[(192,14)]),('199-1h',3600,(2,3,6),[(192,14)]),('802-1h',3600,(2,3,6,12),[(192,12)])]:
    h,jd,a=load('dense-'+n); out=[]
    for k in ks: m,r=H3(a,k,k*dt); q=H5(a,k,k*dt,dt) if k*dt<=43200 else 0; out.append(f'{k*dt//60}m H3 {m:.3g}/{r:.2g} H5 {q:.3g}')
    for k,g in ch: out.append(f'C{g}@{k*dt/3600:g}h {cheb(a,k,g):.3g} ({(g+1)*24*8766/(k*dt/3600)/1e6:.3f} MB/yr)')
    print(n,len(a),'max/rms mm |',' | '.join(out))
