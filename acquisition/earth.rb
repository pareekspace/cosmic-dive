# Offline rebuild: ruby --disable-gems acquisition/earth.rb
# Never fetch while rendering. Keep the five original Horizons responses intact.
require 'json'
require 'digest'
Dir.chdir(File.expand_path('..', __dir__))

NAMES = {10 => 'Sun', 399 => 'Earth', 301 => 'Moon'}.freeze
SIGNATURE = {'source' => 'NASA/JPL Horizons API', 'version' => '1.2'}.freeze
EPOCH = 2461403.5
def vectors(id, center, minutes)
  path = "cache/jpl/#{id}-#{center}-#{minutes}m.json"
  url = "https://ssd.jpl.nasa.gov/api/horizons.api?format=json&COMMAND=#{id}&EPHEM_TYPE=VECTORS&CENTER=500@#{center}&START_TIME=JD2461403.5&STOP_TIME=JD2461404.5&STEP_SIZE=#{minutes}m&REF_PLANE=FRAME&REF_SYSTEM=ICRF&TIME_TYPE=TDB&VEC_CORR=NONE&OUT_UNITS=KM-S&CSV_FORMAT=YES&VEC_TABLE=2"
  raw = File.binread(path)
  response = JSON.parse(raw)
  raise "Unexpected API signature: #{path}" unless response.fetch('signature') == SIGNATURE
  header, rest = response.fetch('result').split('$$SOE', 2)
  table, footer = rest.split('$$EOE', 2)
  raise "Missing end marker: #{path}" unless footer
  ["Target body name: #{NAMES.fetch(id)} (#{id}) {source: DE441}",
   "Center body name: #{NAMES.fetch(center)} (#{center}) {source: DE441}",
   'Center-site name: BODY CENTER', 'Output units : KM-S', 'Reference frame : ICRF',
   'Output type : GEOMETRIC cartesian states', "Step-size : #{minutes} minutes",
   'JDTDB, Calendar Date (TDB), X, Y, Z, VX, VY, VZ,'].each do |field|
    raise "#{path}: expected #{field}" unless header.gsub(/\s+/, ' ').include?(field)
  end
  intervals = 1440 / minutes
  rows = table.strip.lines.map.with_index do |line, i|
    fields = line.strip.split(',')
    unless fields.size == 8 && (Float(fields[0]) - EPOCH - i.to_f / intervals).abs < 1e-9
      raise "#{path}: malformed row or unexpected TDB epoch at #{i}"
    end
    state = fields.drop(2).map { |x| Float(x) }
    raise "#{path}: invalid state at #{i}" unless state.all?(&:finite?)
    state
  end
  raise "#{path}: incomplete day" unless rows.size == intervals + 1
  {id: id, name: NAMES.fetch(id), center: center, url: url, raw: path,
   sha256: Digest::SHA256.hexdigest(raw), states: rows}
end

def production(id, center)
  record = vectors(id, center, 5)
  pairs = record.fetch(:states).each_slice(2).to_a
  record.merge(states: pairs.map(&:first), checks: pairs.take(144).map(&:last))
end

meta = {signature: SIGNATURE, solution: 'DE441', epochJD_TDB: EPOCH,
        frame: 'ICRF', correction: 'NONE', units: 'km, km/s'}
grid = meta.merge(step: 600, planet: production(399, 10), tracks: [production(301, 399)])
# Separate queries at a different cadence; never generated from production knots.
checks = meta.merge(step: 180, references: [vectors(399, 10, 3), vectors(301, 399, 3), vectors(301, 10, 3)])
File.write('public/earth.json', JSON.generate(grid))
File.write('public/check-earth.json', JSON.generate(checks))
