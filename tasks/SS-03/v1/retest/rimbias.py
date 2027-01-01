# Bias control: refit from start centres displaced by 0.3-1.2 deg in 8 directions. If the fit follows the
# image, the answers cluster at one place; if it follows the start, they track the displacement.
import sys,numpy as np,math
s=open(sys.argv[2]+'/rimfit.py').read()
s=s.replace("for s in((0,0),(.4,0),(-.4,0),(0,.4),(0,-.4)):","for s in STARTS:").replace("res.append((a,b,R1,keep.mean(),scat,*bs,kind))","res.append((a,b,R1,keep.mean(),scat,*bs,kind,s))").replace("range(40)","range(0)")
s=s.split("    good=[r for r")[0]+'''
    good=[r for r in res if r[3]>=.55];o=np.array([r[:2] for r in good]);z=np.array([r[8] for r in good])
    if len(o)<20: print(n,'too few');continue
    sl=[np.polyfit(z[:,i],o[:,i],1)[0] for i in(0,1)]
    # intercept at the self-consistent point: start = answer
    ic=[np.polyfit(z[:,i],o[:,i],1)[1] for i in(0,1)];fp=[ic[i]/(1-sl[i]) if sl[i]<.9 else float('nan') for i in(0,1)]
    print(f'{n:22} limit {lim}: pull E{sl[0]:.2f} N{sl[1]:.2f} (0 = image decides, 1 = start decides); fixed point E{fp[0]:+.2f} N{fp[1]:+.2f} |{math.hypot(*fp):.2f}|; all-start scatter {np.std(o[:,0]):.2f},{np.std(o[:,1]):.2f}; n={len(o)}')
'''
STARTS=[(0,0)]+[(d*math.sin(a),d*math.cos(a)) for d in(.3,.6,.9,1.2) for a in np.arange(8)*math.pi/4]
exec(s)
