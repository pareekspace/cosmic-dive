"""Benchmark inputs from the Horizons API: strictly serial, 2.5 s apart, cached, stops on any error.
Usage: HORIZONS_CONTACT=... python3 tasks/SS-06A/fetch.py CACHE_DIR
The contact goes only in the User-Agent header to ssd.jpl.nasa.gov and is never written."""
import json,os,sys,time,urllib.parse,urllib.request
D=sys.argv[1]; os.makedirs(D,exist_ok=True)
UA=f"Cosmic-Dive/SS-06A ({os.environ['HORIZONS_CONTACT']})"
E0=2461403.5
P=[199,299,399,499,599,699,799,899]
M=[301,401,402,501,502,503,504,601,602,603,604,605,606,608,701,702,703,704,705,801,802]
Q=[(f'span-{i}',i,10 if i in P else i//100*100+99,E0-1,E0+373,'1d') for i in P+M]
Q+=[(f'dense-{n}-{s}',n,c,a,b,s) for n,c,a,b,s in [
 (401,499,E0+180,E0+190,'5m'),(601,699,E0+180,E0+210,'5m'),(501,599,E0+180,E0+210,'5m'),(301,399,E0,E0+365,'30m'),
 (802,899,E0,E0+365,'1h'),(599,10,E0+180,E0+300,'30m'),(899,10,E0,E0+365,'1h'),(399,10,E0,E0+365,'1h'),(199,10,E0,E0+365,'1h'),
 (601,699,E0,E0+365,'10m')]]
Q+=[('axis-399','c: 0,6378.137,0@399',399,E0,E0+365,'5d'),('axis-301','c: 0,1737.4,0@301',301,E0,E0+365,'5d')]
last=0
for name,t,c,a,b,s in Q:
    p=f'{D}/{name}.json'
    if os.path.exists(p): continue
    f=dict(format='json',COMMAND=f"'{t}'",OBJ_DATA='NO',EPHEM_TYPE='VECTORS',CENTER=f"'500@{c}'",START_TIME=f'JD{a}',STOP_TIME=f'JD{b}',
      STEP_SIZE=s,REF_PLANE='FRAME',REF_SYSTEM='ICRF',TIME_TYPE='TDB',VEC_CORR='NONE',OUT_UNITS='KM-S',CSV_FORMAT='YES',VEC_TABLE='2')
    time.sleep(max(0,last+2.5-time.time())); t0=time.time()
    r=urllib.request.Request('https://ssd.jpl.nasa.gov/api/horizons.api?'+urllib.parse.urlencode(f,quote_via=urllib.parse.quote),headers={'User-Agent':UA})
    raw=urllib.request.urlopen(r,timeout=300).read(); last=time.time()
    d=json.loads(raw)
    if '$$SOE' not in d.get('result',''): sys.exit(name+' failed: '+str(d)[:1500])
    n=d['result'].split('$$SOE')[1].split('$$EOE')[0].count('\n')-1
    open(p+'.tmp','wb').write(raw); os.rename(p+'.tmp',p)
    print(name,n,'rows',len(raw),'bytes',f'{last-t0:.1f} s',d['signature']['version'],flush=True)
