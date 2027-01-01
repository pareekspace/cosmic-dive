"""Reproducible, density-preserving, HEALPix-stratified draw from complete DR4 slices."""
import json, hashlib, xml.etree.ElementTree as ET
from slices import root, store, template, edges, get, duckdb
from coverage_check import audit

data=store/'gaia-dr4.csv'
meta=store/'provenance.json'

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def build():
    db=duckdb.connect()
    parts=[]
    for lo,hi in zip(edges,edges[1:]):
        path=get(lo,hi)
        xml=ET.parse(path.with_suffix('.xml'))
        params={p.get('id'):p.text for p in xml.findall('.//{*}parameter')}
        count,pmin,pmax=db.execute('SELECT count(*),min(parallax),max(parallax) FROM read_parquet(?)',[str(path)]).fetchone()
        if count!=int(params['nrows']) or pmin<lo or (hi and pmax>=hi):
            raise ValueError('Incomplete or mismatched partition: '+str(path))
        parts.append(dict(file=path.name,sha256=sha(path),rows=count,query=params['query'],
                          job=path.with_suffix('.job').read_text().strip(),utc=xml.findtext('{*}endTime')))
    db.read_parquet([str(store/p['file']) for p in parts]).create_view('sources')
    count,unique,valid=db.execute("""SELECT count(*),count(distinct source_id),count(*) FILTER(
        WHERE designation='Gaia DR4 '||source_id AND ra>=0 AND ra<360 AND dec BETWEEN -90 AND 90
        AND parallax>=12 AND parallax_error>0 AND parallax_over_error>=20 AND ruwe<1.4
        AND visibility_periods_used>=12 AND NOT unreliable_astrometry AND NOT unreliable_g_photometry
        AND bp_rp IS NOT NULL AND phot_g_mean_mag IS NOT NULL AND phot_bp_mean_mag IS NOT NULL
        AND phot_rp_mean_mag IS NOT NULL AND random_index IS NOT NULL) FROM sources""").fetchone()
    if count!=unique or count!=valid or count<100000: raise ValueError((count,unique,valid))
    # Largest remainders avoid a forced flat density or rounded total.
    sql="""WITH ranked AS (
        SELECT *,source_id >> 53 AS cell,
          row_number() OVER(PARTITION BY source_id >> 53 ORDER BY random_index,source_id) AS seq
        FROM sources
    ), sizes AS (
        SELECT cell,count(*)*100000 AS mass FROM ranked GROUP BY cell
    ), quotas AS (
        SELECT cell,mass // {n} AS base,row_number() OVER(ORDER BY mass % {n} DESC,cell) AS priority FROM sizes
    )
    SELECT ranked.* EXCLUDE (cell,seq) FROM ranked JOIN quotas USING(cell)
    WHERE seq<=base+CASE WHEN priority<=100000-(SELECT sum(base) FROM quotas) THEN 1 ELSE 0 END
    ORDER BY random_index,source_id""".format(n=count)
    tmp=store/'selected.tmp'
    db.sql(sql).write_csv(str(tmp),header=True)
    stats=audit(tmp)
    if stats['rows']!=100000 or stats['occupied_order3']!=768 or stats['occupied_equal_area']!=384:
        raise ValueError('Coverage check failed; existing catalog not replaced')
    tmp.replace(data)
    info=dict(table='gaiadr4.gaia_source',mirror='https://gaia.aip.de/metadata/gaiadr4/gaia_source/',
        doi='10.17876/gaia/dr.4/1',credit='ESA/Gaia/DPAC via Gaia@AIP',license='CC BY-NC 3.0 IGO',
        query=template,selection=sql,candidates=count,rows=stats['rows'],sha256=sha(data),partitions=parts)
    meta.write_text(json.dumps(info,indent=2))
    print(count,'candidates;',stats['rows'],'selected')

def ensure():
    if not data.exists() or not meta.exists(): build()
    info=json.loads(meta.read_text())
    if info['query']!=template or sha(data)!=info['sha256']: raise ValueError('Sample or ADQL changed; rebuild first')

if __name__=='__main__': build()
