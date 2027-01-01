import json,glob,re,sys,collections
O=sys.argv[1]
for s in '12':
  rows=[]
  for f in sorted(glob.glob(f'{O}/seam/sw{s}?.txt')):
    t=open(f).read();rows+=json.loads(t[t.index('['):t.index(']]')+2])
  for b in dict.fromkeys(r[0] for r in rows):
    d=collections.defaultdict(list)
    for r in rows:
      if r[0]==b:
        k=r[1];m=re.match(r'(.*?)( amp | x)(-?[\d.]+)$',k)
        if not m:print(f'{s}x {b}: clean {r[2]} lat {r[4]} sun {r[5]}');continue
        a=float(m[3]);d[m[1]+(' +' if a>0 else ' -')].append((abs(a),r[2]))
    for k,v in d.items():
      v.sort();hit=[a for a,l in v if l>8];print('   ',k,'weakest detected',hit[0] if hit else 'NONE','|',' '.join(f'{a:g}:{l}' for a,l in v))
bad=0
for s in '12':
  t=open(f'{O}/seam/ring{s}.txt').read()
  for r in json.loads(t[t.index('['):t.index(']')+1]):
    bad+=(r['changed']>0 and not r['predicted']); 
    if r['predicted'] or r['changed']:print(s+'x ring',r)
print('ring crops drawn but not predicted:',bad)
