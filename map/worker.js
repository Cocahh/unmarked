importScripts('render.js' + self.location.search);
let M = null;
const layer = (w, h) => { const c = new OffscreenCanvas(w, h); return c.getContext('2d') };
self.onmessage = async e => {
  const m = e.data;
  try {
    if (m.load) {
      const r = await fetch(m.load);
      if (!r.ok) throw new Error('map ' + r.status);
      const buf = await r.arrayBuffer(), t = performance.now();
      M = UnmarkedMap.parse(buf);
      self.postMessage({ ready: 1, ms: performance.now() - t });
      return;
    }
    const t = performance.now();
    const c = new OffscreenCanvas(m.w, m.h), ctx = c.getContext('2d', { alpha: false });
    UnmarkedMap.draw(ctx, M, m.X, m.Y, m.k, m.w, m.h, layer);
    const bmp = c.transferToImageBitmap();
    self.postMessage({ id: m.id, bmp, ms: performance.now() - t }, [bmp]);
  } catch (err) {
    self.postMessage({ error: String(err && err.message || err), id: m.id });
  }
};
