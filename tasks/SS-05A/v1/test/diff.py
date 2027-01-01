import json,sys
a,b=[json.load(open(f)) for f in sys.argv[1:3]]; same=0
for k in b:
    if k not in a: print('missing',k); continue
    if a[k]==b[k]: same+=1; continue
    if isinstance(b[k],str): print(k,'TEXT\n   base:',b[k].replace('\n',' | ')[:900],'\n   cand:',a[k].replace('\n',' | ')[:900]); continue
    d=[f for f in b[k] if a[k][f]!=b[k][f]]; print(k,'differs in',d,{f:(b[k][f],a[k][f]) for f in d if f in('nav','rings','ruler','facts','title')} if len(str(d))<200 and k.split()[0]!='Jupiter' else '')
print('identical states',same,'of',len(b))
