# Independent position-only queries. Never read the simulation tracks here.
require 'json'
require 'digest'
require 'fileutils'
Dir.chdir(File.expand_path('..', __dir__))
FileUtils.mkdir_p('cache/jpl')
references = {499=>'Mars',401=>'Phobos',402=>'Deimos'}.map do |id,name|
  url = "https://ssd.jpl.nasa.gov/api/horizons.api?format=json&COMMAND=#{id}&EPHEM_TYPE=VECTORS&CENTER=500@10&START_TIME=JD2461403.5&STOP_TIME=JD2461404.5&STEP_SIZE=3m&REF_PLANE=FRAME&REF_SYSTEM=ICRF&TIME_TYPE=TDB&VEC_CORR=NONE&OUT_UNITS=KM-S&CSV_FORMAT=YES&VEC_TABLE=1"
  path = "cache/jpl/#{id}-sun-check.json"
  raw = File.exist?(path) ? File.binread(path) : IO.popen(['curl','-fsSL',url], &:read)
  result = JSON.parse(raw).fetch('result')
  ["Target body name: #{name} (#{id})", 'Center body name: Sun (10)',
   'Center-site name: BODY CENTER', 'Reference frame : ICRF', 'Output units    : KM-S',
   'GEOMETRIC cartesian states', 'JDTDB', 'mar099', 'DE441'].each do |key|
    raise key unless result.include?(key)
  end
  rows = result.split('$$SOE').fetch(1).split('$$EOE').first.strip.lines.map.with_index do |line,i|
    fields = line.strip.split(',')
    raise line unless fields.size == 5 && (Float(fields[0])-2461403.5-i/480.0).abs < 1e-9
    xyz = fields.drop(2).map { |v| Float(v) }
    raise line unless xyz.all?(&:finite?)
    xyz
  end
  raise name unless rows.size == 481
  File.binwrite(path,raw) unless File.exist?(path)
  {id:id,name:name,url:url,sha256:Digest::SHA256.hexdigest(raw),xyz:rows}
end
File.write('public/check-sun.json',JSON.generate({epochJD_TDB:2461403.5,step:180,center:10,frame:'ICRF',units:'km',references:references}))
