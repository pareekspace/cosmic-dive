require 'fiddle/import'
require 'digest'
require 'json'
module JS
 extend Fiddle::Importer
 dlload '/System/Library/Frameworks/JavaScriptCore.framework/JavaScriptCore'
 extern 'void* JSGlobalContextCreate(void*)'
 extern 'void* JSStringCreateWithUTF8CString(char*)'
 extern 'void* JSEvaluateScript(void*,void*,void*,void*,int,void*)'
 extern 'void* JSValueToStringCopy(void*,void*,void*)'
 extern 'long JSStringGetMaximumUTF8CStringSize(void*)'
 extern 'long JSStringGetUTF8CString(void*,void*,long)'
 def self.eval(code)
  c=JSGlobalContextCreate(nil)
  v=JSEvaluateScript(c,JSStringCreateWithUTF8CString("(()=>{try{#{code}}catch(e){return String(e)}})()"),nil,nil,1,nil)
  raise 'syntax' if v.null?
  s=JSValueToStringCopy(c,v,nil)
  size=JSStringGetMaximumUTF8CStringSize(s)
  buf=Fiddle::Pointer.malloc(size)
  JSStringGetUTF8CString(s,buf,size)
  buf.to_s
 end
end
manifest='tasks/SS-04A/v1/candidate.txt'
puts RUBY_DESCRIPTION, Digest::SHA256.file(manifest).hexdigest
puts "Verified #{File.readlines(manifest).count{|line| path,h=line.scan(/^SHA256\((.*)\)= (\w+)/).first;raise path unless Digest::SHA256.file(path).hexdigest==h;true}} files"
puts JS.eval("return typeof WebAssembly")
# Execute builder in memory, compare bytes without touching frozen candidate
class File
 def self.write(path,data)
  raise path unless File.binread(path)==data.b
  puts "#{path} regenerated identically"
 end
