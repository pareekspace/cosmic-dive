"""Two independent sky coverage checks: Gaia nested HEALPix and measured directions."""
from collections import Counter
import csv, json, math, pathlib, statistics
root=pathlib.Path(__file__).resolve().parents[1]

def audit(file):
    cells=Counter()
    sky=Counter()
    density=Counter()
    ids=set()
    missing=0
    decs=[]
    parallax=[]
    with file.open() as f:
        for row in csv.DictReader(f):
            sid=int(row['source_id'])
            if sid in ids: raise ValueError('Duplicate ID')
            ids.add(sid)
            ra,dec,plx=map(float,(row['ra'],row['dec'],row['parallax']))
            if not (0<=ra<360 and -90<=dec<=90 and plx>0): raise ValueError(sid)
            decs.append(dec)
            parallax.append(plx)
            missing+=not row.get('radial_velocity')
            # Gaia source_id encodes nested order 12 above bit 34.
            cells[sid >> (35+2*(12-3))]+=1
            density[int(ra*144/360),min(71,int((1+math.sin(math.radians(dec)))*36))]+=1
            sky[int(ra/15), min(15,int((1+math.sin(math.radians(dec)))*8))]+=1
    counts=[cells[i] for i in range(768)]
    return dict(rows=len(ids),north=sum(x>0 for x in decs),south=sum(x<0 for x in decs),
        declination_deg=[min(decs),max(decs)],parallax_mas=[min(parallax),max(parallax)],
        density=[density[i,j] for j in reversed(range(72)) for i in reversed(range(144))],
        missing_rv=missing,occupied_order3=sum(x>0 for x in counts),occupied_equal_area=len(sky),
        min_median_max=[min(counts),statistics.median(counts),max(counts)],counts=counts)

if __name__=='__main__':
    before=audit(root/'cache/gaia-dr4.csv')
    after=audit(root/'cache/allsky/gaia-dr4.csv')
    for d in (before,after): print({k:v for k,v in d.items() if k not in ("counts","density")})
    assert after['rows']==100000 and after['occupied_order3']==768 and after['occupied_equal_area']==384
    (root/'public/dr4/coverage.json').write_text(json.dumps(dict(before=before,after=after)))
