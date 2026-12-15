import gzip
import json
import math
import re
import struct
import sys
import xml.etree.ElementTree as ET

Q = 32
NS = '{http://www.w3.org/2000/svg}'
TOK = re.compile(r'[A-Za-z]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?')


def varint(out, n):
    n = (n << 1) ^ (n >> 63) if n < 0 else n << 1
    uvarint(out, n)


def uvarint(out, n):
    while n > 127:
        out.append((n & 127) | 128)
        n >>= 7
    out.append(n)


def parse(d):
    tok = TOK.findall(d)
    i, cmd, subs, cur, x, y = 0, None, [], None, 0.0, 0.0
    while i < len(tok):
        if tok[i].isalpha():
            cmd = tok[i]
            i += 1
            if cmd == 'Z':
                cur['z'] = 1
                x, y = cur['s']
                cur = None
                continue
        if cmd == 'M':
            x, y = float(tok[i]), float(tok[i + 1])
            i += 2
            cur = {'s': (x, y), 'seg': [], 'z': 0}
            subs.append(cur)
            cmd = 'L'
            continue
        if cur is None:
            cur = {'s': (x, y), 'seg': [], 'z': 0}
            subs.append(cur)
        if cmd == 'L':
            x, y = float(tok[i]), float(tok[i + 1])
            i += 2
            cur['seg'].append((x, y))
        elif cmd == 'H':
            x = float(tok[i])
            i += 1
            cur['seg'].append((x, y))
        elif cmd == 'V':
            y = float(tok[i])
            i += 1
            cur['seg'].append((x, y))
        elif cmd == 'C':
            v = [float(t) for t in tok[i:i + 6]]
            i += 6
            x, y = v[4], v[5]
            cur['seg'].append(tuple(v))
        else:
            raise ValueError('unsupported command ' + str(cmd))
    return subs


def rect(e):
    x, y, w, h = (float(e.get(k) or 0) for k in ('x', 'y', 'width', 'height'))
    pts = [(x, y), (x + w, y), (x + w, y + h), (x, y + h)]
    t = e.get('transform')
    if t:
        m = re.fullmatch(r'(rotate|matrix)\(([^)]+)\)', t.strip())
        v = [float(n) for n in re.split(r'[ ,]+', m.group(2).strip())]
        if m.group(1) == 'rotate':
            a = math.radians(v[0])
            cx, cy = (v[1], v[2]) if len(v) == 3 else (0, 0)
            c, s = math.cos(a), math.sin(a)
            pts = [(cx + (px - cx) * c - (py - cy) * s, cy + (px - cx) * s + (py - cy) * c) for px, py in pts]
        else:
            a, b, c, d, tx, ty = v
            pts = [(a * px + c * py + tx, b * px + d * py + ty) for px, py in pts]
    return [{'s': pts[0], 'seg': pts[1:], 'z': 1}]


def main(src, dst):
    root = ET.fromstring(gzip.open(src).read())
    grads, gid = [], {}
    for g in root.iter(NS + 'linearGradient'):
        gid[g.get('id')] = {
            'p': [float(g.get(k)) for k in ('x1', 'y1', 'x2', 'y2')],
            's': [[float(s.get('offset') or 0), s.get('stop-color'), float(s.get('stop-opacity') or 1)] for s in g],
        }
    used = {}

    def paint(v):
        if not v or v == 'none':
            return None
        m = re.fullmatch(r'url\(#([^)]+)\)', v)
        if not m:
            return v
        if m.group(1) not in used:
            used[m.group(1)] = len(grads)
            grads.append(gid[m.group(1)])
        return used[m.group(1)]

    styles, sid, body = [], {}, bytearray()
    n = {'el': 0, 'sub': 0, 'seg': 0, 'pt': 0}
    for e in root:
        kind = e.tag.replace(NS, '')
        if kind not in ('path', 'rect'):
            continue
        st = {'f': paint(e.get('fill')), 's': paint(e.get('stroke'))}
        if st['f'] is None and st['s'] is None:
            continue
        if st['s'] is not None:
            st['w'] = float(e.get('stroke-width') or 1)
            if e.get('stroke-dasharray'):
                st['d'] = [float(v) for v in re.split(r'[ ,]+', e.get('stroke-dasharray').strip())]
            if e.get('stroke-linecap'):
                st['c'] = e.get('stroke-linecap')
            if e.get('stroke-opacity'):
                st['so'] = float(e.get('stroke-opacity'))
        if e.get('opacity'):
            st['o'] = float(e.get('opacity'))
        if e.get('fill-rule') == 'evenodd':
            st['e'] = 1
        for k in e.attrib:
            assert k in ('d', 'fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linecap', 'stroke-opacity', 'opacity', 'fill-rule', 'clip-rule', 'x', 'y', 'width', 'height', 'transform'), k
        assert kind == 'rect' or not e.get('transform')
        key = json.dumps(st, sort_keys=True)
        if key not in sid:
            sid[key] = len(styles)
            styles.append(st)
        subs = [s for s in (parse(e.get('d')) if kind == 'path' else rect(e)) if s['seg']]
        if not subs:
            continue
        uvarint(body, sid[key])
        uvarint(body, len(subs))
        n['el'] += 1
        q = lambda v: int(round(v * Q))
        px = py = 0
        for s in subs:
            n['sub'] += 1
            x, y = q(s['s'][0]), q(s['s'][1])
            varint(body, x - px)
            varint(body, y - py)
            px, py = x, y
            n['pt'] += 1
            runs = []
            for g in s['seg']:
                t = 1 if len(g) == 6 else 0
                if runs and runs[-1][0] == t:
                    runs[-1][1].append(g)
                else:
                    runs.append((t, [g]))
            uvarint(body, len(runs) << 1 | s['z'])
            for t, segs in runs:
                uvarint(body, len(segs) << 1 | t)
                n['seg'] += len(segs)
                for g in segs:
                    for j in range(0, len(g), 2):
                        x, y = q(g[j]), q(g[j + 1])
                        varint(body, x - px)
                        varint(body, y - py)
                        px, py = x, y
                        n['pt'] += 1
    head = json.dumps({'q': Q, 'n': n, 'styles': styles, 'grads': grads}, separators=(',', ':')).encode()
    open(dst, 'wb').write(struct.pack('<I', len(head)) + head + bytes(body))
    print(n, 'styles', len(styles), 'grads', len(grads), 'bytes', 4 + len(head) + len(body), 'gz', len(gzip.compress(bytes(body), 9)))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