end
load 'acquisition/planets.rb',true
times=((0..86400).step(180).to_a|(0..86400).step(300).to_a).sort
code=<<~JS
 #{File.read('public/mars.js').gsub('export function','function')}
 const math=new WebAssembly.Instance(new WebAssembly.Module(Uint8Array.from(#{File.binread('public/sky.wasm').bytes}))).exports;
 const grid=#{File.read('public/planets.json')},snap=#{File.read('public/horizons.json')}.bodies;
 const load=g=>planetSystems(math,g,snap), sampled=load(grid);
 function reject(f){try{f()}catch{return}throw Error('accepted '+f)}
 for(const mutate of [g=>delete g.planets,g=>g.planets.splice(1,1),g=>g.planets[2]=g.planets[0],g=>g.units='AU',g=>g.frame='ECLIPTIC',g=>g.correction='LT',g=>g.step=599,g=>g.epochJD_TDB+=.01,g=>g.planets[1].states.reverse(),g=>g.planets[3].center=0,g=>g.planets[3].sunSolution='sat441l',g=>g.planets[4].states[10][5]=null,g=>g.planets[5].states[144].pop(),g=>g.signature.version='1.1']){
 const copy=JSON.parse(JSON.stringify(grid));mutate(copy);reject(()=>load(copy))}
 return JSON.stringify(sampled.map(x=>{
 for(const t of [-1e-12,86400.000000001,Infinity,-Infinity,NaN,'12',null,undefined])reject(()=>x.sample(t));
 return #{times}.map(t=>x.sample(t).get(x.planet.id))}));
JS
out=JS.eval(code)
raise out[0,150] unless out.start_with?('[')
actual=JSON.parse(out)
puts 'JavaScriptCore mars.js + sky.wasm: 14 grid mutations, 8 invalid times per body rejected'
grid=JSON.parse(File.read('public/planets.json'))
refs=JSON.parse(File.read('public/check-planets.json'))
indices=(0..480).reject{|i|i%10==0}.sample(32,random:Random.new(20261229))
raise unless refs['indices']==indices
puts "3min indices #{indices}"
def norm(a); Math.sqrt(a.sum{|v|v*v});end
def err(a,b);norm(a.zip(b).map{|x,y|x-y})*1e6;end
puts '2026 Dec 29 00:00:00 to Dec 30 00:00:00 TDB inclusive. set n [max RMS worst_elapsed_s] for xyz mm, velocity mm/s, radial mm'
[199,299,599,699,799,899].each_with_index do |id,j|
 p=grid['planets'][j];r=refs['references'][j]
 target=%w[DE441 DE441 jup365_merged sat441l ura184_merged nep098_merged][j]
 sun=id==699 ? 'DE441' : target
 raw={}
 [5,3].each do |m|
  file="cache/jpl/#{id}-10-#{m}m.json"
  meta=m==5 ? p : r
  raise unless meta.values_at('id','center','targetSolution','sunSolution','raw','sha256')==[id,10,target,sun,file,Digest::SHA256.file(file).hexdigest]
  data=JSON.parse(File.read(file))
  raise unless data['signature']=={'source'=>'NASA/JPL Horizons API','version'=>'1.2'}
  s=data['result']
  raise unless s.match?(/^Target body name: #{p['name']} \(#{id}\) +\{source: #{target}\}/) && s.match?(/^Center body name: Sun \(10\) +\{source: #{sun}\}/)
  ['Center-site name: BODY CENTER','KM-S','GEOMETRIC cartesian states','Reference frame : ICRF','JDTDB'].each{|label|raise label unless s.include?(label)}
  lines=s.lines.grep(/^24614/)
  raise unless lines.size==1440/m+1
  lines.each_with_index do |line,i|
   t=i*m*60
   jd,cal,*state=line.chomp.split(',').map(&:strip)
   raise cal unless cal==(Time.utc(2026,12,29)+t).strftime('A.D. %Y-Dec-%d %H:%M:%S.0000') && (Float(jd)-(2461403.5+t/86400.0)).abs<=1e-9
   a=state.map{|x|Float(x)}
   raise unless a.size==6 && a.all?(&:finite?) && (!raw[t] || raw[t]==a)
   raw[t]=a
   raise unless a==(m==3 ? r['states'][i] : i.odd? ? r['midpoints'][i/2] : r['knots'][i/2])
   raise if t%600==0 && a!=p['states'][t/600]
  end
 end
 raise unless raw.keys.sort==times && times.size==673
 residual={}
 times.each_with_index do |t,k|
  pos=actual[j][k];ref=raw[t]
  i=[t/600,143].min;u=(t-i*600)/600.0
  a,b=p['states'][i,2]
  v=3.times.map{|l|6*u*(1-u)*(b[l]-a[l])/600+(1-4*u+3*u*u)*a[l+3]+(3*u*u-2*u)*b[l+3]}
  residual[t]=[err(pos,ref.take(3)),err(v,ref.drop(3)),(norm(pos)-norm(ref.take(3))).abs*1e6]
 end
 puts "#{p['name']} #{id} #{target} Sun 10 #{sun}"
 {start:[0],end:[86400],knots:times.select{|t|t%600==0},shared:times.select{|t|t%1800==0},mid:times.select{|t|t%600==300},withheld:times.select{|t|t%180==0&&t%600!=0},subset:indices.map{|i|i*180},distinct:times.reject{|t|t%600==0}}.each do |label,ts|
  stats=residual.values_at(*ts).transpose.each_with_index.map do |a,k|
   max=a.max;rms=norm(a)/Math.sqrt(a.length)
   exact=[:start,:end,:shared,:knots].include?(label)
   lim=exact ? (k==2 ? (id<500 ? 0.1 : 2) : 0) : (k==1 ? [0.01,0.01,0.02,0.03,0.04,0.05] : [1,1,3,5,8,10])[j]
   raise unless max<=lim && rms<=(exact ? lim : lim/2.0)
   '%.10g %.10g %d'%[max,rms,ts[a.index(max)]]
  end
  puts "#{label} #{ts.size} #{stats.join(' | ')}"
 end
end
puts 'PASS'
