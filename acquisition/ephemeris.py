"""Weekly ephemeris files, 29 Dec 2026 to 30 Mar 2027 00:00 TDB. Offline rebuild from the project root:
  .sky-tools/spice/venv/bin/python acquisition/ephemeris.py
Positions and Earth's rotation: NASA/JPL Horizons. Rotation of the other bodies: the cached NAIF kernels.
Only a missing raw response is fetched: one at a time, never retried. A fetch needs a contact
for the User-Agent in HORIZONS_CONTACT; it is never stored or printed. 'fetch' as an argument stops after that."""
import datetime, hashlib, json, math, os, re, sys
import urllib.parse
import numpy as np
import spiceypy as sp
from satellites import API, EPOCH, KERNEL, KERNEL_SHA256, SIGNATURE, SYSTEMS, cached, need, quaternion

START = datetime.datetime(2026, 12, 29)
WEEKS, WEEK = 13, 604800
SPAN = WEEKS * WEEK
STOP = START + datetime.timedelta(seconds=SPAN)
EOP = 'eop.261229.p270327'
EOP_COVERAGE = 'DATA-BASED 1962-JAN-20 TO 2026-DEC-29. PREDICTS-> 2027-MAR-26'
KERNELS = {
    KERNEL: KERNEL_SHA256,
    '.sky-tools/spice/kernels/moon_pa_de440_200625.bpc': '60cd55aa401ea2ea97360636f567554bfe4e37bb829f901b4460a455dfaf783f',
    '.sky-tools/spice/kernels/moon_de440_250416.tf': 'a47c71e9c9f33796bdafb2c9d69a7ee447b6016ecad80f71cd6f3e479f9cf768',
}
# id, name, center, target solution, center solution, position step, frame, rotation step (s).
# Steps: tasks/SS-06A/research.md section 3. No frame means no rotation is claimed.
BODIES = [
    (199, 'Mercury', 10, 'DE441', 'DE441', 600, 'IAU_MERCURY', 3600),
    (299, 'Venus', 10, 'DE441', 'DE441', 1800, 'IAU_VENUS', 3600),
    (399, 'Earth', 10, 'DE441', 'DE441', 1800, 'ITRF93', 3600),
    (301, 'Moon', 399, 'DE441', 'DE441', 1800, 'MOON_ME', 3600),
    (499, 'Mars', 10, 'mar099', 'DE441', 1800, 'IAU_MARS', 3600),
    (401, 'Phobos', 499, 'mar099', 'mar099', 600, None, None),
    (402, 'Deimos', 499, 'mar099', 'mar099', 600, None, None),
]
STEPS = {504: 1200, 606: 1200, 704: 1200, 608: 1800, 802: 1800}
TURNS = {601: 600, 603: 1800, 705: 1800}
PLANETS = {599: ('jup365_merged', 'jup365_merged', 600), 699: ('sat441l', 'DE441', 1800),
           799: ('ura184_merged', 'ura184_merged', 1800), 899: ('nep098_merged', 'nep098_merged', 1800)}
for system in SYSTEMS:
    target, sun, step = PLANETS[system['parent']]
    BODIES.append((system['parent'], system['name'], 10, target, sun, step, 'IAU_' + system['name'].upper(), 3600))
    for moon in system['moons']:
        BODIES.append((moon['id'], moon['name'], system['parent'], target, target, STEPS.get(moon['id'], 600),
                       moon['frame'], moon['frame'] and TURNS.get(moon['id'], 3600)))
NAMES = {10: 'Sun', **{b[0]: b[1] for b in BODIES}}
# Radii only place the body-fixed sites on planets and the Moon; directions are used.
SITES = {399: 6378.137, 301: 1737.4, 499: 3396.19, 199: 2440.53, 299: 6051.8,
         599: 71492, 699: 60268, 799: 25559, 899: 24764}


