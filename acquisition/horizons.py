"""Cache geometric Sun-centered Horizons vectors; preserve original response text."""
import json, subprocess, urllib.parse, pathlib, hashlib
root=pathlib.Path(__file__).resolve().parents[1]
cache=root/'cache/jpl'
cache.mkdir(exist_ok=True,parents=True)
bodies=[]
for code,name in [(399,'Earth'),(301,'Moon'),(199,'Mercury'),(299,'Venus'),(499,'Mars'),(599,'Jupiter'),(699,'Saturn'),(799,'Uranus'),(899,'Neptune')]:
    params=dict(format='json',COMMAND=code,EPHEM_TYPE='VECTORS',CENTER='500@10',TLIST='2461403.5',REF_PLANE='FRAME',OUT_UNITS='KM-S',CSV_FORMAT='YES',VEC_TABLE=2)
    url='https://ssd.jpl.nasa.gov/api/horizons.api?'+urllib.parse.urlencode(params,safe='@')
    path=cache/f'{code}.json'
    raw=path.read_bytes() if path.exists() else subprocess.check_output(['curl','-fsSL','--retry','3','--max-time','60',url])
    s=json.loads(raw)['result']
    for needle in (f'{name} ({code})','Center body name: Sun (10)','Reference frame : ICRF','2026-Dec-29 00:00:00.0000','KM-S','Output type     : GEOMETRIC cartesian states'):
        if needle.lower() not in s.lower(): raise ValueError((name,needle,s[:400]))
    fields=s.split('$$SOE')[1].split('$$EOE')[0].strip().split(',')
    assert float(fields[0])==2461403.5
    path.write_bytes(raw)
    xyz=list(map(float,fields[2:8]))
    bodies.append(dict(name=name,id=code,km=xyz[:3],kms=xyz[3:],url=url,sha256=hashlib.sha256(raw).hexdigest()))
    print(name,xyz[:3],flush=True)
bodies.append(dict(name='Sun',id=10,km=[0,0,0],kms=[0,0,0],origin=True))
(root/'public/horizons.json').write_text(json.dumps(dict(epoch='2026-12-29 00:00 TDB',frame='ICRF',center='Sun',bodies=bodies),indent=2))
