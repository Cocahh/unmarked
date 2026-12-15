(() => {
  const BLEED = 1;
  const V = (document.currentScript && document.currentScript.src.split('?')[1]) || '';
  L.VectorMap = L.GridLayer.extend({
    options: { tileSize: 256, minZoom: 0, maxZoom: 6, keepBuffer: 2, updateWhenIdle: false, updateInterval: 120, pad: 192, className: 'vec', zoomSnap: .25, offset: [2464, -5384], slow: 260 },
    initialize: function (dir, o) {
      L.setOptions(this, o);
      this._dir = dir; this._jobs = []; this._sent = new Map(); this._seq = 0; this._times = []; this._spawns = 0; this.ok = false;
    },
    boot: function () {
      if (!window.Worker || !window.OffscreenCanvas || !window.ImageBitmapRenderingContext) { setTimeout(() => this._fail('unsupported')); return this }
      this._spawn();
      return this;
    },
    _spawn: function () {
      if (++this._spawns > 3) return this._fail('worker');
      if (this._w) this._w.terminate();
      this.ok = false; this._sent.clear();
      const w = this._w = new Worker(this._dir + 'worker.js?' + V);
      w.onerror = () => this._fail('worker error');
      w.onmessage = e => this._got(e.data);
      w.postMessage({ load: 'leonida.bin?v=1' });
    },
    _fail: function (why) {
      if (this.dead) return;
      this.dead = why; this._jobs = []; clearTimeout(this._dog);
      if (this._w) this._w.terminate();
      this.fire('fail', { why });
    },
    onAdd: function (map) {
      L.GridLayer.prototype.onAdd.call(this, map);
      map.on('zoomend', this._settle, this);
      this.on('tileunload', this._drop, this);
      this._vis = () => { if (!document.hidden) this._sharpen(true) };
      document.addEventListener('visibilitychange', this._vis);
    },
    onRemove: function (map) {
      map.off('zoomend', this._settle, this);
      document.removeEventListener('visibilitychange', this._vis);
      L.GridLayer.prototype.onRemove.call(this, map);
      this.off('tileunload', this._drop, this);
    },
    _setView: function (c, z, keep, still) {
      if (this._tileZoom != null && Math.round(z) < this._tileZoom) this._quick = true;
      this._goal = z;
      L.GridLayer.prototype._setView.call(this, c, z, !!keep && this._map._animatingZoom, still);
    },
    _update: function (c) {
      const m = this._map, z = m && m._zoom;
      if (!m || !m._animatingZoom) return L.GridLayer.prototype._update.call(this, c);
      m._zoom = m._animateToZoom;
      try { L.GridLayer.prototype._update.call(this, c || m._animateToCenter) } finally { m._zoom = z }
    },
    _getTiledPixelBounds: function (c) {
      const m = this._map, z = m._animatingZoom ? m._animateToZoom : m.getZoom(), p = this.options.pad;
      const mid = m.project(c, this._tileZoom).floor(), half = m.getSize().divideBy(m.getZoomScale(z, this._tileZoom) * 2).add([p, p]);
      return L.bounds(mid.subtract(half), mid.add(half));
    },
    _initTile: function (t) {
      L.GridLayer.prototype._initTile.call(this, t);
      t.style.width = t.style.height = this.options.tileSize + BLEED + 'px';
    },
    _size: function (z) {
      const s = this.options.zoomSnap, cur = this._goal == null ? this._map.getZoom() : this._goal, rest = Math.abs(cur / s - Math.round(cur / s)) < .02;
      const m = Math.min(this._map.getMaxZoom(), rest ? Math.round(cur / s) * s : cur);
      const d = Math.min(3, window.devicePixelRatio || 1) * Math.max(.5, Math.min(rest ? 1.5 : 1, Math.pow(2, m - z)));
      return Math.ceil((this.options.tileSize + BLEED) * d);
    },
    createTile: function (coords, done) {
      const c = document.createElement('canvas');
      c._v = { coords, done, px: 0, id: 0 };
      this._ask(c);
      return c;
    },
    _ask: function (c) {
      if (!this._jobs.includes(c)) this._jobs.push(c);
      if (!this._tick) this._tick = setTimeout(() => { this._tick = 0; this._pump() });
    },
    _drop: function (e) {
      const c = e.tile, i = this._jobs.indexOf(c);
      if (i >= 0) this._jobs.splice(i, 1);
      if (c._v) { c._v.gone = true; c.width = c.height = 0 }
    },
    _settle: function () { this._sharpen(); this._pump() },
    _sharpen: function (all) {
      for (const k in this._tiles) {
        const t = this._tiles[k];
        if (t.current && t.el._v.px && (all === true || this._size(t.coords.z) > t.el._v.px * 1.02)) this._ask(t.el);
      }
    },
    _pump: function () {
      while (this.ok && !this.dead && this._map && this._jobs.length && this._sent.size < (this._map._animatingZoom ? 2 : 3)) {
        if (this._map._animatingZoom && !this._jobs.some(c => !c._v.px)) return;
        this._send();
      }
    },
    _send: function () {
      const z = this._tileZoom, ctr = this._map.getCenter();
      let best = 0, bs = Infinity;
      this._jobs.forEach((c, i) => {
        const q = c._v.coords, p = this._map.project(ctr, q.z).divideBy(this.options.tileSize);
        const s = Math.hypot(q.x + .5 - p.x, q.y + .5 - p.y) + (q.z === z ? 0 : 1000) + (c._v.px ? 100 : 0);
        if (s < bs) { bs = s; best = i }
      });
      const c = this._jobs.splice(best, 1)[0], q = c._v.coords, px = Math.ceil(this._size(q.z) * (this._quick && !c._v.px ? .5 : 1)), T = this.options.tileSize, u = Math.pow(2, 5 - q.z);
      const id = ++this._seq;
      this._sent.set(id, { c, px, t: performance.now() });
      this._w.postMessage({ id, w: px, h: px, k: px / (T + BLEED) / u, X: q.x * T * u + this.options.offset[0], Y: q.y * T * u + this.options.offset[1] });
      this._watch();
    },
    _watch: function () {
      clearTimeout(this._dog);
      this._dog = setTimeout(() => {
        if (!this._sent.size) return;
        if (document.hidden) return this._watch();
        for (const s of this._sent.values()) if (!s.c._v.gone) this._jobs.push(s.c);
        this._spawn();
      }, 5000);
    },
    _got: function (m) {
      if (this.dead) return;
      if (m.error) return this._fail(m.error);
      if (m.ready) { this.ok = true; this.parseMs = m.ms; this.fire('ready'); this._pump(); return }
      const s = this._sent.get(m.id);
      if (!s) { if (m.bmp) m.bmp.close(); return }
      this._sent.delete(m.id);
      if (this._sent.size) this._watch(); else clearTimeout(this._dog);
      const v = s.c._v;
      if (v.gone) m.bmp.close();
      else {
        const x = s.c.getContext('bitmaprenderer');
        if (!x) return this._fail('bitmaprenderer');
        x.transferFromImageBitmap(m.bmp);
        const first = !v.px; v.px = s.px;
        if (first) v.done(null, s.c);
      }
      if (!document.hidden) {
        this._times.push(performance.now() - Math.max(s.t, this._last || 0));
        if (this._times.length > 24) this._times.shift();
        if (this._times.length === 24 && this._times.slice().sort((a, b) => a - b)[12] > this.options.slow) return this._fail('slow');
      }
      this._last = performance.now();
      if (this._quick && !this._jobs.some(c => !c._v.px) && ![...this._sent.values()].some(x => !x.c._v.px)) { this._quick = false; this._sharpen() }
      this._pump();
    },
  });
})();