def table(raw, path, start, minutes, count, fields, columns):
    """Rows of numbers after checking signature, header, every epoch and completeness."""
    response = json.loads(raw)
    need(response.get('signature') == SIGNATURE, path + ': unexpected API signature')
    result = response.get('result', '')
    need('$$SOE' in result and '$$EOE' in result, path + ': no table\n' + result[-600:])
    header, rest = result.split('$$SOE', 1)
    body, _ = rest.split('$$EOE', 1)
    flat = re.sub(r'\s+', ' ', header)
    for field in [f'Step-size : {minutes} minutes', 'Center-site name: BODY CENTER', 'Output units : KM-S',
                  'Output type : GEOMETRIC cartesian states', 'Reference frame : ICRF',
                  'Start time : A.D. ' + start.strftime('%Y-%b-%d %H:%M:%S.0000 TDB'), *fields]:
        need(field in flat, f'{path}: expected {field}')
    lines = body.strip().splitlines()
    need(len(lines) == count, f'{path}: {len(lines)} rows, expected {count}')
    rows = []
    for i, line in enumerate(lines):
        jd, date, *values = [v.strip() for v in line.strip().rstrip(',').split(',')]
        at = start + datetime.timedelta(minutes=i * minutes)
        need(date == at.strftime('A.D. %Y-%b-%d %H:%M:%S.0000') and len(values) == columns and
             abs(float(jd) - EPOCH - (at - START).total_seconds() / 86400) < 1e-8, f'{path}: row {i}')
        rows.append([float(v) for v in values])
    rows = np.array(rows)
    need(np.isfinite(rows).all(), path + ': not finite')
    return header, flat, rows


def request(command, center, start, minutes, form):
    # One minute past the end, so that rounding cannot lose the last row.
    stop = STOP + datetime.timedelta(minutes=1)
    return API + urllib.parse.urlencode({
        'format': 'json', 'COMMAND': f"'{command}'", 'OBJ_DATA': 'NO' if form == 1 else 'YES', 'EPHEM_TYPE': 'VECTORS',
        'CENTER': f"'500@{center}'", 'START_TIME': start.strftime("'%Y-%b-%d %H:%M'"), 'STOP_TIME': stop.strftime("'%Y-%b-%d %H:%M'"),
        'STEP_SIZE': f'{minutes}m', 'REF_PLANE': 'FRAME', 'REF_SYSTEM': 'ICRF', 'TIME_TYPE': 'TDB', 'VEC_CORR': 'NONE',
        'OUT_UNITS': 'KM-S', 'CSV_FORMAT': 'YES', 'VEC_TABLE': str(form)}, quote_via=urllib.parse.quote)


def earth_file(flat, path, required):
    """Horizons names its Earth orientation file only where it uses one: Earth's axes, Earth as center, UTC."""
    named = re.findall(r'EOP file : (\S+) EOP coverage : (.*?2\d{3}-[A-Z]{3}-\d\d) ', flat)
    need(set(named) <= {(EOP, EOP_COVERAGE)} and (named or not required),
         f'{path}: Earth orientation file {named}, expected {EOP}')


def vectors(body, center, minutes, late=False):
    """States of a body. late: the last row, not the first, falls on the end of coverage."""
    id, name, parent, target, own, *_ = body
    sun = next(b for b in BODIES if b[0] == (id if parent == 10 else parent))[4]
    source = own if center == parent else sun
    count = SPAN // 60 // minutes + 1
    start = STOP - datetime.timedelta(minutes=(count - 1) * minutes) if late else START
    path = f'cache/jpl/13w-{id}-{center}-{minutes}m.json'
    url = request(id, center, start, minutes, 2)
    raw, store = cached(path, url)
    header, flat, rows = table(raw, path, start, minutes, count, [
        f'Target body name: {name} ({id}) {{source: {target}}}', f'Center body name: {NAMES[center]} ({center}) {{source: {source}}}',
        'JDTDB, Calendar Date (TDB), X, Y, Z, VX, VY, VZ,'], 6)
    earth_file(flat, path, center == 399)
    store()
    first = int((start - START).total_seconds())
    return {'url': url, 'raw': path, 'sha256': hashlib.sha256(raw).hexdigest()}, header, first, rows


def unit(v):
    # sum() compensates its rounding, as in acquisition/orientation.rb: same axes, same bits.
    length = math.sqrt(sum(x * x for x in v))
    return [x / length for x in v]


