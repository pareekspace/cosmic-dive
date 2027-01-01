# SS-02 independent QA · 2026-12-30

Candidate [manifest](candidate.txt) SHA-256 b3e0e431ed5cce334af37d6d695e2d1c1433f1ba56c2f703eba7652b250f0709.
Verified 303 files. Copied acquisition/earth.rb and the five cache/jpl/*m.json files,
retaining directory structure, into a temporary directory with an empty public/.
Ran `ruby --disable-gems "$work/acquisition/earth.rb"` from project root and compared
both generated files to public/earth.json and public/check-earth.json using `cmp`:
byte-identical. No remote calls. Reproduce the independent calculations from root:
`sed -n '/^```ruby$/,/^```$/p' tasks/SS-02/v1/independent.md | sed '1d;$d' | ruby --disable-gems`.

```ruby
require 'json'
require 'digest'
def read(path); JSON.parse(File.binread(path)); end
base='tasks/SS-02/v1/'
File.readlines(base+'candidate.txt').each do |line|
 f,h=line.match(/^SHA256\((.+)\)= (\w+)/).captures
 abort f unless Digest::SHA256.file(f).hexdigest==h
end
grid=read('public/earth.json')
checks=read('public/check-earth.json')
raws={}
([grid['planet'],*grid['tracks']]+checks['references']).zip([[399,10,5],[301,399,5],[399,10,3],[301,399,3],[301,10,3]]).each do |track,key|
 id,c,m=key
 f="cache/jpl/#{id}-#{c}-#{m}m.json"
 abort f unless track['id']==id && track['center']==c && track['raw']==f && Digest::SHA256.file(f).hexdigest==track['sha256']
 data=read(f)
 abort f unless data['signature']=={'source'=>'NASA/JPL Horizons API','version'=>'1.2'}
 text=data['result']
 abort f unless text.match?(/Target body name: .*\(#{id}\) +\{source: DE441\}/) && text.match?(/Center body name: .*\(#{c}\) +\{source: DE441\}/)
 ['BODY CENTER','GEOMETRIC cartesian states','ICRF','KM-S','JDTDB'].each{|word| abort f unless text.include?(word)}
 rows=text[/\$\$SOE(.*?)\$\$EOE/m,1].strip.lines.map.with_index do |line,i|
  cells=line.strip.split(',')
  abort f unless ((Float(cells[0])-2461403.5)*86400-60*m*i).abs<0.0001
  row=cells.drop(2).map{|x| Float(x)}
  expected=m==3 ? track['states'][i] : track[i.even? ? 'states' : 'checks'][i/2]
  abort f unless row==expected && row.size==6 && row.all?(&:finite?)
  row
 end
 abort f unless rows.size==1440/m+1
 raws[key]=rows
end
# Independent cubic in seconds from the start of each segment; analytic slope.
def state(rows,t)
 i=[t/600,143].min; x=t-600*i
 a,b=rows.values_at(2*i,2*i+2)
 (0..2).map do |j|
  v,w=a[j+3],b[j+3]; slope=(b[j]-a[j])/600
  c=(3*slope-2*v-w)/600; d=(v+w-2*slope)/360000
  [a[j]+x*(v+x*(c+x*d)),v+x*(2*c+3*x*d)]
 end.transpose.flatten
end
def norm(a); Math.sqrt(a.sum{|x| x*x}); end
def stats(a); [a.max,norm(a)/Math.sqrt(a.size)]; end
report=read(base+'earth.txt')
abort unless report['pass'] && report['seed']==20261229
seed=20261229; pool=(0..480).reject{|i|i%10==0}
picks=Array.new(32){seed=(1664525*seed+1013904223)%2**32;pool.delete_at(seed*pool.size/2**32)}
abort unless picks==report['indices']
[[399,10],[301,399],[301,10]].each_with_index do |pair,index|
 errors=raws[pair+[3]].map.with_index do |ref,i|
  e=state(raws[[399,10,5]],180*i); m=state(raws[[301,399,5]],180*i)
  estimate=[e,m,e.zip(m).map{|a,b|a+b}][index]
  p,v=estimate.zip(ref).map{|a,b|1e6*(a-b)}.each_slice(3).map{|a|norm(a)}
  abort unless p<=(index==0 || i%10==0 ? 1 : 10) && v<=0.01
  [p,v]
 end
 group=report['direct'][index]
 {'all'=>481,'endpoints'=>2,'shared'=>49,'withheld'=>432,'seeded'=>32}.each do |k,n|
  g=group[k]
  abort unless g['n']==n && g['position_mm']['max']<=(index==0 || %w[endpoints shared].include?(k) ? 1 : 10) && g['velocity_mm_s']['max']<=0.01
 end
 puts "#{pair.join('/')} withheld: "+errors.reject.with_index{|_,i|i%10==0}.transpose.flat_map{|a|stats(a)}.map{|x|format('%.8g',x)}.join(' ')
end
sky=read(base+'sky.txt')
abort unless sky['rows']==100000 && sky['projections'].size==8 && sky['projections'].all?{|p|p['visible']>0&&p['missed']==0}
abort unless read(base+'sun.txt').all?{|r|r['pass']}
%w[playback earth-playback mars].each{|n|s=File.read(base+n+'.txt');abort unless s.include?('PASS')&&!s.include?('FAIL')}
```
