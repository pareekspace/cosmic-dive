# Run from repository root. Offline source audit, not an interpolation test.
require 'json'
require 'digest'
targets = {199=>'Mercury',299=>'Venus',599=>'Jupiter',699=>'Saturn',799=>'Uranus',899=>'Neptune'}
def audit(file, id, name, minutes)
  raw = File.binread(file)
  response = JSON.parse(raw)
  raise 'unexpected API' unless response['signature'] == {'source'=>'NASA/JPL Horizons API','version'=>'1.2'}
  header, data = response.fetch('result').split('$$SOE',2)
  rows, footer = data.split('$$EOE',2)
  raise 'missing footer' unless footer
  header = header.gsub(/\s+/, ' ')
  ["Step-size : #{minutes} minutes", 'Center-site name: BODY CENTER',
   'Output units : KM-S', 'Output type : GEOMETRIC cartesian states',
   'Reference frame : ICRF', 'JDTDB, Calendar Date (TDB), X, Y, Z, VX, VY, VZ,'].each do |field|
    raise "missing #{field}" unless header.include?(field)
  end
  sources = ["Target body name: #{name} (#{id})", 'Center body name: Sun (10)'].map do |body|
    header[/#{Regexp.escape(body)} \{source: ([^}]+)\}/,1] or raise "missing #{body}"
  end
  states = rows.strip.lines.map.with_index do |line,i|
    jd, date, *values = line.strip.split(',').map(&:strip)
    elapsed = i * minutes
    expected = 'A.D. 2026-Dec-%02d %02d:%02d:00.0000' % [29+elapsed/1440,elapsed/60%24,elapsed%60]
    raise "epoch #{i}" unless date == expected && (Float(jd)-2461403.5-elapsed/1440.0).abs < 1e-9
    raise "state #{i}" unless values.size == 6 && values.all?{|v| Float(v).finite?}
    values.map(&:to_f)
  end
  raise 'incomplete coverage' unless states.size == 1440/minutes+1
  puts [file, *sources, states.size, Digest::SHA256.hexdigest(raw)].join(' ')
  [sources,states]
rescue StandardError => e
  abort "#{file}: #{e.message}"
end
targets = {399=>'Earth'} if ARGV == ['--control']
targets.each do |id,name|
  (a,x),(b,y) = [5,3].map{|m| audit("cache/jpl/#{id}-10-#{m}m.json",id,name,m)}
  abort "#{name}: incompatible sources" unless a == b
  # Every 15 minutes the two independently requested tables intersect.
  mismatches = (0..96).count{|i| x[3*i] != y[5*i]}
  puts "#{name}: #{mismatches}/97 nonidentical common rows (investigate any differences)"
end
