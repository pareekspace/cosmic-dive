"""Download and validate an immutable ESA TAP result. No derived science here."""
import csv, datetime, gzip, hashlib, json, pathlib, subprocess, time
root = pathlib.Path(__file__).resolve().parents[1]
cache = root/'cache'
cache.mkdir(exist_ok=True)
query = (root/'acquisition/sample.adql').read_text()
url = 'https://gea.esac.esa.int/tap-server/tap/async'
data = cache/'gaia-dr4.csv'
meta = cache/'provenance.json'
jobfile = cache/'job.json'

def request(*args):
    return subprocess.check_output(['curl','-fsS','--max-time','240',*args])

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def download():
    if data.exists() and meta.exists():
        info=json.loads(meta.read_text())
        if info['query'] != query or info['sha256'] != digest(data):
            raise ValueError('Cache or query changed; move old cache before refreshing')
        return
    if jobfile.exists() and json.loads(jobfile.read_text())['query']==query:
        job=json.loads(jobfile.read_text())['job']
    else:
        reply=request(url,'-d','REQUEST=doQuery','-d','LANG=ADQL','-d','FORMAT=csv',
                      '-d','PHASE=RUN','-d','MAXREC=100000','--data-urlencode','QUERY='+query)
        job=reply.decode().split('Location:')[-1].strip()
        assert job.startswith(url+'/')
        jobfile.write_text(json.dumps(dict(job=job,query=query)))
    print(job,flush=True)
    for _ in range(240):
        phase=request(job+'/phase').decode().strip()
        if phase=='COMPLETED': break
        if phase in ('ERROR','ABORTED'):
            jobfile.unlink()
            raise RuntimeError(request(job+'/error').decode())
        time.sleep(5)
    else: raise TimeoutError('Re-run to resume pending TAP job')
    tmp=cache/'result.part'
    request('--retry','3','--compressed','-L',job+'/results/result','-o',str(tmp))
    if tmp.open("rb").read(2)==b'\x1f\x8b':
        tmp.write_bytes(gzip.decompress(tmp.read_bytes()))
    with tmp.open() as src:
        reader=csv.DictReader(src)
        ids=set()
        for row in reader:
            sid=row['source_id']
            assert row['designation']=='Gaia DR4 '+sid and sid.isdigit() and sid not in ids
            assert float(row['parallax'])>=2 and float(row['parallax_error'])>0 and float(row['parallax_over_error'])>=20
            assert float(row['ruwe'])<1.4 and int(row['visibility_periods_used'])>=12
            assert row['unreliable_astrometry']==row['unreliable_g_photometry']=='false'
            for col in ('ra','dec','phot_g_mean_mag','bp_rp','phot_bp_mean_mag','phot_rp_mean_mag'):
                assert row[col]
            ids.add(sid)
    assert len(ids)==100000
    tmp.replace(data)
    meta.write_text(json.dumps(dict(job=job,query=query,table='gaiadr4.gaia_source',
        utc=datetime.datetime.now(datetime.timezone.utc).isoformat(),rows=len(ids),sha256=digest(data)),indent=2))
    print(meta.read_text())

if __name__=='__main__': download()
