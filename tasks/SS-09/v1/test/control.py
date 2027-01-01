"""Negative control. control.py PLAN LATE_PLAN makes the plan one second late; control.py RESULT prints what compare.py found."""
import json,sys
if len(sys.argv)==3:
    p=json.load(open(sys.argv[1]))
    for c in p['cases']+p['axes']+p['spice']:
        if c.get('kind')!='seam':c['t']+=1 if c['t']<7862399 else -1
    json.dump(p,open(sys.argv[2],'w'))
else:
    r=json.load(open(sys.argv[1]));over=[t for t in r['positions'] if t['ratio']>1]
    print('Control, clock wrong by 1 s:',len(over),'of',len(r['positions']),'position pairs over the limit;',sum(o['axes_max']>o['limit'] for o in r['orientation']),'of',len(r['orientation']),'orientations over the limit;',len(r['failures']),'failures reported')
