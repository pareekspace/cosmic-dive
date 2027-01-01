# Offline rebuild: ruby --disable-gems acquisition/orientation.rb
# Body-fixed axes of the eight planets and the Moon in ICRF, from NASA/JPL Horizons.
# Only a missing raw response is fetched: one at a time, never retried. A fetch
# needs a contact for the User-Agent in HORIZONS_CONTACT; it is never stored.
require 'json'
require 'digest'
require 'uri'
Dir.chdir(File.expand_path('..', __dir__))

SIGNATURE = {'source' => 'NASA/JPL Horizons API', 'version' => '1.2'}.freeze
EPOCH = 2461403.5
EOP = 'eop.261229.p270327'.freeze
EOP_COVERAGE = 'DATA-BASED 1962-JAN-20 TO 2026-DEC-29. PREDICTS-> 2027-MAR-26'.freeze
# Horizons longitudes are east-positive for Earth, the Moon, Venus and Uranus but
# WEST-positive for the others, so the +Y axis (90 E) is entered there as -90.
# check_axes rejects a wrong sign. Radii only place the sites; directions are used.
# spin is the sense of rotation about +Z, the IAU north pole.
BODIES = [
  {id: 399, name: 'Earth', radius: 6378.137, east: 1, spin: 1, frame: 'ITRF93',
   model: 'ITRF93'},
  {id: 301, name: 'Moon', radius: 1737.4, east: 1, spin: 1, frame: 'MOON_ME',
   model: 'Mean Earth (ME, DE421)'},
  {id: 499, name: 'Mars', radius: 3396.19, east: -1, spin: 1, frame: 'IAU_MARS',
   model: 'IAU 2015'},
  {id: 199, name: 'Mercury', radius: 2440.53, east: -1, spin: 1, frame: 'IAU_MERCURY',
   model: 'IAU 2015'},
  {id: 299, name: 'Venus', radius: 6051.8, east: 1, spin: -1, frame: 'IAU_VENUS',
   model: 'IAU 2015'},
  {id: 599, name: 'Jupiter', radius: 71492, east: -1, spin: 1, frame: 'IAU_JUPITER',
   model: 'IAU 2015'},
  {id: 699, name: 'Saturn', radius: 60268, east: -1, spin: 1, frame: 'IAU_SATURN',
   model: 'IAU 2015'},
  {id: 799, name: 'Uranus', radius: 25559, east: 1, spin: -1, frame: 'IAU_URANUS',
   model: 'IAU 2015'},
  {id: 899, name: 'Neptune', radius: 24764, east: -1, spin: 1, frame: 'IAU_NEPTUNE',
   model: 'IAU 2015'}
].freeze

def dot(a, b)
  a.zip(b).sum { |x, y| x * y }
end

