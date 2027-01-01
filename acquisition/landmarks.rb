# Rebuild on macOS: ruby --disable-gems acquisition/landmarks.rb
# Derives centers, uncertainties and small map pictures from the hand-traced
# outlines in public/check-landmarks.json. It never edits the outlines.
# Rerun only for the maps that were traced: a new map needs new outlines.
require 'json'
require 'digest'
require 'tmpdir'
Dir.chdir(File.expand_path('..', __dir__))
PATH = 'public/check-landmarks.json'.freeze
WIDTH = 2048
TEXEL = 360.0 / WIDTH
SIZE = 31

def circle(points)
  rows = Array.new(3) { [0.0] * 4 }
  points.each do |x, y|
    v = [x, y, 1.0]
    3.times { |i| 3.times { |j| rows[i][j] += v[i] * v[j] }; rows[i][3] += v[i] * (x * x + y * y) }
  end
  3.times do |i|
    3.times do |r|
      next if r == i
      f = rows[r][i] / rows[i][i]
      4.times { |c| rows[r][c] -= f * rows[i][c] }
    end
  end
  a, b, c = (0..2).map { |i| rows[i][3] / rows[i][i] }
  [a / 2, b / 2, Math.sqrt(c + a * a / 4 + b * b / 4)]
end

def centroid(points)
  area = x = y = 0.0
  points.each_with_index do |a, i|
    b = points[(i + 1) % points.size]
    c = a[0] * b[1] - b[0] * a[1]
    area += c
    x += (a[0] + b[0]) * c
    y += (a[1] + b[1]) * c
  end
  [x / 3 / area, y / 3 / area]
end

# Uncompressed 24- or 32-bit BMP from the system converter; [row][3 * column + channel].
def pixels(file)
  Dir.mktmpdir do |dir|
    bmp = "#{dir}/map.bmp"
    raise "Cannot convert #{file}" unless system('sips', '-s', 'format', 'bmp', file, '--out', bmp, out: File::NULL)
    raw = File.binread(bmp)
    offset, width, height, bits = raw[10, 4].unpack1('V'), raw[18, 4].unpack1('l<'), raw[22, 4].unpack1('l<'), raw[28, 2].unpack1('v')
    raise "Unexpected size: #{file}" unless width == WIDTH && height.abs == WIDTH / 2 && [24, 32].include?(bits)
    stride = (width * bits / 8 + 3) / 4 * 4
    lines = Array.new(height.abs) { |j| raw[offset + j * stride, stride].bytes }
    lines.reverse! if height > 0
    lambda { |x, y| (0..2).sum { |c| lines[y.clamp(0, height.abs - 1)][x % width * bits / 8 + c] } }
  end
end

data = JSON.parse(File.read(PATH))
maps = Hash.new { |h, f| h[f] = pixels("public/maps/#{f}") }
data['size'] = SIZE
data['features'].each do |f|
  k = Math.cos(f['lat'] * Math::PI / 180)
  # True-shape degrees around the crop: longitude shrinks with latitude.
  points = f['outline'].map { |x, y| [x * TEXEL * k, y * TEXEL] }
  x, y, radius = circle(points)
  center = [x, y]
  if f['fit'] == 'area centroid'
    center = centroid(points)
    spread = Math.hypot(center[0] - x, center[1] - y)
  else
    spread = (0..3).map do |q|
      kept = points.reject { |a, b| ((Math.atan2(b - y, a - x) + Math::PI) / Math::PI * 2).floor % 4 == q }
      u, v, = circle(kept)
      Math.hypot(u - x, v - y)
    end.max
  end
  reading = f['reading_deg'] / Math.sqrt(points.size / 2.0)
  f['center'] = [center[0] / k / TEXEL, center[1] / TEXEL].map { |v| v.round(2) }
  f['radius_deg'] = radius.round(2)
  f['uncertainty_deg'] = Math.sqrt(spread**2 + (TEXEL / 2)**2 + reading**2).round(2)
  f['sha256'] = Digest::SHA256.file("public/maps/#{f['file']}").hexdigest
  # North-up brightness (sum of channels) at a spacing of a tenth of the radius.
  f['step_deg'] = (radius / 10).round(3)
  at = maps[f['file']]
  cx, cy = f['center']
  half = SIZE / 2
  ck = Math.cos((90 - cy * TEXEL) * Math::PI / 180)
  f['picture'] = Array.new(SIZE * SIZE) do |n|
    px = cx + (n % SIZE - half) * f['step_deg'] / ck / TEXEL - 0.5
    py = cy + (n / SIZE - half) * f['step_deg'] / TEXEL - 0.5
    i, j = px.floor, py.floor
    u, v = px - i, py - j
    ((1 - v) * ((1 - u) * at.call(i, j) + u * at.call(i + 1, j)) + v * ((1 - u) * at.call(i, j + 1) + u * at.call(i + 1, j + 1))).round
  end
  east = (cx * TEXEL - 180 - f['lonE']) * k
  north = 90 - cy * TEXEL - f['lat']
  puts format('%-13s center %s  offset %.2f  uncertainty %.2f', f['name'], f['center'], Math.hypot(east, north), f['uncertainty_deg'])
end
File.write(PATH, JSON.generate(data))
