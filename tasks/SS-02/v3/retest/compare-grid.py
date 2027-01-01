# Compares grid-v1.json with grid-v3.json, 19 widths x 74 heights x 4 bodies.
import json,collections
A={(o['b'],o['w'],o['h']):o for o in json.load(open('grid-v1.json'))}
B={(o['b'],o['w'],o['h']):o for o in json.load(open('grid-v3.json'))}
print('layouts',len(A),len(B),A.keys()==B.keys())
def rng(k):
    d=collections.defaultdict(list)
    for b,w,h in k:d[b,w].append(h)
    return {f'{b} {w}':f'{v[0]}-{v[-1]} n={len(v)}' for (b,w),v in d.items()}
less=[(k,e) for k in B for e in B[k]['reach'] if B[k]['reach'][e][0]<A[k]['reach'][e][0]]
print('controls with fewer reachable points than v1:',len(less),less[:20])
print('missing controls',[k for k in B if set(A[k]['reach'])!=set(B[k]['reach'])][:5])
bl={v:[(k,e) for k in X for e in X[k]['reach'] if not X[k]['reach'][e][1]] for v,X in(('v1',A),('v3',B))}
for v in bl:
    d=collections.defaultdict(list)
    for k,e in bl[v]: d[e].append(k)
    print(v,'blocked control-layouts',len(bl[v]),'at 560+:',sum(k[2]>=560 for k,_ in bl[v]),'centre blocked',sum(1 for k,e in bl[v] if not (A if v=='v1' else B)[k]['reach'][e][2]))
    for e in d:
        c=collections.defaultdict(list)
        for b,w,h in d[e]: c[w].append((h,b))
        print('  ',e,{w:(min(x)[0],max(x)[0],sorted({y for _,y in x})) for w,x in c.items()})
print('tools under header/offscreen: v1',len([1 for k in A if not A[k]['toolsOk']]),'v3',[k for k in B if not B[k]['toolsOk']][:10])
w=[(k,A[k]['hid'],B[k]['hid']) for k in B if B[k]['hid']>A[k]['hid']+.05]
print('disk more hidden than v1:',len(w),w[:20])
for b in('Earth','Moon','Mars','Venus'):
    m=min((o['r']/o['h'],k) for k,o in B.items() if k[0]==b);print(b,'min radius/height',round(m[0],4),m[1],B[m[1]]['r'],'px')
sm=sorted((B[k]['r'],k) for k in B if k[0] in('Earth','Moon'));print('smallest px',sm[:6])
print('v3 hidden ranges',rng([k for k in B if B[k]['hid']>0 and k[0]=='Earth']))
print('v3 hidden >0 at 560+',[(k,B[k]['hid'],A[k]['hid'],B[k]['r']) for k in B if B[k]['hid']>0 and k[2]>=560 and k[0]=='Earth'])
print('Mars/Venus radius differs from v1',[(k,A[k]['r'],B[k]['r']) for k in B if k[0] in('Mars','Venus') and abs(A[k]['r']-B[k]['r'])>.1][:5])
for f in('lineX','textX','panelX'):
    n=[k for k in B if B[k][f] and not A[k][f]];g=[k for k in A if A[k][f] and not B[k][f]];s=[k for k in B if B[k][f] and A[k][f]]
    print(f,'v1',sum(bool(o[f]) for o in A.values()),'v3',sum(bool(o[f]) for o in B.values()),'new',rng(n),'gone',len(g),'new px',[(k,B[k][f]) for k in n][:40])
    if s:print('   max overlap both v1',max(A[k][f] for k in s),'v3',max(B[k][f] for k in s))
print('--- breakpoints')
for b in('Earth','Moon','Venus'):
  for w,hs in((375,(410,419,420,421,430,600,610,620,629,630,631,640)),(568,(320,419,420,421,629,630,631)),(760,(419,420,421,629,630,631)),(761,(419,420,421,629,630,631))):
    for h in hs:
        a,c=A.get((b,w,h)),B.get((b,w,h))
        if c and b=='Earth': print(b,w,h,'v1 r',a['r'],a['hid'],'| v3 r',c['r'],c['hid'],'toolsTop',a['toolsTop'],c['toolsTop'],'blocked',[e for e in c['reach'] if not c['reach'][e][1]])
print('--- landscape');
