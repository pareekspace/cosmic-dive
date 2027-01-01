"""Verify the published point data and selection independently of the drawing code."""
import struct, json, hashlib
from pathlib import Path
import duckdb
root=Path(__file__).resolve().parents[1]
src=root/'cache/allsky'
out=root/'public/dr4'
meta=json.loads((out/'provenance.json').read_text())
db=duckdb.connect()
raw={}
for part in meta['partitions']:
    path=src/part['file']
    assert hashlib.sha256(path.read_bytes()).hexdigest()==part['sha256']
    rows=db.execute('select source_id,ra,dec,parallax,phot_g_mean_mag,bp_rp from read_parquet(?)',[str(path)]).fetchall()
    assert len(rows)==part['rows']
    for sid,*values in rows:
        assert sid not in raw
        raw[sid]=values
assert len(raw)==meta['candidates']
seen=set()
for i in range(20):
    points=(out/f'points{i}.txt').read_text().splitlines()
    assert len(points)==5000
    for j in range(10):
        details=(out/f'info{i*10+j}.txt').read_text().splitlines()
        assert len(details)==500
        for k,line in enumerate(details):
            key,*fields=points[j*500+k].split()
            sid=int(key)
            assert line.split('\t')[0]==key and sid not in seen
            assert list(map(float,fields[:3]))==raw[sid][:3]
            # DuckDB writes float32 with the shortest decimal that round-trips.
            assert struct.pack('ff',*map(float,fields[3:]))==struct.pack('ff',*raw[sid][3:])
            seen.add(sid)
assert len(seen)==meta['rows']==100000
print('Every published ID, position and photometry pair matched its archive record.')
