# Gates B and C, from the project root:
#   .sky-tools/spice/venv/bin/python tasks/SS-04B/spice.py
# B: SPICE pxform with the cached pck00011. C: the published IAU 2015 terms,
# typed here as quoted in pck00011 and evaluated without SPICE code or kernels.
# Both against the withheld Horizons axes at 180 s; limit 0.01 arcsec.
import json
import numpy as np
import spiceypy as sp
LIMIT = .01
sp.furnsh('.sky-tools/spice/kernels/pck00011.tpc')
ref = json.load(open('public/check-orientation.json'))
T0 = (ref['epochJD_TDB'] - 2451545) * 86400
rad = np.radians
def angle(a, b):
    return np.degrees(2 * np.arcsin(np.linalg.norm(a - b) / np.sqrt(8))) * 3600
def iau(name, days):
    t = days / 36525
    s = lambda c, r: np.sin(rad(c + r * t))
    c = lambda c0, r: np.cos(rad(c0 + r * t))
    if name == 'Mercury':
        w = 329.5988 + 6.1385108 * days
        for k, a, r, amp in [(1, 174.7910857, 4.092335, .01067257), (2, 349.5821714, 8.184670, -.00112309),
                             (3, 164.3732571, 12.277005, -.00011040), (4, 339.1643429, 16.369340, -.00002539),
                             (5, 153.9554286, 20.461675, -.00000571)]:
            w += amp * np.sin(rad(a + r * days))
        return 281.0103 - .0328 * t, 61.4155 - .0049 * t, w
    if name == 'Venus':
        return 272.76, 67.16, 160.20 - 1.4813688 * days
    if name == 'Jupiter':
        J = [(99.360714, 4850.4046), (175.895369, 1191.9605), (300.323162, 262.5475), (114.012305, 6070.2476), (49.511251, 64.3000)]
        a = 268.056595 - .006499 * t + sum(k * s(*j) for k, j in zip([.000117, .000938, .001432, .000030, .002150], J))
        d = 64.495303 + .002413 * t + sum(k * c(*j) for k, j in zip([.000050, .000404, .000617, -.000013, .000926], J))
        return a, d, 284.95 + 870.5360000 * days
    if name == 'Saturn':
        return 40.589 - .036 * t, 83.537 - .004 * t, 38.90 + 810.7939024 * days
    if name == 'Uranus':
        return 257.311, -15.175, 203.81 - 501.1600928 * days
    if name == 'Neptune':
        n = (357.85, 52.316)
        return 299.36 + .70 * s(*n), 43.46 - .51 * c(*n), 249.978 + 541.1397757 * days - .48 * s(*n)
def matrix(a, d, w):
    a, d, w = rad(a), rad(d), rad(w)
    z = np.array([np.cos(d) * np.cos(a), np.cos(d) * np.sin(a), np.sin(d)])
    node = np.array([-np.sin(a), np.cos(a), 0.])
    x = np.cos(w) * node + np.sin(w) * np.cross(z, node)
    return np.array([x, np.cross(z, x), z])
bad = False
for body in ref['references'][3:]:
    got = {'B': [], 'C': []}
    for i, axes in enumerate(body['axes']):
        et = T0 + i * 180
        axes = np.array(axes).reshape(3, 3)
        got['B'].append(angle(np.array(sp.pxform('J2000', body['frame'], et)), axes))
        got['C'].append(angle(matrix(*iau(body['name'], et / 86400)), axes))
    for gate, e in got.items():
        e = np.array(e)
        bad |= not e.max() <= LIMIT
        print(gate, body['name'], len(e), 'max %.6f rms %.6f arcsec' % (e.max(), np.sqrt(np.mean(e**2))), 'PASS' if e.max() <= LIMIT else 'FAIL')
raise SystemExit(bad)
