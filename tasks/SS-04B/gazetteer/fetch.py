# Saves the USGS Gazetteer records of the gate E candidates. Prints no positions,
# so that they stay out of sight until the outlines are traced.
# Usage: python3 fetch.py <folder for raw pages>
import hashlib, json, pathlib, re, subprocess, sys, time
raw = pathlib.Path(sys.argv[1])
agent = ['curl', '-fsS', '-m', '100', '-A', 'Cosmic-Dive/SS-04B']
base = 'https://planetarynames.wr.usgs.gov/'
index = raw / 'all.html'
if not index.exists():
    subprocess.run(agent + ['-o', index, base + 'SearchResults?Target=14_Mercury&Feature+Type=9_Crater%2C+craters'], check=True)
rows = index.read_text().split('<tr')
features = []
for name in ['Kuiper', 'Debussy', 'Hokusai', 'Degas', 'Tolstoj']:
    row, = [r for r in rows if re.search(r'cleanFeatureNameColumn hidden">\s*%s\s*<' % name, r)]
    number = re.search(r'Feature/(\d+)', row)[1]
    page = raw / f'feature-{number}.html'
    if not page.exists():
        time.sleep(2)
        subprocess.run(agent + ['-o', page, base + 'Feature/' + number], check=True)
    html = page.read_text()
    nets = dict((v, (n, bool(s))) for n, v, s in
                re.findall(r'<option label="([^"]*)" value="(\d+)"\s*(selected)?', html))
    system = re.search(r'id="coordinate_system_name" value="([^"]*)"', html)[1]
    sets = {}
    for net, label, value in re.findall(r'<tr class="geometry geom-(\d+) cs-\d+">\s*<th>([^<]*)</th>\s*<td>\s*(-?[\d.]+)', html):
        assert label not in sets.setdefault(net, {})
        sets[net][label] = float(value)
    features.append({'id': int(number), 'name': name, 'target': 'Mercury', 'system': system,
                     'sha256': hashlib.sha256(page.read_bytes()).hexdigest(),
                     'sets': [{'network': nets[n][0], 'selected': nets[n][1], **v} for n, v in sets.items()]})
    print(name, number, system, [(nets[n][0], nets[n][1], len(v), v['Diameter']) for n, v in sets.items()])
json.dump({'source': base + 'Feature/<id>', 'retrieved': '2026-12-31', 'order': [f['name'] for f in features],
           'features': features}, open(pathlib.Path(__file__).with_name('features.json'), 'w'), indent=1)
