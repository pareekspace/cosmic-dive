# baseline.py <folder>: public/ of SS-09 v2, the version Amit signed off. Changed files are kept in tasks/FIX-01/baseline. Every hash is checked.
import re,sys,hashlib
from pathlib import Path
out=Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True);kept=Path('tasks/FIX-01/baseline').resolve();n=0
for f,h in re.findall(r'SHA256\(public/(.+)\)= (\w+)',Path('tasks/SS-09/v2/candidate.txt').read_text()):
    source=kept/f if (kept/f).exists() else Path('public').resolve()/f
    if f in ("explorer.css","verify-earth-playback.js","verify-tools.js"): source=Path("tasks/UI-01/baseline").resolve()/f
    assert hashlib.sha256(source.read_bytes()).hexdigest()==h,f
    (out/f).parent.mkdir(parents=True,exist_ok=True);(out/f).symlink_to(source);n+=1
print('SS-09 v2 public',n,'files, all hashes right')
