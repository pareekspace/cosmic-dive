# Offline rebuild: ruby --disable-gems acquisition/planets.rb
require 'json'
require 'digest'
Dir.chdir(File.expand_path('..', __dir__))

# Pin the exact tables audited for grid, ICRF axes, TDB labels, units,
# correction, body centers and solution pairs by tasks/SS-04A/audit-inputs.rb.
inputs = File.readlines('tasks/SS-04A/inputs.txt').grep(/^cache/).map do |line|
  path, target, sun, count, digest = line.split
  [path, [target, sun, Integer(count), digest]]
end.to_h
snapshot = JSON.parse(File.read('public/horizons.json')).fetch('bodies')
signature = {'source'=>'NASA/JPL Horizons API', 'version'=>'1.2'}
planets, references = [], []
[199,299,599,699,799,899].each do |id|
  body = snapshot.find { |b| b['id'] == id }
  five, three = [5,3].map do |minutes|
    path = "cache/jpl/#{id}-10-#{minutes}m.json"
    target, sun, count, digest = inputs.fetch(path)
    bytes = File.binread(path)
    raise "Unreviewed input: #{path}" unless Digest::SHA256.hexdigest(bytes) == digest
    response = JSON.parse(bytes)
    raise "API mismatch: #{path}" unless response.fetch('signature') == signature
    rows = response.fetch('result').split('$$SOE').last.split('$$EOE').first.strip.lines
    states = rows.map { |line| line.strip.split(',').drop(2).map { |x| Float(x) } }
    raise "Coverage: #{path}" unless states.size == count && count == 1440/minutes+1
    raise "Snapshot mismatch: #{path}" unless states.first == body.fetch('km') + body.fetch('kms')
    url = "https://ssd.jpl.nasa.gov/api/horizons.api?format=json&COMMAND=#{id}&EPHEM_TYPE=VECTORS&CENTER=500@10&START_TIME=JD2461403.5&STOP_TIME=JD2461404.5&STEP_SIZE=#{minutes}m&REF_PLANE=FRAME&REF_SYSTEM=ICRF&TIME_TYPE=TDB&VEC_CORR=NONE&OUT_UNITS=KM-S&CSV_FORMAT=YES&VEC_TABLE=2"
    {id: id, name: body.fetch('name'), center: 10, targetSolution: target, sunSolution: sun,
     raw: path, url: url, sha256: digest, states: states}
  end
  raise "Common rows: #{id}" unless (0..96).all? { |i| five[:states][3*i] == three[:states][5*i] }
  pairs = five[:states].each_slice(2).to_a
  planets << five.merge(states: pairs.map(&:first))
  references << three.merge(knots: pairs.map(&:first), midpoints: pairs.take(144).map(&:last))
end

meta = {signature: signature, epochJD_TDB: 2461403.5, frame: 'ICRF', correction: 'NONE', units: 'km, km/s'}
indices = (0..480).reject { |i| i%10 == 0 }.sample(32, random: Random.new(20261229))
File.write('public/planets.json', JSON.generate(meta.merge(step: 600, planets: planets)))
File.write('public/check-planets.json', JSON.generate(meta.merge(step: 180, indices: indices, references: references)))
