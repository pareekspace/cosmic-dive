import hashlib,os,re,pathlib
P=pathlib.Path
def digest(f): return hashlib.sha256(f.read_bytes()).hexdigest()
def read(f):
    return {p:h for p,h in (re.fullmatch(r'SHA256\((.+)\)= (\w+)',r).groups() for r in f.read_text().splitlines())}
old=P('tasks/SS-09/v2/candidate.txt')
cand=P(__file__).resolve().parent.parent/'candidate.txt'
base=read(old);new=read(cand)
print('manifest',digest(cand),len(new))
print('changed',[k for k in new if new[k]!=base.get(k)])
missing=[k for k,h in new.items() if not P(k).exists() or digest(P(k))!=h]
print('candidate',len(new),'mismatch',missing)
assert not missing
