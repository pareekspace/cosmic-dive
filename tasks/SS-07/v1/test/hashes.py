import hashlib,os,re,pathlib
P=pathlib.Path
def digest(f): return hashlib.sha256(f.read_bytes()).hexdigest()
def read(f):
    return {p:h for p,h in (re.fullmatch(r'SHA256\((.+)\)= (\w+)',r).groups() for r in f.read_text().splitlines())}
old=P('tasks/SS-06B/v3/candidate.txt')
cand=P(__file__).resolve().parent.parent/'candidate.txt'
base=read(old);new=read(cand)
print('manifest',digest(cand),len(new))
print('changed',[k for k in new if new[k]!=base.get(k)])
for f,man in [('candidate',new),('SS-06B public',base),('SS-05C public',read(P('tasks/SS-05C/v1/candidate.txt')))]:
    directory={'candidate':P('.'),'SS-06B public':P('/private/tmp/ss07.3aLN9N/baseline'),'SS-05C public':P('/private/tmp/claude-501/s/675347695515/scratchpad/base06b/public')}[f]
    missing=[]; total=0
    for k,h in man.items():
        if f!='candidate' and not k.startswith('public/'): continue
        file=directory/(k if f=='candidate' else k[7:]);total+=1
        if not file.exists() or digest(file)!=h: missing.append(k)
    print(f,total,'mismatch',missing)
    assert not missing
