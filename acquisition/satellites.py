"""Satellites of the outer planets. Offline rebuild from the project root:
  .sky-tools/spice/venv/bin/python acquisition/satellites.py
Positions: NASA/JPL Horizons vectors relative to the parent planet's center.
Rotation and radii: the cached NAIF kernel pck00011.tpc (IAU 2015 report).
Only a missing raw response is fetched: one at a time, never retried. A fetch needs a
contact for the User-Agent in HORIZONS_CONTACT; it is never stored or printed."""
import hashlib, json, os, re, struct, sys, time, zlib
import urllib.parse, urllib.request
import numpy as np
import spiceypy as sp

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
KERNEL = '.sky-tools/spice/kernels/pck00011.tpc'
KERNEL_SHA256 = '3dff7b1dbeceaa01f25467767d3fa25816051c85d162d1edf04acb310ee28bb1'
SIGNATURE = {'source': 'NASA/JPL Horizons API', 'version': '1.2'}
EPOCH = 2461403.5
API = 'https://ssd.jpl.nasa.gov/api/horizons.api?'

# To add a system: its solution and moons here, and the same in public/mars.js. The expected
# poles and spins are in the manifest, made by ephemeris.py. 'frame': None means no IAU model.
SYSTEMS = [
    {'parent': 599, 'name': 'Jupiter', 'solution': 'jup365_merged', 'moons': [
        {'id': 501, 'name': 'Io', 'frame': 'IAU_IO'},
        {'id': 502, 'name': 'Europa', 'frame': 'IAU_EUROPA'},
        {'id': 503, 'name': 'Ganymede', 'frame': 'IAU_GANYMEDE'},
        {'id': 504, 'name': 'Callisto', 'frame': 'IAU_CALLISTO'}]},
    # Saturn's Sun-centered queries use another solution for the Sun, stated in 'sun'.
    {'parent': 699, 'name': 'Saturn', 'solution': 'sat441l', 'sun': 'DE441', 'moons': [
        {'id': 601, 'name': 'Mimas', 'frame': 'IAU_MIMAS'},
        {'id': 602, 'name': 'Enceladus', 'frame': 'IAU_ENCELADUS'},
        {'id': 603, 'name': 'Tethys', 'frame': 'IAU_TETHYS'},
        {'id': 604, 'name': 'Dione', 'frame': 'IAU_DIONE'},
        {'id': 605, 'name': 'Rhea', 'frame': 'IAU_RHEA'},
        {'id': 606, 'name': 'Titan', 'frame': 'IAU_TITAN'},
        {'id': 608, 'name': 'Iapetus', 'frame': 'IAU_IAPETUS'}]},
    {'parent': 799, 'name': 'Uranus', 'solution': 'ura184_merged', 'moons': [
        {'id': 705, 'name': 'Miranda', 'frame': 'IAU_MIRANDA'},
        {'id': 701, 'name': 'Ariel', 'frame': 'IAU_ARIEL'},
        {'id': 702, 'name': 'Umbriel', 'frame': 'IAU_UMBRIEL'},
        {'id': 703, 'name': 'Titania', 'frame': 'IAU_TITANIA'},
        {'id': 704, 'name': 'Oberon', 'frame': 'IAU_OBERON'}]},
    {'parent': 899, 'name': 'Neptune', 'solution': 'nep098_merged', 'moons': [
        {'id': 801, 'name': 'Triton', 'frame': 'IAU_TRITON'},
        {'id': 802, 'name': 'Nereid', 'frame': None}]},
]


def need(ok, message):
    if not ok:
        sys.exit(message)


last = 0


def cached(path, url):
    """Returns the raw bytes and a function that stores them once they have been checked."""
    global last
    if os.path.exists(path):
        with open(path, 'rb') as f:
            return f.read(), lambda: None
    contact = os.environ.get('HORIZONS_CONTACT', '')
    need(re.fullmatch(r'[^\s"\\()]+', contact), path + ' is missing: set HORIZONS_CONTACT to fetch it')
    time.sleep(max(0, last + 2.5 - time.time()))
    request = urllib.request.Request(url, headers={'User-Agent': f'Cosmic-Dive satellites ({contact})'})
    try:
        with urllib.request.urlopen(request, timeout=300) as response:
            raw = response.read()
    except OSError as error:
        sys.exit(f'{path}: request failed ({type(error).__name__} {getattr(error, "code", "")}); wait before running again')
    last = time.time()

    def store():
        with open(path + '.tmp', 'wb') as f:
            f.write(raw)
        os.rename(path + '.tmp', path)
        print('fetched', path, len(raw), 'bytes', flush=True)
    return raw, store


