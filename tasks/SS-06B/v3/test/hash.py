import re,hashlib,os
rd=lambda f:dict(re.match(r'SHA256\((.+)\)= (\w+)',l).groups() for l in open(f))
h=lambda p:hashlib.sha256(open(p,'rb').read()).hexdigest() if os.path.exists(p) else None
a=rd('tasks/SS-05C/v1/candidate.txt');b=rd('tasks/SS-06B/v3/candidate.txt')
print('manifest',h('tasks/SS-06B/v3/candidate.txt'),len(b),'mismatch',[f for f in b if h(f)!=b[f]])
c=[f for f in b if a.get(f)!=b[f]]
print('new',len([f for f in c if f not in a]),'changed',[f for f in c if f in a],'removed',[f for f in a if f not in b])
B='/private/tmp/claude-501/s/675347695515/scratchpad/base06b/'
print('baseline SS-05C v1',len(a),'mismatch',[f for f in a if h(B+f)!=a[f]])
