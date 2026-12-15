(function (root) {
  const CHUNK = 8;
  const SEA = '#2f86b4';

  function parse(buf) {
    const u8 = new Uint8Array(buf);
    const hl = new DataView(buf).getUint32(0, true);
    const H = JSON.parse(new TextDecoder().decode(u8.subarray(4, 4 + hl)));
    let p = 4 + hl;
    const uv = () => { let r = 0, s = 0, b; do { b = u8[p++]; r |= (b & 127) << s; s += 7 } while (b & 128); return r >>> 0 };
    const sv = () => { const n = uv(); return (n >>> 1) ^ -(n & 1) };
    const N = H.n, q = 1 / H.q;
    const maxCh = Math.ceil(N.seg / CHUNK) + N.sub;
    const M = {
      styles: H.styles, grads: H.grads, nEl: N.el,
      elStyle: new Uint16Array(N.el), elSub: new Uint32Array(N.el + 1), elBox: new Float32Array(N.el * 4),
      subCh: new Uint32Array(N.sub + 1), subPt: new Uint32Array(N.sub), subZ: new Uint8Array(N.sub), subBox: new Float32Array(N.sub * 4),
      chSeg: new Uint32Array(maxCh + 1), chPt: new Uint32Array(maxCh + 1), chBox: new Float32Array(maxCh * 4),
      op: new Uint8Array(N.seg), pt: new Float32Array(N.pt * 2),
    };
    let sub = 0, ch = 0, seg = 0, pt = 0;
    for (let e = 0; e < N.el; e++) {
      M.elStyle[e] = uv();
      const ns = uv();
      M.elSub[e] = sub;
      let x = 0, y = 0, ex0 = Infinity, ey0 = Infinity, ex1 = -Infinity, ey1 = -Infinity;
      for (let i = 0; i < ns; i++, sub++) {
        x += sv(); y += sv();
        M.subPt[sub] = pt; M.subCh[sub] = ch;
        M.pt[pt * 2] = x * q; M.pt[pt * 2 + 1] = y * q; pt++;
        const z = uv(); M.subZ[sub] = z & 1;
        let sx0 = Infinity, sy0 = Infinity, sx1 = -Infinity, sy1 = -Infinity, inCh = 0;
        let x0 = x, y0 = y, x1 = x, y1 = y;
        const close = () => {
          const b = ch * 4; M.chBox[b] = x0 * q; M.chBox[b + 1] = y0 * q; M.chBox[b + 2] = x1 * q; M.chBox[b + 3] = y1 * q; ch++;
          if (x0 < sx0) sx0 = x0; if (y0 < sy0) sy0 = y0; if (x1 > sx1) sx1 = x1; if (y1 > sy1) sy1 = y1;
          inCh = 0; x0 = x1 = x; y0 = y1 = y;
        };
        for (let r = 0, nr = z >>> 1; r < nr; r++) {
          const c = uv(), t = c & 1, n = c >>> 1, k = t ? 3 : 1;
          for (let j = 0; j < n; j++) {
            if (!inCh) { M.chSeg[ch] = seg; M.chPt[ch] = pt }
            M.op[seg++] = t;
            for (let m = 0; m < k; m++) {
              x += sv(); y += sv();
              M.pt[pt * 2] = x * q; M.pt[pt * 2 + 1] = y * q; pt++;
              if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
            }
            if (++inCh === CHUNK) close();
          }
        }
        if (inCh) close();
        const b = sub * 4; M.subBox[b] = sx0 * q; M.subBox[b + 1] = sy0 * q; M.subBox[b + 2] = sx1 * q; M.subBox[b + 3] = sy1 * q;
        if (sx0 < ex0) ex0 = sx0; if (sy0 < ey0) ey0 = sy0; if (sx1 > ex1) ex1 = sx1; if (sy1 > ey1) ey1 = sy1;
      }
      const b = e * 4; M.elBox[b] = ex0 * q; M.elBox[b + 1] = ey0 * q; M.elBox[b + 2] = ex1 * q; M.elBox[b + 3] = ey1 * q;
    }
    M.elSub[N.el] = sub; M.subCh[sub] = ch; M.chSeg[ch] = seg; M.chPt[ch] = pt;
    return M;
  }

  function trace(ctx, M, s, X0, Y0, X1, Y1, whole, tiny) {
    const { pt, op, chBox, chSeg, chPt } = M;
    let p = M.subPt[s] * 2;
    ctx.moveTo(pt[p], pt[p + 1]);
    for (let c = M.subCh[s], ce = M.subCh[s + 1]; c < ce; c++) {
      const b = c * 4;
      if (!whole && (chBox[b + 2] < X0 || chBox[b] > X1 || chBox[b + 3] < Y0 || chBox[b + 1] > Y1 || (chBox[b + 2] - chBox[b] < tiny && chBox[b + 3] - chBox[b + 1] < tiny))) {
        p = (chPt[c + 1] - 1) * 2;
        if (c + 1 === ce && s + 1 < M.subPt.length) p = (M.subPt[s + 1] - 1) * 2;
        ctx.lineTo(pt[p], pt[p + 1]);
        continue;
      }
      p = chPt[c] * 2;
      for (let g = chSeg[c], ge = chSeg[c + 1]; g < ge; g++) {
        if (op[g]) { ctx.bezierCurveTo(pt[p], pt[p + 1], pt[p + 2], pt[p + 3], pt[p + 4], pt[p + 5]); p += 6 }
        else { ctx.lineTo(pt[p], pt[p + 1]); p += 2 }
      }
    }
    if (M.subZ[s]) ctx.closePath();
  }

  function paint(ctx, M, v) {
    if (typeof v !== 'number') return v;
    const g = M.grads[v], G = ctx.createLinearGradient(g.p[0], g.p[1], g.p[2], g.p[3]);
    for (const [o, c] of g.s) G.addColorStop(Math.max(0, Math.min(1, o)), c);
    return G;
  }

  function draw(ctx, M, X0, Y0, k, w, h, mkLayer) {
    const X1 = X0 + w / k, Y1 = Y0 + h / k, aa = 2 / k, tiny = .4 / k;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = SEA; ctx.fillRect(0, 0, w, h);
    const base = c => c.setTransform(k, 0, 0, k, -X0 * k, -Y0 * k);
    base(ctx);
    ctx.miterLimit = 4; ctx.lineJoin = 'miter';
    let last = -1;
    for (let e = 0; e < M.nEl; e++) {
      const st = M.styles[M.elStyle[e]], pad = aa + (st.s != null ? st.w * 2 : 0), b = e * 4;
      const x0 = X0 - pad, y0 = Y0 - pad, x1 = X1 + pad, y1 = Y1 + pad;
      if (M.elBox[b + 2] < x0 || M.elBox[b] > x1 || M.elBox[b + 3] < y0 || M.elBox[b + 1] > y1) continue;
      const group = st.o != null && st.f != null && st.s != null;
      let c = ctx;
      if (group) { c = mkLayer(w, h); base(c); c.miterLimit = 4; last = -1 }
      if (M.elStyle[e] !== last) {
        last = M.elStyle[e];
        if (st.f != null) c.fillStyle = paint(c, M, st.f);
        if (st.s != null) { c.strokeStyle = paint(c, M, st.s); c.lineWidth = st.w; c.lineCap = st.c || 'butt'; c.setLineDash(st.d || []) }
        if (group) last = -1;
      }
      c.beginPath();
      for (let s = M.elSub[e], se = M.elSub[e + 1]; s < se; s++) {
        const q = s * 4, B = M.subBox;
        if (B[q + 2] < x0 || B[q] > x1 || B[q + 3] < y0 || B[q + 1] > y1) continue;
        trace(c, M, s, x0, y0, x1, y1, !!st.d, tiny);
      }
      const a = group || st.o == null ? 1 : st.o;
      if (st.f != null) { c.globalAlpha = a; c.fill(st.e ? 'evenodd' : 'nonzero') }
      if (st.s != null) { c.globalAlpha = a * (st.so == null ? 1 : st.so); c.stroke() }
      if (group) {
        ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = st.o; ctx.drawImage(c.canvas, 0, 0); ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
  }

  root.UnmarkedMap = { parse, draw };
})(self);