def table(raw, path, minutes, fields):
    response = json.loads(raw)
    need(response.get('signature') == SIGNATURE, path + ': unexpected API signature')
    result = response.get('result', '')
    need('$$SOE' in result and '$$EOE' in result, path + ': no table\n' + result[-600:])
    header, rest = result.split('$$SOE', 1)
    body, _ = rest.split('$$EOE', 1)
    original, header = header, re.sub(r'\s+', ' ', header)
    for field in [f'Step-size : {minutes} minutes', 'Center-site name: BODY CENTER', 'Output units : KM-S',
                  'Output type : GEOMETRIC cartesian states', 'Reference frame : ICRF',
                  'Start time : A.D. 2026-Dec-29 00:00:00.0000 TDB', 'Stop time : A.D. 2026-Dec-30 00:00:00.0000 TDB',
                  *fields]:
        need(field in header, f'{path}: expected {field}')
    rows = []
    for i, line in enumerate(body.strip().splitlines()):
        jd, date, *values = [v.strip() for v in line.strip().rstrip(',').split(',')]
        t = i * minutes
        need(date == 'A.D. 2026-Dec-%02d %02d:%02d:00.0000' % (29 + t // 1440, t // 60 % 24, t % 60) and
             abs(float(jd) - EPOCH - t / 1440) < 1e-9, f'{path}: epoch {i}')
        rows.append([float(v) for v in values])
    need(len(rows) == 1440 // minutes + 1 and np.isfinite(np.array(rows, float)).all(), path + ': incomplete day')
    return original, header, rows


def vectors(system, moon, center, minutes):
    """States of a moon from its parent or from the Sun, in the query form of SS-04A."""
    path = f"cache/jpl/{moon['id']}-{center}-{minutes}m.json"
    url = (f"{API}format=json&COMMAND={moon['id']}&EPHEM_TYPE=VECTORS&CENTER=500@{center}&START_TIME=JD2461403.5"
           f'&STOP_TIME=JD2461404.5&STEP_SIZE={minutes}m&REF_PLANE=FRAME&REF_SYSTEM=ICRF&TIME_TYPE=TDB'
           '&VEC_CORR=NONE&OUT_UNITS=KM-S&CSV_FORMAT=YES&VEC_TABLE=2')
    raw, store = cached(path, url)
    origin = 'Sun' if center == 10 else system['name']
    header, _, states = table(raw, path, minutes, [
        f"Target body name: {moon['name']} ({moon['id']}) {{source: {system['solution']}}}",
        f"Center body name: {origin} ({center}) {{source: {system.get('sun', system['solution']) if center == 10 else system['solution']}}}",
        'JDTDB, Calendar Date (TDB), X, Y, Z, VX, VY, VZ,'])
    need(all(len(s) == 6 for s in states), path + ': malformed state')
    store()
    return {'url': url, 'raw': path, 'sha256': hashlib.sha256(raw).hexdigest(), 'states': states}, header


def axis(moon, name, radius, sense=None):
    """Unit direction of a body-fixed axis in ICRF every 180 s, and Horizons' longitude sense."""
    path = f"cache/jpl/orientation-{moon['id']}-{name}-180s.json"
    site = {'x': (0, radius, 0), 'y': ((90 if sense == 'E' else -90), radius, 0), 'z': (0, 0, radius)}[name]
    url = API + urllib.parse.urlencode({
        'format': 'json', 'COMMAND': "'c: %g,%s,%s@%d'" % (*site, moon['id']), 'OBJ_DATA': 'NO', 'EPHEM_TYPE': 'VECTORS',
        'CENTER': f"'500@{moon['id']}'", 'START_TIME': 'JD2461403.5', 'STOP_TIME': 'JD2461404.5', 'STEP_SIZE': '3m',
        'REF_PLANE': 'FRAME', 'REF_SYSTEM': 'ICRF', 'TIME_TYPE': 'TDB', 'VEC_CORR': 'NONE', 'OUT_UNITS': 'KM-S',
        'CSV_FORMAT': 'YES', 'VEC_TABLE': '1'}, quote_via=urllib.parse.quote)
    raw, store = cached(path, url)
    _, header, rows = table(raw, path, 3, [
        f"Target body name: {moon['name']} ({moon['id']}) {{source:", 'Target point : (user defined coordinates below)',
        f"Center body name: {moon['name']} ({moon['id']}) {{source:", 'Output format : 1 (position only)',
        'JDTDB, Calendar Date (TDB), X, Y, Z,'])
    used = re.search(r'Target cylindric: ([^{]+)\{([EW])-lon\(deg\),Dxy\(km\),Dz\(km\)\}', header)
    need(used, path + ': no longitude sense')
    longitude, dxy, dz = map(float, used[1].split(','))
    need(abs((longitude - site[0] + 180) % 360 - 180) < 1e-6 and abs(dxy - site[1]) < 1e-6 and abs(dz - site[2]) < 1e-6,
         f'{path}: wrong site {used[1]}')
    need(sense in (None, used[2]), path + ': longitude sense changed')
    v = np.array(rows)
    length = np.linalg.norm(v, axis=1)
    need(abs(length / radius - 1).max() < 1e-9, path + ': not on the reference sphere')
    store()
    return {'axis': name, 'url': url, 'raw': path, 'sha256': hashlib.sha256(raw).hexdigest()}, v / length[:, None], used[2]


def quaternion(m):
    """[x, y, z, w] with m v = q v q*. Divides by the largest component."""
    t = np.trace(m)
    squares = [1 + 2 * m[i][i] - t for i in range(3)] + [1 + t]
    k = int(np.argmax(squares))
    if k == 3:
        q = [m[2][1] - m[1][2], m[0][2] - m[2][0], m[1][0] - m[0][1], squares[3]]
    else:
        a, b = (k + 1) % 3, (k + 2) % 3
        q = [0, 0, 0, m[b][a] - m[a][b]]
        q[k], q[a], q[b] = squares[k], m[a][k] + m[k][a], m[b][k] + m[k][b]
    return np.array(q) / np.linalg.norm(q)


def rotation(moon):
    """Quaternions at the 600 s knots, from the kernel alone."""
    states, previous = [], None
    for i in range(145):
        q = quaternion(sp.pxform('J2000', moon['frame'], (EPOCH - 2451545) * 86400 + i * 600))
        if (q[3] < 0) if previous is None else (q @ previous < 0):
            q = -q
        states.append([float(x) for x in q])
        previous = q
    return states


def png(path, gray):
    """One flat color, 2 x 1 pixels: no surface detail to mistake for data."""
    chunk = lambda kind, data: struct.pack('>I', len(data)) + kind + data + struct.pack('>I', zlib.crc32(kind + data))
    with open(path, 'wb') as f:
        f.write(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>2I5B', 2, 1, 8, 2, 0, 0, 0)) +
                chunk(b'IDAT', zlib.compress(b'\0' + bytes([gray] * 6), 0)) + chunk(b'IEND', b''))


def build(system):
    tracks, references = [], []
    for moon in system['moons']:
        five, header = vectors(system, moon, system['parent'], 5)
        three, _ = vectors(system, moon, system['parent'], 3)
        direct, _ = vectors(system, moon, 10, 3)
        need(all(five['states'][3 * i] == three['states'][5 * i] for i in range(97)), moon['name'] + ': common rows differ')
        radii = [float(r) for r in sp.bodvrd(str(moon['id']), 'RADII', 3)[1]]
        base = {'id': moon['id'], 'name': moon['name'], 'center': system['parent'],
                'targetSolution': system['solution'], 'centerSolution': system['solution']}
        track = {**base, 'axesKm': radii, 'radiusSource': 'NAIF pck00011.tpc, IAU 2015',
                 'horizonsRadius': re.search(r'(?:Radius|radius)[^=]*=\s*([^\n]+?)(?:\s{2,}| Density|\n)', header)[1],
                 **five, 'states': five['states'][::2]}
        reference = {**base, **three, 'knots': five['states'][::2], 'midpoints': five['states'][1::2],
                     'direct': {**direct, 'center': 10, **({'sunSolution': system['sun']} if 'sun' in system else {})}}
        if moon['frame']:
            track['orientation'] = {'frame': moon['frame'], 'model': 'IAU 2015', 'states': rotation(moon)}
            x, xs, sense = axis(moon, 'x', radii[0])
            z, zs, _ = axis(moon, 'z', radii[0], sense)
            need(abs((xs * zs).sum(1)).max() < 1e-9, moon['name'] + ': axes are not perpendicular')
            sources = [x, z]
            if moon['id'] == system['moons'][0]['id']:  # Measured once per system, so a mirrored frame cannot pass.
                y, ys, _ = axis(moon, 'y', radii[0], sense)
                need(abs(np.cross(zs, xs) - ys).max() < 1e-9, moon['name'] + ': Y is not Z cross X')
                sources.append(y)
            reference['orientation'] = {'frame': moon['frame'], 'longitude': sense, 'sources': sources,
                                        'axes': np.hstack([xs, zs]).tolist()}
        tracks.append(track)
        references.append(reference)
    meta = {'signature': SIGNATURE, 'epochJD_TDB': EPOCH, 'time': 'TDB seconds from epoch', 'frame': 'ICRF',
            'correction': 'NONE', 'units': 'km, km/s', 'parent': system['parent'], 'parentName': system['name']}
    grid = {**meta, 'step': 600, 'surface': 'neutral.png',
            'rotation': {'source': 'NAIF pck00011.tpc', 'sha256': KERNEL_SHA256,
                         'direction': 'ICRF to body-fixed: v_body = q v q*', 'order': 'x, y, z, w'}, 'tracks': tracks}
    checks = {**meta, 'step': 180, 'layout': 'Unit +X and +Z body axes in ICRF, 6 values per row', 'references': references}
    for path, data in [(f"public/satellites-{system['parent']}.json", grid),
                       (f"public/check-satellites-{system['parent']}.json", checks)]:
        with open(path, 'w') as f:
            json.dump(data, f, separators=(',', ':'), ensure_ascii=False, allow_nan=False)


def main():
    with open(KERNEL, 'rb') as f:
        need(hashlib.sha256(f.read()).hexdigest() == KERNEL_SHA256, 'Unexpected ' + KERNEL)
    sp.furnsh(KERNEL)
    png('public/maps/neutral.png', 165)
    for system in SYSTEMS:
        build(system)


if __name__ == '__main__':
    main()
