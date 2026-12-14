import base64
import json
import math
import sys

LANDMARKS = '/private/tmp/claude-501/s/517261517954/scratchpad/scout/landmarks6.json'

REGIONS = [
    ("Vice City", 328, 815, "l"), ("Vice Beach", 1489, 872, "m"), ("Port Gellhorn", -7246, 4272, "l"),
    ("Ambrosia", -3423, 4514, "m"), ("Mount Kalaga", -3905, 6049, "l"), ("Grassrivers", -3799, -4196, "l"),
    ("Leonida Keys", -4298, -6496, "l"), ("Key Lento", -2028, -6014, "s"), ("Watson Bay", -4908, -3552, "s"),
    ("Hamlet", -2913, -3156, "s"), ("Capri", -7131, 104, "s"), ("Waning Sands", -281, 3993, "s"), ("Goose Key", -7041, -7272, "s"),
]


def b64(s):
    return base64.b64encode(s.encode('utf-8')).decode() if s else ''


def main(src_path, out_path):
    res = json.load(open(src_path))
    places = {p['id']: p for p in res['places']}
    order = {o['id']: o for o in res['ranked']['order']}
    lm = json.load(open(LANDMARKS))
    xs = [v[1][0] for v in lm.values() if len(v[1]) == 2]
    ys = [v[1][1] for v in lm.values() if len(v[1]) == 2]
    report = []
    out = []
    for pid, p in places.items():
        o = order.get(pid)
        if not o:
            report.append(f'NOT RANKED {pid}')
            continue
        if p['done'] == 'done':
            report.append(f'SKIP done {p["name_en"]}')
            continue
        x, y = p['x'], p['y']
        if not (min(xs) - 500 < x < max(xs) + 500 and min(ys) - 500 < y < max(ys) + 500) or (x == 0 and y == 0):
            report.append(f'BAD COORDS {pid} {x},{y}')
            continue
        lid = p.get('landmark_id') or ''
        if lid in lm and len(lm[lid][1]) == 2:
            d = math.hypot(lm[lid][1][0] - x, lm[lid][1][1] - y)
            if d > 400:
                report.append(f'FAR FROM LANDMARK {pid} {lid} d={d:.0f}')
        rec = {
            'id': pid, 'cat': p['family'], 'label': o['label'], 'area': p['area'],
            'x': round(x), 'y': round(y), 'prec': p['precision'], 'rank': o['rank'], 'tier': o['tier'],
            'finale': p['missable'] in ('locks_after_finale', 'time_limited'),
            'status': {'started': 'started', 'maybe_done': 'maybe_done'}.get(p['done'], 'new'),
            'hint': b64(o['hint']), 'nudge': b64(o['nudge']), 'name': b64(p['name_en']), 'namePt': b64(p.get('name_pt') or ''),
        }
        if p['precision'] != 'exact' and p.get('radius_m'):
            rec['r'] = int(p['radius_m'])
        if p.get('parts', 1) > 1:
            rec['parts'] = p['parts']
        if p.get('time'):
            rec['time'] = p['time']
        if p.get('character') in ('jason', 'lucia', 'both'):
            rec['character'] = p['character']
        out.append(rec)
    out.sort(key=lambda r: r['rank'])
    for i, r in enumerate(out, 1):
        r['rank'] = i
    data = {'regions': [{'name': n, 'x': x, 'y': y, 'size': s} for n, x, y, s in REGIONS], 'places': out}
    open(out_path, 'w').write('window.LEONIDA = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print('\n'.join(report))
    print(len(out), 'places written')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
