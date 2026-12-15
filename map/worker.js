importScripts('render.js' + self.location.search);
let M = null;
let main = null, side = null;
const sized = (c, w, h, o) => {
  if (!c) return new OffscreenCanvas(w, h).getContext('2d', o);
  if (c.canvas.width !== w || c.canvas.height !== h) { c.canvas.width = w; c.canvas.height = h }
  return c;
};
const layer = (w, h) => { side = sized(side, w, h); side.setTransform(1, 0, 0, 1, 0, 0); side.clearRect(0, 0, w, h); return side };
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
    main = sized(main, m.w, m.h, { alpha: false });
    UnmarkedMap.draw(main, M, m.X, m.Y, m.k, m.w, m.h, layer);
    const bmp = main.canvas.transferToImageBitmap();
    self.postMessage({ id: m.id, bmp, ms: performance.now() - t }, [bmp]);
  } catch (err) {
    self.postMessage({ error: String(err && err.message || err), id: m.id });
  }
};
