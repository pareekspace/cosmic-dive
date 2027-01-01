# Run from repository root with ruby --disable-gems acquisition/mars.rb
require 'json'
require 'digest'
def track(id,name,center,parent,path)
  url = "https://ssd.jpl.nasa.gov/api/horizons.api?format=json&COMMAND=#{id}&EPHEM_TYPE=VECTORS&CENTER=500@#{center}&START_TIME=JD2461403.5&STOP_TIME=JD2461404.5&STEP_SIZE=5m&REF_PLANE=FRAME&OUT_UNITS=KM-S&CSV_FORMAT=YES&VEC_TABLE=2"
  raw = File.exist?(path) ? File.binread(path) : IO.popen(['curl','-fsSL',url], &:read)
  result = JSON.parse(raw).fetch('result')
  ["Target body name: #{name} (#{id})", "Center body name: #{parent} (#{center})", 'BODY CENTER',
   'Reference frame : ICRF', 'GEOMETRIC cartesian states', 'KM-S', 'JDTDB', 'mar099'].each do |key|
    raise key unless result.include?(key)
  end
  rows = result.split('$$SOE').fetch(1).split('$$EOE').first.strip.lines.map.with_index do |line,i|
    fields = line.split(',')
    raise line unless (Float(fields[0])-2461403.5-i/288.0).abs < 1e-9
    state = fields[2,6].map { |x| Float(x) }
    raise line unless state.size == 6 && state.all?(&:finite?)
    state
  end
  raise name unless rows.size == 289
  if center == 499
    axes = result[/Radius \(km\)\s*=([^D]+)/,1].split('x').map { |x| Float(x) }
    raise name unless axes.size == 3
  end
  File.binwrite(path,raw) unless File.exist?(path)
  {center:center,name:name,id:id,url:url,sha256:Digest::SHA256.hexdigest(raw),axesKm:axes,
   states:rows.each_slice(2).map(&:first),checks:rows.each_slice(2).map(&:last).take(144)}.compact
end
planet = track(499,"Mars",10,"Sun","cache/jpl/499-day.json")
tracks = {401=>"Phobos",402=>"Deimos"}.map { |id,name| track(id,name,499,"Mars","cache/jpl/#{id}.json") }
File.write('public/mars.json',JSON.generate({epochJD_TDB:2461403.5,planet:planet,frame:'ICRF',units:'km, km/s',step:600,tracks:tracks}))
