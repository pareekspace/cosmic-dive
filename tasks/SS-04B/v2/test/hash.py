import re,hashlib
rd=lambda f:dict(re.match(r'SHA256\((.+)\)= (\w+)',l).groups() for l in open(f))
b=rd('tasks/SS-04B/v2/candidate.txt');a=rd('tasks/SS-04B/v1/candidate.txt')
print('files',len(b),'mismatch',[f for f in b if hashlib.sha256(open(f,'rb').read()).hexdigest()!=b[f]],'changed vs v1',[f for f in set(a)|set(b) if a.get(f)!=b.get(f)])
