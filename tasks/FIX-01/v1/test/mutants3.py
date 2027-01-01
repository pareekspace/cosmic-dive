# mutants3.py <root> <out>: faults in the check page itself: does it notice what it skips, and references that do not move?
import os,sys,shutil
root,out=sys.argv[1:3];pub=root+'/public';src=open(pub+'/verify-weeks.js').read()
def one(a,b):assert src.count(a)==1,(a,src.count(a));return src.replace(a,b)
M={'skip-body':one("const {name}=described.get(id),body=refs.get(id),planet=PLANETS.includes(id);\n","const {name}=described.get(id),body=refs.get(id),planet=PLANETS.includes(id);\n    if(id===604&&week===12)continue;\n"),
'skip-marker':one("count('marker',id);","if(id!==705)count('marker',id);"),
'skip-visit':one("for(const visit of VISITS){","for(const visit of VISITS.slice(0,4)){"),
'count-twice':one("count('light',id);","count('light',id);if(id===299)count('light',id);"),
'light-reference-still':one("agree('light',name,own().light,toSun(row(set,t)),1e-6,older(set,toSun))","agree('light',name,toSun(rowsOf(set,0)[3]),toSun(rowsOf(set,0)[3]),1e-6,older(set,toSun))"),
'rotation-reference-still':one("agree('rotation',name,s.axes,matrix(row(body.axes,t)),1e-6,older(body.axes,matrix))","agree('rotation',name,matrix(rowsOf(body.axes,0)[2]),matrix(rowsOf(body.axes,0)[2]),1e-6,older(body.axes,matrix))"),
'text-reference-last-week':one("agree('position from the planet, text',name,details(id).xyz(described.get(parent).name),want,","const lw=week?km(rowsOf(body.relative,week-1).at(-1)):want;agree('position from the planet, text',name,week?lw:details(id).xyz(described.get(parent).name),lw,"),
'trail-reference-day0':one("const points=(await path(id,day)).map(p=>sub(p,origin)),{name}=described.get(id);","const points=(await path(id,week?day-1:day)).map(p=>sub(p,origin)),{name}=described.get(id);if(week)drawn=points.map(p=>project(p,range).xy);")}
for n,s in M.items():
    d=f'{out}/p-{n}';os.makedirs(d,exist_ok=True)
    for f in os.listdir(pub):
        if f!='verify-weeks.js' and not os.path.lexists(f'{d}/{f}'):os.symlink(f'{pub}/{f}',f'{d}/{f}')
    open(d+'/verify-weeks.js','w').write(s)
print(' '.join('p-'+n+':weeks' for n in M))
