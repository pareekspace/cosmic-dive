import sys,math,numpy as np
exec(open(sys.argv[1]+'/lm.py').read().split('SITES=')[0])
e8=bmp(S+'/maps/8k_earth_daymap.bmp');e4=(e8[::2,::2]+e8[1::2,::2]+e8[::2,1::2]+e8[1::2,1::2])/4
for n,lat,lon,de,dn in [('Comorin',8.078,77.541,0,-1),('Almadies',14.741,-17.53,-1,0),('Agulhas',-34.833,20.,0,-1)]:
    for tag,m in(('8192',e8),('4096',e4)):
        for crit in('g>b','r>b','halfway','quarter'):
            H,W,_=m.shape;s=360/W;x0=int((lon/360+.5)*W);y0=int((.5-lat/180)*H);h=int(1.5/s);c=m[y0-h:y0+h+1,x0-h:x0+h+1]
            a,b=np.percentile(c[:,:,0],8),np.percentile(c[:,:,0],85)
            L={'g>b':c[:,:,1]>c[:,:,2],'r>b':c[:,:,0]>c[:,:,2],'halfway':c[:,:,0]>(a+b)/2,'quarter':c[:,:,0]>a+(b-a)/4}[crit]
            seen=np.zeros_like(L);big=[]
            for j,i in zip(*np.nonzero(L)):
                if seen[j,i]:continue
                q=[(j,i)];seen[j,i]=1
                for u,v in q:
                    for y,x in((u+1,v),(u-1,v),(u,v+1),(u,v-1)):
                        if 0<=y<L.shape[0] and 0<=x<L.shape[1] and L[y,x] and not seen[y,x]:seen[y,x]=1;q.append((y,x))
                if len(q)>len(big):big=q
            P=np.array(big);la=90-(P[:,0]+y0-h+.5)*s;lo=(P[:,1]+x0-h+.5)*s-180;t=lo*de+la*dn;k=t>t.max()-s/2;a1=la[k].mean()+dn*s/2;o1=lo[k].mean()+de*s/2;dE=(o1-lon)*math.cos(math.radians(lat))
            print(f'{n:9}{tag} {crit:8} tip {a1:.3f},{o1:.3f} dE{dE:+.3f} dN{a1-lat:+.3f} |{math.hypot(dE,a1-lat):.3f}| texel {s:.3f}, tip width {k.sum()} px')