def axis(body, name, minutes, sense=None):
    """Unit direction of a body-fixed axis in ICRF, and Horizons' longitude sense."""
    id, title, _, target, *_ = body
    radius = SITES.get(id) or float(sp.bodvrd(str(id), 'RADII', 3)[1][0])
    site = {'x': (0, radius, 0), 'y': (90 if sense == 'E' else -90, radius, 0), 'z': (0, 0, radius)}[name]
    path = f'cache/jpl/13w-axis-{id}-{name}-{minutes}m.json'
    url = request('c: %.10g,%.10g,%.10g@%d' % (*site, id), id, START, minutes, 1)
    raw, store = cached(path, url)
    _, flat, rows = table(raw, path, START, minutes, SPAN // 60 // minutes + 1, [
        f'Target body name: {title} ({id}) {{source: {target}}}', 'Target point : (user defined coordinates below)',
        f'Center body name: {title} ({id}) {{source: {target}}}', 'Output format : 1 (position only)',
        'JDTDB, Calendar Date (TDB), X, Y, Z,'], 3)
    used = re.search(r'Target cylindric: ([^{]+)\{([EW])-lon\(deg\),Dxy\(km\),Dz\(km\)\}', flat)
    need(used, path + ': no longitude sense')
    longitude, dxy, dz = map(float, used[1].split(','))
    need(abs((longitude - site[0] + 180) % 360 - 180) < 1e-6 and abs(dxy - site[1]) < 1e-6 and abs(dz - site[2]) < 1e-6,
         f'{path}: wrong site {used[1]}')
    need(sense in (None, used[2]), path + ': longitude sense changed')
    earth_file(flat, path, id == 399)
    length = np.linalg.norm(rows, axis=1)
    need(abs(length / radius - 1).max() < 1e-9, path + ': not on the reference sphere')
    store()
    return {'axis': name, 'url': url, 'raw': path, 'sha256': hashlib.sha256(raw).hexdigest()}, np.array([unit(row) for row in rows.tolist()]), used[2]


def clock():
    """TDB - UTC in seconds once a day, from Horizons observer quantity 30."""
    path = 'cache/jpl/13w-tdb-utc.json'
    url = API + urllib.parse.urlencode({
        'format': 'json', 'COMMAND': "'10'", 'OBJ_DATA': 'NO', 'EPHEM_TYPE': 'OBSERVER', 'CENTER': "'500@399'",
        'START_TIME': "'2026-Dec-28 00:00'", 'STOP_TIME': "'2027-Mar-31 00:00'", 'STEP_SIZE': '1d', 'TIME_TYPE': 'UT',
        'QUANTITIES': "'30'", 'CSV_FORMAT': 'YES', 'EXTRA_PREC': 'YES'}, quote_via=urllib.parse.quote)
    raw, store = cached(path, url)
    response = json.loads(raw)
    result = response.get('result', '')
    need(response.get('signature') == SIGNATURE and '$$SOE' in result and '$$EOE' in result, path + ': no table\n' + result[-600:])
    header, rest = result.split('$$SOE')
    need('TDB-UT' in header, path + ': no TDB-UT column')
    earth_file(re.sub(r'\s+', ' ', header), path, True)
    rows = [[v.strip() for v in line.split(',')] for line in rest.split('$$EOE')[0].strip().splitlines()]
    need(len(rows) == 94, f'{path}: {len(rows)} rows')
    store()
    return {'url': url, 'raw': path, 'sha256': hashlib.sha256(raw).hexdigest()}, header, rows


