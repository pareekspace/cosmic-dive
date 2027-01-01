"""Fetch complete disjoint parallax intervals. Never use TOP or truncate a sky cell."""
import duckdb, subprocess, time, pathlib, xml.etree.ElementTree as ET
root=pathlib.Path(__file__).resolve().parents[1]
store=root/'cache/allsky'
store.mkdir(exist_ok=True,parents=True)
template=(root/'acquisition/allsky.adql').read_text()
endpoint='https://gaia.aip.de/tap/async'
# Bounded batches stay within the public service's statement timeout.
edges=[12,12.6,13,13.5,14.1,14.8,15.6,16.6,18,20,23,28,33,40,None]

def fetch(*args):
    return subprocess.check_output(['curl','--http1.1','-fsS','--max-time','180',*args])

def get(a,b):
    tag=f'{a}-{b}'
    query=template.replace('parallax >= 12',f'parallax >= {a}'+(f' AND parallax < {b}' if b else ''))
    jobpath=store/(tag+'.job')
    path=store/(tag+'.parquet')
    xml=store/(tag+'.xml')
    if not jobpath.exists():
        job=fetch(endpoint,'-d','REQUEST=doQuery','-d','LANG=ADQL','-d','FORMAT=csv','-d','PHASE=RUN','-d','MAXREC=500000','--data-urlencode','QUERY='+query,'-o','/dev/null','-w','%{redirect_url}').decode()
        assert job.startswith(endpoint+'/')
        jobpath.write_text(job)
    job=jobpath.read_text().strip()
    print(tag,job,flush=True)
    for _ in range(50):
        raw=xml.read_bytes() if xml.exists() else fetch('--retry','3',job)
        tree=ET.fromstring(raw)
        state=tree.findtext('{*}phase')
        if state in ('ERROR','ABORTED'):
            jobpath.rename(store/(tag+'.failed-'+job.split('/')[-1]))
            raise ValueError(tree.findtext('{*}errorSummary'))
        if state=='COMPLETED':
            xml.write_bytes(raw)
            break
        time.sleep(5)
    else: raise TimeoutError(job)
    params={p.get('id').lower():p.text for p in tree.findall('.//{*}parameter')}
    assert params['query'].split()==query.split()
    n=int(params['nrows'])
    assert 0<n<500000
    if not path.exists():
        tmp=store/(tag+'.part')
        fetch('-L','--retry','3','--compressed',job+'/results/parquet','-o',str(tmp))
        if duckdb.connect().execute("select count(*) from read_parquet(?)",[str(tmp)]).fetchone()[0] != n: raise ValueError("Row count mismatch")
        tmp.replace(path)
    print(n,flush=True)
    return path

if __name__=='__main__':
    from concurrent.futures import ThreadPoolExecutor
    def process(pair):
        a,b=pair
        return get(a,b)
    with ThreadPoolExecutor(2) as pool: list(pool.map(process, zip(edges,edges[1:])))
