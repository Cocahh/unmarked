import base64
import json
import math
import os
import sys

LANDMARKS = os.path.expanduser('~/Projects/leonida-mapsrc/landmarks6.json')

REGIONS = [
    ("Vice City", 328, 815, "l"), ("Vice Beach", 1489, 872, "m"), ("Port Gellhorn", -7246, 4272, "l"),
    ("Ambrosia", -3423, 4514, "m"), ("Mount Kalaga", -3905, 6049, "l"), ("Grassrivers", -3799, -4196, "l"),
    ("Leonida Keys", -4298, -6496, "l"), ("Key Lento", -2028, -6014, "s"), ("Watson Bay", -4908, -3552, "s"),
    ("Hamlet", -2913, -3156, "s"), ("Capri", -7131, 104, "s"), ("Waning Sands", -281, 3993, "s"), ("Goose Key", -7041, -7272, "s"),
]


WIN = {
    'ufo-abduction-alien-chain': '22:00-03:00', 'circles-of-hell': '22:00-04:00', 'haunted-car-ghost-girl': '23:00-04:00',
    'vice-city-portal-tommy': '19:00-06:00', 'president-russo-bunkers': '07:00-12:00', 'kirk-skunk-ape': '20:00-05:00',
    'final-flush-no-flushers': '20:00-05:00', 'ghost-ship-cursed-knife': '00:00-03:30', 'killer-karen-lake-bonner': '00:00-05:00',
    'no-paws-clause': '21:00-04:30', 'merman': '07:00-19:00', 'naked-gene': '18:00-04:00', 'ufo-snipers': '22:00-02:00',
    'scarface-sunlite-motel': '12:00-15:00', 'backyard-wrestling-gentrifier': '07:00-19:00', 'rita-psychic': '21:00-05:00',
    'robot-doll-warehouse': '20:00-05:00', 'gliding-man-watchtowers': '22:00-03:00', 'bud-ufo-believer': '20:00-05:00',
    'tmnt-sewer-outfall': '22:00-05:00', 'pennywise-elevator': '00:00-05:00', 'ufo-house-ambrosia': '02:00-05:00',
    'voice-in-the-tall-grass': '03:30-04:30', 'jimmy-drunken-sailor': '02:00-04:00',
}


def win(pid):
    w = WIN.get(pid)
    if not w:
        return None
    a, b = w.split('-')
    m = lambda t: int(t[:2]) * 60 + int(t[3:])
    return [m(a), m(b)]


STEPS = {
    'gellhorn-missing-tourists': {
        'start': 2,
        'who': 'Either, alone at the end',
        'steps': [
            ("Read the Missing Persons poster in the Starlet Motel office. It adds the Kelly County Tip Line to your phone.", -5366, 3480, 0),
            ("Go to the long abandoned building just north of Moses' shop. Crawl in through the gap on the right and look at the three photos in the lockers.", -6425, 3336, 0),
            ("Tree photo. Go to the small C-shaped pond between the Wild Hog airstrip and town. Look inside the half-sunk car, then call the Kelly County Tip Line.", -6900, 3270, 380),
            ("Junkyard photo. Go to the junkyard just east of the Pay 'n' Spray. Open the trunk of the pink car, then call the tip line.", -6270, 3285, 300),
            ("Trailer photo. Go to the abandoned trailer park by the water tower, west of Hank's Waffles. Check under the trailer floor, then call the tip line.", -6420, 4545, 280),
            ("After the third call, go back to the building just north of Moses' shop with one character only. If your partner is with you, nothing happens.", -6425, 3336, 0),
            ("The game takes over from here. Follow it to the end, then come back and mark this as done.", None, None, 0),
        ],
    },
}


import os
_EXTRA = os.path.expanduser('~/Projects/leonida-mapsrc/steps_extra.json')
if os.path.exists(_EXTRA):
    for _p in json.load(open(_EXTRA)):
        if _p['id'] in STEPS or not _p.get('steps'):
            continue
        STEPS[_p['id']] = {
            'start': _p.get('start_index', 0) or 0,
            'who': _p.get('who_note', ''),
            'steps': [(st['text'], None if st.get('no_location') or not (st.get('x') or st.get('y')) else round(st['x']), None if st.get('no_location') or not (st.get('x') or st.get('y')) else round(st['y']), int(st.get('r') or 0)) for st in _p['steps']],
        }


WITH = {'ufo-abduction-alien-chain': 'alone', 'haunted-car-ghost-girl': 'alone'}