def cross(a, b)
  [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
end

def unit(v)
  length = Math.sqrt(dot(v, v))
  v.map { |x| x / length }
end

def query(body, axis, step)
  r = body.fetch(:radius)
  # Cylindrical site: longitude (deg), distance from the axis (km), height (km).
  site = {x: "0,#{r},0", y: "#{90 * body.fetch(:east)},#{r},0", z: "0,0,#{r}"}.fetch(axis)
  id = body.fetch(:id)
  fields = {format: 'json', COMMAND: "'c: #{site}@#{id}'", OBJ_DATA: 'NO', EPHEM_TYPE: 'VECTORS',
            CENTER: "'500@#{id}'", START_TIME: 'JD2461403.5', STOP_TIME: 'JD2461404.5',
            STEP_SIZE: "#{step / 60}m", REF_PLANE: 'FRAME', REF_SYSTEM: 'ICRF', TIME_TYPE: 'TDB',
            VEC_CORR: 'NONE', OUT_UNITS: 'KM-S', CSV_FORMAT: 'YES', VEC_TABLE: '1'}
  'https://ssd.jpl.nasa.gov/api/horizons.api?' + URI.encode_www_form(fields).gsub('+', '%20')
end

def parse(raw, body, axis, step, path)
  response = JSON.parse(raw)
  raise "#{path}: unexpected API signature" unless response.fetch('signature') == SIGNATURE
  header, rest = response.fetch('result').split('$$SOE', 2)
  table, footer = rest.to_s.split('$$EOE', 2)
  raise "#{path}: missing table" unless footer
  header = header.gsub(/\s+/, ' ')
  name, id, r = body.values_at(:name, :id, :radius)
  expected = ["Target body name: #{name} (#{id}) {source:", 'Target point : (user defined coordinates below)',
              "Center body name: #{name} (#{id}) {source:", 'Center-site name: BODY CENTER',
              'Center cylindric: 0.0, 0.0, 0.0 ', 'Output units : KM-S', 'Reference frame : ICRF',
              'Output type : GEOMETRIC cartesian states', 'Output format : 1 (position only)',
              "Step-size : #{step / 60} minutes", 'Start time : A.D. 2026-Dec-29 00:00:00.0000 TDB',
              'Stop time : A.D. 2026-Dec-30 00:00:00.0000 TDB', 'JDTDB, Calendar Date (TDB), X, Y, Z,']
  expected += ["EOP file : #{EOP}", "EOP coverage : #{EOP_COVERAGE}"] if id == 399
  expected.each { |field| raise "#{path}: expected #{field}" unless header.include?(field) }
  # Horizons echoes the site it used: longitude within a turn, then km.
  sense = body.fetch(:east) == 1 ? 'E' : 'W'
  site = header[/Target cylindric: ([^{]+)\{#{sense}-lon\(deg\),Dxy\(km\),Dz\(km\)\}/, 1]
  raise "#{path}: missing #{sense}-longitude site" unless site
  longitude, dxy, dz = site.split(',').map { |x| Float(x) }
  wanted = {x: [0, r, 0], y: [90 * body.fetch(:east), r, 0], z: [0, 0, r]}.fetch(axis)
  turn = (longitude - wanted[0]) % 360
  unless [turn, 360 - turn].min < 1e-6 && (dxy - wanted[1]).abs < 1e-6 && (dz - wanted[2]).abs < 1e-6
    raise "#{path}: wrong site #{site}"
  end
  count = 86400 / step
  rows = table.strip.lines.map.with_index do |line, i|
    fields = line.strip.split(',')
    unless fields.size == 5 && (Float(fields[0]) - EPOCH - i.to_f / count).abs < 1e-9
      raise "#{path}: malformed row or unexpected TDB epoch at #{i}"
    end
    v = fields.drop(2).map { |x| Float(x) }
    unless v.all?(&:finite?) && (Math.sqrt(dot(v, v)) / r - 1).abs < 1e-9
      raise "#{path}: vector is not on the reference sphere at #{i}"
    end
    unit(v)
  end
  raise "#{path}: incomplete day" unless rows.size == count + 1
  rows
end

def load(body, axis, step)
  path = "cache/jpl/orientation-#{body.fetch(:id)}-#{axis}-#{step}s.json"
  url = query(body, axis, step)
  fetched = !File.exist?(path)
  if fetched
    contact = ENV['HORIZONS_CONTACT'].to_s
    raise "#{path} is missing: set HORIZONS_CONTACT to fetch it" unless contact.match?(/\A[^\s"\\()]+\z/)
    sleep 2
    raw = IO.popen(['curl', '-fsS', '-m', '60', '-K', '-', url], 'r+') do |io|
      io.puts "user-agent = \"Cosmic-Dive/SS-04B (#{contact})\""
      io.close_write
      io.read
    end
    raise "#{path}: request failed; wait before running again" unless $?.success?
  else
    raw = File.binread(path)
  end
  rows = parse(raw, body, axis, step, path)
  File.binwrite(path, raw) if fetched
  {source: {axis: axis, url: url, raw: path, sha256: Digest::SHA256.hexdigest(raw)}, rows: rows}
end

# The third axis is measured, not derived, so a mirrored frame cannot pass.
def check_axes(x, y, z, where)
  raise "#{where}: axes are not perpendicular" unless [dot(x, y), dot(y, z), dot(z, x)].all? { |d| d.abs < 1e-9 }
  raise "#{where}: Y is not Z cross X (longitude sign?)" unless cross(z, x).zip(y).all? { |a, b| (a - b).abs < 1e-9 }
end

def axes(body, step)
  loaded = [:x, :y, :z].map { |axis| load(body, axis, step) }
  frames = loaded.map { |l| l.fetch(:rows) }.transpose
  frames.each_with_index { |f, i| check_axes(*f, "#{body.fetch(:name)} #{step} s row #{i}") }
  # For positive spin about +Z the next X axis lies on the +Y side of this one.
  frames.each_cons(2) do |a, b|
    raise "#{body.fetch(:name)}: wrong spin direction" unless dot(b[0], a[1]) * body.fetch(:spin) > 0
  end
  [loaded.map { |l| l.fetch(:source) }, frames]
end

# Rows of M are the body axes in ICRF, so v_body = M v_ICRF = q v q*.
def quaternion(x, _y, z)
  z = unit(z)
  x = unit(x.zip(z).map { |a, b| a - b * dot(x, z) })
  m = [x, cross(z, x), z]
  trace = m[0][0] + m[1][1] + m[2][2]
  # Divide by the largest component to stay accurate at any attitude.
  squares = [0, 1, 2].map { |i| 1 + 2 * m[i][i] - trace } << 1 + trace
  k = squares.index(squares.max)
  q = if k == 3
        [m[2][1] - m[1][2], m[0][2] - m[2][0], m[1][0] - m[0][1], squares[3]]
      else
        a, b = (k + 1) % 3, (k + 2) % 3
        v = [0, 0, 0, m[b][a] - m[a][b]]
        v[k] = squares[k]
        v[a] = m[a][k] + m[k][a]
        v[b] = m[b][k] + m[k][b]
        v
      end
  unit(q)
end

def track(body)
  sources, frames = axes(body, 600)
  previous = nil
  states = frames.map do |f|
    q = quaternion(*f)
    q = q.map(&:-@) if previous ? dot(q, previous) < 0 : q[3] < 0
    previous = q
  end
  body.slice(:id, :name, :frame, :model).merge(sources: sources, states: states)
end

def reference(body)
  sources, frames = axes(body, 180)
  body.slice(:id, :name, :frame).merge(sources: sources, axes: frames.map(&:flatten))
end

earth = {file: EOP, coverage: EOP_COVERAGE,
         status: 'Predicted after 2026-12-29 00:00 UTC (69.184 TDB s into the window)', predictedFrom: 69.184}
meta = {signature: SIGNATURE, epochJD_TDB: EPOCH, time: 'TDB seconds from epoch', inertial: 'ICRF',
        correction: 'NONE', earthOrientation: earth}
grid = meta.merge(step: 600, direction: 'ICRF to body-fixed: v_body = q v q*', order: 'x, y, z, w',
                  tracks: BODIES.map { |body| track(body) })
# Separate queries at a different cadence, stored as measured axes, not quaternions.
checks = meta.merge(step: 180, layout: 'Unit +X, +Y (90 E), +Z body axes in ICRF, 9 values per row',
                    references: BODIES.map { |body| reference(body) })
File.write('public/orientation.json', JSON.generate(grid))
File.write('public/check-orientation.json', JSON.generate(checks))