def acquire():
    """Everything from Horizons, in a fixed order. Earth first, so a changed orientation file stops it early."""
    order = sorted(BODIES, key=lambda b: b[0] != 399)
    data = {'clock': clock()}
    for body in order:
        id, _, parent, *_, step, frame, turn = body
        own = data[id] = {}
        if id == 399:
            own['axes'] = [axis(body, n, turn // 60, 'E') for n in 'xyz']
            own['known'] = [axis(body, n, 439, 'E') for n in 'xyz']
        own['knots'] = vectors(body, parent, step // 60)
        own['withheld'] = vectors(body, parent, 439, late=True)
        if parent != 10:
            own['direct'] = vectors(body, 10, 439)
        if frame and id != 399:
            x = axis(body, 'x', 911)
            own['known'] = [x, axis(body, 'z', 911, x[2])]
            if parent == 10 or id == 301:  # Measured once per system, so a mirrored frame cannot pass.
                own['known'].insert(1, axis(body, 'y', 911, x[2]))
    return data


def expected(id, seconds):
    """IAU pole (deg) and spin (deg/day) from the constants in pck00011, evaluated here without
    SPICE's own rotation code, which builds the quaternions."""
    def constants(owner, item):
        name = f'BODY{owner}_{item}'
        return list(sp.gdpool(name, 0, 200)) if sp.expool(name) else []

    def angles(et):
        days = et / 86400
        t = days / 36525
        planet = id // 100
        phase = constants(planet, 'NUT_PREC_ANGLES')
        size = int((constants(planet, 'MAX_PHASE_DEGREE') or [1])[0]) + 1
        phases = [math.radians(sum(c * t**n for n, c in enumerate(phase[i:i + size]))) for i in range(0, len(phase), size)]
        value = lambda item, x, f: sum(c * x**n for n, c in enumerate(constants(id, item))) + sum(
            c * f(p) for c, p in zip(constants(id, 'NUT_PREC_' + item.replace('POLE_', '')), phases))
        return value('POLE_RA', t, math.sin), value('POLE_DEC', t, math.cos), value('PM', days, math.sin)

    et = (EPOCH - 2451545) * 86400 + seconds
    ra, dec, _ = angles(et)
    # The turn about +Z also contains the small motion of the node along the equator.
    (r0, d0, w0), (r1, _, w1) = angles(et - 300), angles(et + 300)
    return [round(ra % 360, 6), round(dec, 6), round((w1 - w0 + (r1 - r0) * math.sin(math.radians(d0))) * 144, 6)]


# Earth and the Moon are not in that model: mean poles and spins, with the margins of SS-03.
FIXED = {399: ([0, 89.85, 360.98562], .2, .001), 301: ([269.995, 66.539, 13.17636], 2, .01)}
MODELS = {399: 'ITRF93', 301: 'Mean Earth (ME, DE440)'}
# Limits from SS-02, SS-04A and SS-05, relative to the center used in the file. No velocity limit: reported only.
LIMITS = {199: (1, .01), 299: (1, .01), 399: (1, .01), 301: (10, .01), 499: (1,), 401: (20000,), 402: (200,),
          599: (3, .02), 699: (5, .03), 799: (8, .04), 899: (10, .05),
          501: (837,), 502: (85.1,), 503: (10,), 504: (10,), 601: (5100,), 602: (1320,), 603: (439,), 604: (129,),
          605: (24.1,), 606: (10,), 608: (10,), 701: (89.7,), 702: (17.5,), 703: (10,), 704: (10,), 705: (620,),
          801: (10,), 802: (10,)}
FOLDER = 'public/ephemeris/'


def turned(m):
    """quaternion() in the arithmetic of acquisition/orientation.rb, for Earth."""
    trace = m[0][0] + m[1][1] + m[2][2]
    squares = [1 + 2 * m[i][i] - trace for i in range(3)] + [1 + trace]
    k = squares.index(max(squares))
    if k == 3:
        return np.array(unit([m[2][1] - m[1][2], m[0][2] - m[2][0], m[1][0] - m[0][1], squares[3]]))
    a, b = (k + 1) % 3, (k + 2) % 3
    q = [0, 0, 0, m[b][a] - m[a][b]]
    q[k], q[a], q[b] = squares[k], m[a][k] + m[k][a], m[b][k] + m[k][b]
    return np.array(unit(q))


def quaternions(matrices):
    """Continuous in sign over the whole span, so that weeks join."""
    states = []
    for m in matrices:
        q = turned(m) if isinstance(m, list) else quaternion(m)
        if (q @ states[-1] < 0) if states else (q[3] < 0):
            q = -q
        states.append(q)
    return np.array(states)


def rotation(body, own):
    id, frame, step = body[0], body[6], body[7]
    if id != 399:
        return quaternions(sp.pxform('J2000', frame, (EPOCH - 2451545) * 86400 + i * step) for i in range(SPAN // step + 1))
    x, y, z = (a[1] for a in own['axes'])
    need(abs(np.cross(z, x) - y).max() < 1e-9 and abs((x * z).sum(1)).max() < 1e-9, 'Earth axes are not a right-handed frame')
    states = []
    for a, c in zip(x.tolist(), z.tolist()):
        c = unit(c)
        a = unit([p - q * sum(u * v for u, v in zip(a, c)) for p, q in zip(a, c)])
        states.append([a, [c[1] * a[2] - c[2] * a[1], c[2] * a[0] - c[0] * a[2], c[0] * a[1] - c[1] * a[0]], c])
    return quaternions(states)


def build(data):
    raw = lambda path: {'file': os.path.basename(path), 'sha256': hashlib.sha256(open(path, 'rb').read()).hexdigest()}
    chunks, bodies, references = [[] for _ in range(WEEKS)], [], []
    slices = lambda rows, step, i: rows[i * WEEK // step:(i + 1) * WEEK // step + 1]
    kernel = '.sky-tools/spice/kernels/earth_000101_270327_261229.bpc'
    for body in BODIES:
        id, name, center, target, own_source, step, frame, turn = body
        own = data[id]
        source, header, first, states = own['knots']
        need(first == 0, name + ' start')
        # The two ends of coverage and every common time must be the same number in both responses.
        for other in [own['withheld']]:
            _, _, start, rows = other
            for i, row in enumerate(rows):
                k, rest = divmod(start + i * 26340, step)
                need(rest or (states[k] == row).all(), f'{name}: common rows differ at {start + i * 26340} s')
        entry = {'id': id, 'name': name, 'center': center, 'targetSolution': target, 'centerSolution': own_source,
                 'step': step, **source, 'limit_mm': LIMITS[id][0]}
        if len(LIMITS[id]) > 1:
            entry['limit_mm_s'] = LIMITS[id][1]
        if center == 499:
            entry['axesKm'] = [float(v) for v in re.search(r'Radius \(km\)\s*=([^D]+)', header)[1].split('x')]
        elif center not in (10, 399):
            entry.update(axesKm=[float(r) for r in sp.bodvrd(str(id), 'RADII', 3)[1]], radiusSource='NAIF pck00011.tpc, IAU 2015',
                         surface='neutral.png')
        reference = {'id': id, 'name': name, 'center': center,
                     'relative': {**own['withheld'][0], 'first': own['withheld'][2], 'step': 26340, 'states': own['withheld'][3].tolist()}}
        if 'direct' in own:
            reference['direct'] = {**own['direct'][0], 'first': 0, 'step': 26340, 'states': own['direct'][3].tolist()}
        turns = None
        if frame:
            turns = rotation(body, own)
            fixed, within, margin = FIXED.get(id, (None, .2, .001))
            entry['orientation'] = {
                'frame': frame, 'model': MODELS.get(id, 'IAU 2015'), 'step': turn, 'within_deg': within, 'margin': margin, 'limit_arcsec': .01,
                # Right ascension and declination of +Z, and spin about it, at the start of each week and at the end.
                'expected': [fixed or expected(id, i * WEEK) for i in range(WEEKS + 1)],
                'source': 'NASA/JPL Horizons axes' if id == 399 else 'NAIF kernels'}
            if id == 399:
                entry['orientation']['sources'] = [a[0] for a in own['axes']]
            names = [a[0]['axis'] for a in own['known']]
            axes = [a[1] for a in own['known']]
            x, z = axes[names.index('x')], axes[names.index('z')]
            need(abs((x * z).sum(1)).max() < 1e-9, name + ': axes are not perpendicular')
            if 'y' in names:
                need(abs(np.cross(z, x) - axes[names.index('y')]).max() < 1e-9, name + ': Y is not Z cross X')
            reference['axes'] = {'first': 0, 'step': 26340 if id == 399 else 54660, 'sources': [a[0] for a in own['known']],
                                 'longitude': own['known'][0][2], 'states': np.hstack([x, z]).tolist()}
            if id == 399:
                sp.furnsh(kernel)
                until = 88 * 86400
                m = [sp.pxform('J2000', 'ITRF93', (EPOCH - 2451545) * 86400 + t) for t in range(0, until, 26340)]
                reference['kernel'] = {**raw(kernel), 'until': until, 'first': 0, 'step': 26340, 'limit_arcsec': .1,
                                       'states': [[*a[0], *a[2]] for a in m]}
                sp.unload(kernel)
        for i, chunk in enumerate(chunks):
            chunk.append(slices(states, step, i))
            if frame:
                chunk.append(slices(turns, turn, i))
        bodies.append(entry)
        references.append(reference)
    os.makedirs(FOLDER, exist_ok=True)
    weeks = []
    for i, chunk in enumerate(chunks):
        content = b''.join(np.asarray(c, '<f8').tobytes() for c in chunk)
        file = f'week-{i:02}.bin'
        with open(FOLDER + file, 'wb') as f:
            f.write(content)
        weeks.append({'file': file, 'bytes': len(content), 'sha256': hashlib.sha256(content).hexdigest()})
    source, _, days = data['clock']
    dates = [d for d in days if d[0].endswith('-01 00:00') or d[0] in ('2026-Dec-28 00:00', '2026-Dec-29 00:00', '2027-Mar-29 00:00', '2027-Mar-30 00:00')]
    offsets = [float(d[-2]) for d in days]
    need(all(abs(o - 69.184) < .002 for o in offsets), f'TDB-UTC {min(offsets)} to {max(offsets)} s')
    meta = {'signature': SIGNATURE, 'epochJD_TDB': EPOCH, 'time': 'TDB seconds from epoch', 'frame': 'ICRF',
            'correction': 'NONE', 'units': 'km, km/s', 'duration': SPAN}
    manifest = {
        **meta, 'week': WEEK, 'interpolation': {'position': 'cubic Hermite', 'rotation': 'slerp'},
        'layout': 'Little-endian float64. For each body: x, y, z, vx, vy, vz rows from the start of the week to its end, both included, then x, y, z, w quaternions.',
        'rotation': {'direction': 'ICRF to body-fixed: v_body = q v q*', 'order': 'x, y, z, w', 'kernels': [raw(k) for k in KERNELS]},
        'earthOrientation': {'file': EOP, 'coverage': EOP_COVERAGE, 'longRangeFrom': 87 * 86400 + 69.184},
        'utc': {**source, 'tdbMinusUtc': 69.184, 'neglected': 'Periodic terms, under 0.002 s', 'assumes': 'No new leap second',
                'samples': [[d[0], float(d[-2])] for d in dates]},
        'bodies': bodies, 'weeks': weeks}
    text = json.dumps(manifest, indent=1, ensure_ascii=False, allow_nan=False)
    text = re.sub(r'\[\s+([^\[\]{}]*?)\s+\]', lambda m: '[' + re.sub(r'\s+', ' ', m[1]) + ']', text).encode()
    with open(FOLDER + 'manifest.json', 'wb') as f:
        f.write(text)
    with open('public/check-ephemeris.json', 'w') as f:
        json.dump({**meta, 'layout': 'Axes: unit +X and +Z body axes in ICRF, 6 values per row', 'references': references},
                  f, separators=(',', ':'), allow_nan=False)
    digest = hashlib.sha256(text).hexdigest()
    print('week', weeks[0]['bytes'], 'bytes, manifest', len(text), digest)
    need(digest in open('public/ephemeris.js').read(), 'Set MANIFEST in public/ephemeris.js to the digest above')


def main():
    for path, digest in KERNELS.items():
        with open(path, 'rb') as f:
            found = hashlib.sha256(f.read()).hexdigest()
        need(digest == found, 'Unexpected ' + path)
        sp.furnsh(path)
    data = acquire()
    if 'fetch' not in sys.argv:
        build(data)


if __name__ == '__main__':
    main()