FINALE = {'circles-of-hell', 'gellhorn-missing-tourists', 'freddie-hurricane', 'robot-doll-warehouse'}


GATE = {
    'id': 'before-abe', 'cat': 'questline', 'label': 'Before you meet Abe', 'area': 'Downtown, Vice City',
    'x': -537, 'y': 198, 'prec': 'exact', 'tier': 'must', 'finale': True, 'gate': True, 'with': 'either', 'status': 'new',
    'name': 'Meet with Abe', 'namePt': 'Encontre-se com o Abe',
    'steps': [
        ("Spend the cash you carry on anything you still want, like cars, guns or property. Pocket cash is gone once the finale starts, and guides say Family Savings can't be withdrawn after the story.", None, None, 0),
        ("Keep $150,000 for Abe's fee. You pay it in the BuckMe app, to Lucretia Law Group.", None, None, 0),
        ("Optional. One guide says having $2,000,000 in Family Savings matters for the ending. Others finished with $500,000 and say it doesn't. Top it up only if you are close.", None, None, 0),
        ("Save to a new slot. Once you talk to Abe, the last two missions run back to back with no saving and no replay.", None, None, 0),
        ("Go to Abe's office when you are ready. After the credits the game brings you back to this moment, so everything else on the map stays open.", -537, 198, 0),
    ],
}


SPOTS = [
    {'id': 'photo-vice-city-casino', 'label': 'Vice City Casino', 'area': 'South of Waning Sands', 'x': -49, 'y': 3094,
     'tips': ["Park in the lot on the east side of the casino.",
              "Keep the casino behind the camera and look just south of east, toward the trees. North shows houses.",
              "Best on a rainy night, when the ground reflects the lights."]},
    {'id': 'photo-airport-lot', 'label': 'Airport parking lot', 'area': 'Vice City International Airport', 'x': -1770, 'y': -730,
     'tips': ["A wide open lot with trees along its edges.",
              "Look for white lamps at night. The streets around it glow orange.",
              "Keep the camera low to hide the city behind the trees."]},
    {'id': 'photo-evergreen-mall', 'label': 'Evergreen Mall', 'area': 'Waning Sands', 'x': -413, 'y': 4086,
     'tips': ["Use the big lot northwest of the mall.",
              "Frame one of the tall two-arm lamps beside the car.",
              "Keep the mall behind the camera."]},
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
            'finale': p['missable'] in ('locks_after_finale', 'time_limited') or pid in FINALE,
            'with': WITH.get(pid, p.get('_with', 'either')),
            'status': {'started': 'started', 'maybe_done': 'maybe_done'}.get(p['done'], 'new'),
            'hint': b64(o['hint']), 'nudge': b64(o['nudge']), 'name': b64(p['name_en']), 'namePt': b64(p.get('name_pt') or ''),
        }
        if p['precision'] != 'exact' and p.get('radius_m'):
            rec['r'] = int(p['radius_m'])
        if p.get('parts', 1) > 1:
            rec['parts'] = p['parts']
        if win(pid):
            rec['win'] = win(pid)
        if pid in STEPS:
            st = STEPS[pid]
            rec['steps'] = [dict(t=b64(t), **({'x': x, 'y': y} if x is not None else {}), **({'r': r} if r else {})) for t, x, y, r in st['steps']]
            rec['stepStart'] = st.get('start', 0)
            if st.get('who'):
                rec['whoNote'] = st['who']
        if p.get('character') in ('jason', 'lucia', 'both'):
            rec['character'] = p['character']
        out.append(rec)
    g = dict(GATE)
    g.update(rank=10 ** 6, name=b64(g['name']), namePt=b64(g['namePt']), hint='', nudge='', stepStart=0,
             steps=[dict(t=b64(t), **({'x': x, 'y': y} if x is not None else {})) for t, x, y, r in g['steps']])
    out.append(g)
    out.sort(key=lambda r: r['rank'])
    for i, r in enumerate(out, 1):
        r['rank'] = i
    for i, s in enumerate(SPOTS, len(out) + 1):
        out.append(dict(s, cat='photo', spot=True, prec='exact', rank=i, tier='spot', finale=False, status='new', **{'with': 'either'}))
    data = {'regions': [{'name': n, 'x': x, 'y': y, 'size': s} for n, x, y, s in REGIONS], 'places': out}
    open(out_path, 'w').write('window.LEONIDA = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print('\n'.join(report))
    print(len(out), 'places written')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
