(() => {
  const D = window.LEONIDA;
  const KEY = 'unmarked.v1';
  const GAME_SEC_PER_MIN = 6;

  const CATS = {
    questline: { one: 'Side story', many: 'Side stories', d: 'M7.2 2.8h9.6c.9 0 1.6.7 1.6 1.6v16.8L12 16.6l-6.4 4.6V4.4c0-.9.7-1.6 1.6-1.6z', k: 1.04 },
    strange: { one: 'Strange', many: 'Strange', d: 'M14.6 2.6A9.4 9.4 0 1 0 21.4 16.2 7.6 7.6 0 0 1 14.6 2.6z', k: .98 },
    stranger: { one: 'Encounter', many: 'Encounters', d: 'M6 3.6h12a3.4 3.4 0 0 1 3.4 3.4v6.6a3.4 3.4 0 0 1-3.4 3.4h-5.4L7.4 21v-4H6a3.4 3.4 0 0 1-3.4-3.4V7A3.4 3.4 0 0 1 6 3.6z', k: .96 },
    mystery: { one: 'Mystery', many: 'Mysteries', d: 'M7 6.25h3a3 3 0 1 1 6 0h4v4.5a3 3 0 1 0 0 6v4H7v-4.5a3 3 0 1 1 0-6z', k: 1.14 },
    oddity: { one: 'Oddity', many: 'Oddities', d: 'M12 18.6 2.9 10.9A2.4 2.4 0 0 1 4.4 6.8 2.7 2.7 0 0 1 8.1 3.5 2.8 2.8 0 0 1 12 2.3 2.8 2.8 0 0 1 15.9 3.5 2.7 2.7 0 0 1 19.6 6.8 2.4 2.4 0 0 1 21.1 10.9ZM8 18.4h8l1.2 3.4H6.8z', ribs: 'M12 16.4 6.6 6.4M12 16.4V4.6M12 16.4l5.4-10', k: 1 },
    activity: { one: 'Activity', many: 'Activities', d: 'M4 4.6h16c1 0 1.8.8 1.8 1.8v3a2.6 2.6 0 0 0 0 5.2v3c0 1-.8 1.8-1.8 1.8H4c-1 0-1.8-.8-1.8-1.8v-3a2.6 2.6 0 0 0 0-5.2v-3c0-1 .8-1.8 1.8-1.8z', k: 1.04 },
    photo: { one: 'Photo spot', many: 'Photo spots', d: 'M9.2 4.4h5.6l1.5 2.3h2.9a2.2 2.2 0 0 1 2.2 2.2v8.5a2.2 2.2 0 0 1-2.2 2.2H4.8a2.2 2.2 0 0 1-2.2-2.2V8.9a2.2 2.2 0 0 1 2.2-2.2h2.9z', lens: true, k: .98 },
  };
  const HEX = { questline: '#DC4430', stranger: '#D86F0A', mystery: '#2F6BDE', strange: '#9A3CC6', oddity: '#08868D', activity: '#1F8448', photo: '#2C3558', done: '#8E8E96' };
  const WHO = { alone: 'Alone', together: 'Together', either: 'Either' };
  const gp = (c, fg, bg) => `<path d="${CATS[c].d}" fill="${fg}"/>` + (CATS[c].ribs ? `<path d="${CATS[c].ribs}" fill="none" stroke="${bg}" stroke-width="1.5" stroke-linecap="round"/>` : '') + (CATS[c].lens ? `<circle cx="12" cy="13" r="3.5" fill="none" stroke="${bg}" stroke-width="1.9"/>` : '');
  const glyph = (c, bg) => `<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="translate(12 12) scale(${CATS[c].k}) translate(-12 -12)">${gp(c, '#fff', bg)}</g></svg>`;
  const disc = (c, fin, fill) => `<span class="disc" style="background:${fill || HEX[c]}">${glyph(c, fill || HEX[c])}${fin ? '<i class="fin"></i>' : ''}</span>`;
  const CHECK = '<svg viewBox="0 0 14 14"><path d="M3 7.4l2.6 2.6L11 4.4"/></svg>';
  const X = '<svg viewBox="0 0 16 16"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg>';
  const CHEV = '<svg viewBox="0 0 20 20"><path d="M5 8l5 5 5-5"/></svg>';
  const dec = s => { try { return s ? decodeURIComponent(escape(atob(s))) : '' } catch (e) { return '' } };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const hhmm = m => { m = ((Math.floor(m) % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0') };

  /* state */
  const DEF = { done: {}, seen: {}, step: {}, cats: {}, finaleOnly: false, who: 'any', hideDone: false, nowOnly: false, sync: null };
  let S;
  try { S = Object.assign({}, DEF, JSON.parse(localStorage.getItem(KEY)) || {}) } catch (e) { S = Object.assign({}, DEF) }
  for (const k of ['done', 'seen', 'step', 'cats']) if (!S[k] || typeof S[k] !== 'object') S[k] = {};
  try { const old = JSON.parse(localStorage.getItem('leonida.v1')); if (old && old.done) for (const k in old.done) S.done[k] = S.done[k] || old.done[k] } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)) } catch (e) {} };

  const places = D.places.slice().sort((a, b) => a.rank - b.rank);
  const byId = Object.fromEntries(places.map(p => [p.id, p]));
  const usedCats = Object.keys(CATS).filter(k => places.some(p => p.cat === k));
  const isDone = p => !!S.done[p.id];
  const stepIdx = p => p.steps ? Math.max(0, Math.min(p.steps.length - 1, S.step[p.id] != null ? S.step[p.id] : (p.stepStart || 0))) : 0;
  const curStep = p => p.steps ? p.steps[stepIdx(p)] : null;
  const pos = p => { const s = !isDone(p) && curStep(p); return s && s.x != null ? [s.y, s.x] : [p.y, p.x] };

  /* game clock */
  const gameNow = () => S.sync ? (S.sync.min + (Date.now() - S.sync.at) / 1000 / GAME_SEC_PER_MIN) % 1440 : null;
  const stale = () => S.sync && Date.now() - S.sync.at > 30 * 60 * 1000;
  const inWin = (t, w) => w[0] <= w[1] ? t >= w[0] && t < w[1] : t >= w[0] || t < w[1];
  const openNow = p => { const t = gameNow(); return t == null || !p.win || inWin(t, p.win) };
  const nowFilter = () => !!(S.nowOnly && S.sync);
  const filtersOn = () => Object.values(S.cats).some(Boolean) || S.finaleOnly || S.who !== 'any' || nowFilter() || S.hideDone;
  const passes = (p, ignoreNow) => !S.cats[p.cat] && !(S.finaleOnly && !p.finale) && !(S.who === 'alone' && p.with === 'together') && !(S.who === 'together' && p.with === 'alone') && !(!ignoreNow && nowFilter() && !openNow(p));
  const visibleSet = () => places.filter(p => passes(p) && !(S.hideDone && isDone(p)));

  /* map */
  const crs = L.extend({}, L.CRS.Simple, { transformation: new L.Transformation(1 / 32, 512, -1 / 32, 512) });
  const LAND = L.latLngBounds([[-8250, -8900], [9800, 2650]]);
  const TB = L.latLngBounds([[-8448, -10240], [10240, 3840]]);
  const map = L.map('map', { crs, minZoom: 0, maxZoom: 5.5, zoomSnap: 0.25, zoomDelta: .5, attributionControl: false, zoomControl: false, maxBounds: LAND.pad(0.35), maxBoundsViscosity: .8, bounceAtZoomLimits: false });
  window.__map = map;
  const PadTiles = L.TileLayer.extend({ _getTiledPixelBounds: function (c) { const b = L.TileLayer.prototype._getTiledPixelBounds.call(this, c); const p = this.options.pad || 0; return L.bounds(b.min.subtract([p, p]), b.max.add([p, p])) } });
  const images = () => new PadTiles('tiles/{z}/{x}/{y}.webp', { minZoom: 0, maxZoom: 6, maxNativeZoom: 4, tileSize: 128, zoomOffset: 1, keepBuffer: 6, bounds: TB, updateWhenIdle: false, updateInterval: 120, pad: 192, className: 'hi' });
  (() => {
    if (/[?&]map=images(&|$)/.test(location.search) || !L.VectorMap) { images().addTo(map); return }
    const MK = 'unmarked.map', WEEK = 7 * 864e5;
    let mem = {};
    try { mem = JSON.parse(localStorage.getItem(MK)) || {} } catch (e) {}
    const keep = o => { mem = Object.assign(mem, o); try { localStorage.setItem(MK, JSON.stringify(mem)) } catch (e) {} };
    if (mem.live) keep({ live: 0, crashes: (mem.crashes || 0) + 1 });
    if (mem.crashes >= 2) keep({ crashes: 0, images: Date.now() });
    if (mem.images && Date.now() - mem.images < WEEK) { images().addTo(map); return }
    let old = null;
    const showOld = () => { if (!old) old = images().addTo(map).bringToBack() };
    const vec = window.__vec = new L.VectorMap('map/', { bounds: TB });
    const wait = setTimeout(showOld, 900);
    const alive = () => { if (!vec.dead) keep(document.hidden ? { live: 0, crashes: 0 } : { live: 1 }) };
    alive();
    document.addEventListener('visibilitychange', alive);
    addEventListener('pagehide', () => keep({ live: 0, crashes: 0 }));
    addEventListener('pageshow', e => { if (e.persisted) alive() });
    vec.on('fail', e => { clearTimeout(wait); keep(Object.assign({ live: 0 }, e.why === 'slow' ? { images: Date.now() } : {})); showOld(); if (map.hasLayer(vec)) map.removeLayer(vec) });
    vec.on('load', () => { clearTimeout(wait); if (old && !vec.dead) { map.removeLayer(old); old = null } });
    vec.addTo(map).boot();
  })();
  map.createPane('labels'); map.getPane('labels').style.zIndex = 590; map.getPane('labels').style.pointerEvents = 'none';

  const desk = () => matchMedia('(min-width: 900px)').matches;
  const sheet = document.getElementById('sheet');
  const scroll = document.getElementById('scroll');
  const head = document.getElementById('head');

  let view = 'browse';
  let detent = 'peek';
  let selected = null;
  let backTo = 'peek';
  let touching = false;

  /* geometry */
  let APPH = 0, ST = 0, SB = 0;
  function measure() {
    const pr = document.createElement('div');
    pr.style.cssText = 'position:fixed;left:0;top:0;width:1px;visibility:hidden;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)';
    document.body.appendChild(pr);
    const cs = getComputedStyle(pr); ST = parseFloat(cs.paddingTop) || 0; SB = parseFloat(cs.paddingBottom) || 0; pr.remove();
    const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
    APPH = standalone && innerHeight >= innerWidth ? Math.max(innerHeight, screen.height) : innerHeight;
    const R = document.documentElement.style;
    R.setProperty('--appH', APPH + 'px');
    R.setProperty('--top0', (ST + 10) + 'px');
    R.setProperty('--sheetH', (APPH - ST - 10) + 'px');
    map.invalidateSize(false);
  }
  const sheetH = () => APPH - ST - 10;
  const yFor = d => {
    if (d === 'full') return 0;
    if (d === 'half') return Math.max(0, sheetH() - Math.round(APPH * .52));
    if (d === 'place') return Math.max(0, sheetH() - Math.round(APPH * .64));
    return Math.max(0, sheetH() - (22 + 76 + Math.max(SB, 8)));
  };
  const setY = y => document.documentElement.style.setProperty('--y', y + 'px');
  const visibleBottom = d => desk() ? 0 : APPH - (ST + 10 + yFor(d || detent));
  function snap(d, opts = {}) {
    const before = visibleBottom();
    detent = d;
    document.body.classList.remove('peek', 'half', 'full', 'place');
    document.body.classList.add(d);
    if (desk()) return;
    document.documentElement.style.setProperty('--vis', (sheetH() - yFor(d) - 22) + 'px');
    setY(yFor(d));
    if (d !== 'full' && view === 'browse') scroll.scrollTop = 0;
    if (selected && opts.pan !== false) { const dv = visibleBottom() - before; if (dv) map.panBy([0, dv / 2], { duration: .42 }) }
  }

  /* region labels */
  const labelMarkers = D.regions.map(r => ({ r, m: L.marker([r.y, r.x], { pane: 'labels', interactive: false, keyboard: false, icon: L.divIcon({ className: '', iconSize: [0, 0], html: `<span class="mlabel ${r.size}">${esc(r.name)}</span>` }) }).addTo(map) }));

  /* blips */
  const svgBlip = (p, kind) => {
    const c = isDone(p) ? HEX.done : HEX[p.cat];
    if (kind === 'dot') { const d = 10; return `<svg width="${d}" height="${d}" viewBox="${-d / 2} ${-d / 2} ${d} ${d}"><circle r="${d / 2 - .75}" fill="${c}" stroke="#fff" stroke-width="1.5"/></svg>` }
    const d = kind === 'sel' ? 40 : kind === 'next' ? 30 : 22, r = d / 2, sc = (d * .58) / 24 * CATS[p.cat].k;
    const ring = kind === 'disc' ? 1.5 : 2.5;
    const fin = p.finale && !isDone(p) ? `<circle cx="${r * .68}" cy="${-r * .68}" r="${kind === 'sel' ? 5 : 3.6}" fill="#ff6f9f" stroke="#fff" stroke-width="1.5"/>` : '';
    return `<svg width="${d}" height="${d}" viewBox="${-r} ${-r} ${d} ${d}"><circle r="${r - ring / 2}" fill="${c}" stroke="#fff" stroke-width="${ring}"/><g transform="scale(${sc}) translate(-12 -12)">${gp(p.cat, '#fff', c)}</g>${fin}</svg>`;
  };
  const markers = {};
  let ring = null;
  function drawBlips() {
    const nxt = nextUp();
    const vis = visibleSet();
    if (selected && !vis.some(p => p.id === selected)) vis.push(byId[selected]);
    const order = vis.slice().sort((a, b) => (b.id === selected) - (a.id === selected) || (nxt && (b.id === nxt.id) - (a.id === nxt.id)) || !!b.spot - !!a.spot || isDone(a) - isDone(b) || a.rank - b.rank);
    const placed = [];
    const z = map.getZoom();
    for (const id in markers) if (!vis.some(p => p.id === id)) { markers[id].remove(); delete markers[id] }
    for (const p of order) {
      const pt = map.latLngToContainerPoint(pos(p));
      let kind = p.id === selected ? 'sel' : (!selected && view === 'browse' && nxt && p.id === nxt.id) ? 'next' : isDone(p) || p.status === 'maybe_done' ? 'dot' : 'disc';
      if (kind === 'disc' && !p.spot && z < 4 && placed.some(o => o.kind !== 'dot' && Math.hypot(o.pt.x - pt.x, o.pt.y - pt.y) < 22)) kind = 'dot';
      placed.push({ pt, kind });
      const label = kind === 'sel' || p.spot ? `<span class="mlabel ${kind === 'sel' ? 'l' : 'm'} pinlabel" style="transform:translate(${kind === 'sel' ? 26 : 15}px,-50%)">${esc(p.label)}</span>` : '';
      const key = kind + (isDone(p) ? 'd' : '') + (p.finale ? 'f' : '');
      const html = `<div class="pinwrap">${svgBlip(p, kind)}${label}</div>`;
      let m = markers[p.id];
      if (!m) {
        m = L.marker(pos(p), { keyboard: true, title: p.label, icon: L.divIcon({ className: '', iconSize: [0, 0], html }) });
        m.on('click', () => openPlace(p.id));
        m.addTo(map); markers[p.id] = m; m._k = key;
      } else if (m._k !== key) { m.setIcon(L.divIcon({ className: '', iconSize: [0, 0], html })); m._k = key }
      const ll = pos(p), cur = m.getLatLng(); if (cur.lat !== ll[0] || cur.lng !== ll[1]) m.setLatLng(ll);
      m.setZIndexOffset(kind === 'sel' ? 3000 : kind === 'next' ? 2500 : kind === 'disc' ? (p.spot ? 2000 : 1000) - p.rank : -500);
    }
    if (ring) { ring.remove(); ring = null }
    const sp = selected && byId[selected];
    const cs = sp && !isDone(sp) && curStep(sp);
    if (cs && cs.x != null) { if (cs.r) ring = L.circle([cs.y, cs.x], { radius: cs.r, color: '#fff', weight: 2, opacity: .9, fillColor: HEX[sp.cat], fillOpacity: .12, interactive: false }).addTo(map) }
    else if (sp && sp.prec !== 'exact') ring = L.circle([sp.y, sp.x], { radius: sp.r || (sp.prec === 'area' ? 800 : 300), color: '#fff', weight: 2, opacity: .9, fillColor: HEX[sp.cat], fillOpacity: .12, interactive: false }).addTo(map);
    requestAnimationFrame(() => declutter(placed));
  }
  function declutter(placed) {
    const z = map.getZoom();
    const hits = b => placed.some(({ pt, kind }) => { if (kind === 'dot') return false; const rr = kind === 'sel' ? 22 : kind === 'next' ? 16 : 12; return pt.x + rr > b.left - 2 && pt.x - rr < b.right + 2 && pt.y + rr > b.top - 2 && pt.y - rr < b.bottom + 2 });
    for (const { r, m } of labelMarkers) {
      const el = m.getElement() && m.getElement().querySelector('.mlabel');
      if (!el) continue;
      el.style.transform = '';
      el.classList.remove('hidden');
      const showZ = r.size === 'l' ? true : r.size === 'm' ? z >= 1.5 : z >= 2.5;
      if (!showZ) { el.classList.add('hidden'); continue }
      if (r.size === 'l') continue;
      let ok = false;
      for (const dy of [0, -16, 16]) { el.style.transform = `translate(-50%, calc(-50% + ${dy}px))`; if (!hits(el.getBoundingClientRect())) { ok = true; break } }
      if (!ok) el.classList.add('hidden');
    }
  }
  map.on('zoomend moveend', drawBlips);

  const home = animate => map.fitBounds(LAND, { paddingTopLeft: [(desk() ? 440 : 0) + 14, 70], paddingBottomRight: [14, visibleBottom() + 12], animate });

  /* header (same at every detent) */
  const quests = places.filter(p => !p.spot);
  const counts = () => ({ done: quests.filter(isDone).length, total: quests.length });
  function nextUp() {
    const ok = quests.filter(p => !isDone(p) && p.status !== 'maybe_done' && passes(p));
    return ok.find(openNow) || ok[0] || null;
  }
  function renderHead() {
    const c = counts(), p = nextUp();
    let kicker = 'Up next', main, meta, dsc = '';
    if (p) {
      if (p.finale) kicker += ', <b>before the finale</b>';
      else if (S.sync && p.win) kicker += openNow(p) ? `, open until ${hhmm(p.win[1])}` : `, <i>opens at ${hhmm(p.win[0])}</i>`;
      main = esc(p.label); meta = `${CATS[p.cat].one}, ${esc(p.area)}`; dsc = disc(p.cat, p.finale);
    } else {
      const spots = filtersOn() ? visibleSet().filter(x => x.spot).length : 0;
      kicker = filtersOn() ? 'Nothing matches your filters' : 'All done'; main = filtersOn() ? 'Clear filters to see more' : 'You found everything'; meta = `${c.done} of ${c.total} found`;
      if (spots) { kicker = 'On the map'; main = 'Photo spots'; meta = `${spots} to visit` }
      dsc = spots ? disc('photo') : `<span class="disc" style="background:var(--fill-2)">${CHECK.replace('stroke="#17142a"', '')}</span>`;
    }
    head.innerHTML = `${dsc}<div class="txt"><div class="kicker">${kicker}</div><div class="name">${main}</div><div class="meta">${meta}</div></div>
      <div class="slot"><div class="count"><div class="k">Found</div><div class="v">${c.done} of ${c.total}</div></div><button class="x" id="xBtn" aria-label="Back to the map"><span>${CHEV}</span></button></div>
      <div class="hairline"><i style="width:${c.total ? c.done / c.total * 100 : 0}%"></i></div>`;
    head.onclick = e => {
      if (e.target.closest('#xBtn')) { snap('peek'); return }
      if (e.target.closest('.count')) { snap(detent === 'peek' ? 'half' : 'peek'); return }
      if (p) openPlace(p.id); else if (filtersOn()) { resetFilters() }
    };
  }

  /* list */
  const metaLine = p => {
    if (isDone(p)) return `${CATS[p.cat].one}, ${esc(p.area)}`;
    if (S.sync && p.win && !openNow(p)) return `<span class="soon">From ${hhmm(p.win[0])}</span>, ${esc(p.area)}`;
    if (p.status === 'started') return `<span class="st">Started</span>, ${esc(p.area)}`;
    return `${CATS[p.cat].one}, ${esc(p.area)}`;
  };
  const row = p => `<div class="item ${isDone(p) ? 'is-done' : ''} ${p.status === 'maybe_done' ? 'maybe' : ''} ${p.status === 'started' && !isDone(p) ? 'started' : ''}" data-id="${p.id}">
      ${disc(p.cat, p.finale && !isDone(p))}
      <div class="txt"><div class="name">${esc(p.label)}</div><div class="meta">${metaLine(p)}</div></div>
      ${p.spot ? '' : `<button class="check" data-check="${p.id}" aria-label="${isDone(p) ? 'Mark as not done' : 'Mark as done'}"><i>${isDone(p) ? CHECK : ''}</i></button>`}
    </div>`;
  function renderBrowse() {
    view = 'browse';
    sheet.className = sheet.className.replace(/\b\w+-view\b/g, '').trim() + ' browse-view';
    renderHead();
    const list = places.filter(p => passes(p) && !(S.hideDone && isDone(p)));
    const groups = [
      ['Do these first', list.filter(x => !isDone(x) && x.tier === 'must' && x.status !== 'maybe_done'), 'The best ones. A pink dot means before the finale.'],
      ['Worth the drive', list.filter(x => !isDone(x) && x.tier === 'great' && x.status !== 'maybe_done'), ''],
      ['If you are nearby', list.filter(x => !isDone(x) && x.tier === 'nice' && x.status !== 'maybe_done'), ''],
      ['You might have done these', list.filter(x => !isDone(x) && x.status === 'maybe_done'), 'They show on the in-game map. Check them off if they are behind you.'],
      ['Photo spots', list.filter(x => x.spot), 'Good places to photograph a car at night.'],
      ['Done', list.filter(isDone), ''],
    ];
    let empty = '';
    if (!list.length) {
      if (nowFilter()) {
        const cand = places.filter(p => passes(p, true) && !isDone(p) && p.win);
        const t = gameNow();
        const soon = cand.map(p => ({ p, wait: ((p.win[0] - t) % 1440 + 1440) % 1440 })).sort((a, b) => a.wait - b.wait)[0];
        empty = `<div class="empty"><b>Nothing open right now</b><span>${soon ? `${esc(soon.p.label)} opens at ${hhmm(soon.p.win[0])}.` : 'Nothing else matches at this hour.'}</span><button data-act="nownoff">Show all</button></div>`;
      } else empty = `<div class="empty"><b>Nothing here</b><span>No places match these filters.</span><button data-act="clear">Clear filters</button></div>`;
    }
    const shown = list.length;
    scroll.innerHTML = `<div class="list">
      <div class="filterbar"><span>${filtersOn() ? `Showing ${shown} of ${places.length}` : `All ${places.length} places`}</span><span>${filtersOn() ? '<button data-act="clear">Clear</button>' : ''}<button data-act="filters">Filter</button></span></div>
      ${empty}
      ${groups.filter(g => g[1].length).map(([t, items, note]) => `
        <div class="section"><h3>${t}</h3><span class="n">${items.length}</span></div>
        ${note ? `<div class="section-note">${note}</div>` : ''}
        <div class="box">${items.map(row).join('')}</div>`).join('')}
      <div class="list-foot">
        <button class="reset" data-act="reset">Reset progress</button>
        <div class="credit">Map based on the <a href="https://gtadb.org" target="_blank" rel="noopener">GTA VI Community Map by Yanis and contributors (gtadb.org)</a>, CC BY 4.0, recolored. A fan project, not affiliated with Rockstar Games.</div>
      </div>
    </div>`;
  }
  scroll.addEventListener('click', e => {
    const act = e.target.closest('[data-act]');
    if (act) {
      const a = act.dataset.act;
      if (a === 'clear') resetFilters();
      else if (a === 'filters') openFilters();
      else if (a === 'nownoff') { S.nowOnly = false; save(); refresh() }
      else if (a === 'reset') { if (confirm('Clear everything you marked as done and every hint you opened?')) { S.done = {}; S.seen = {}; save(); refresh() } }
      return;
    }
    if (view !== 'browse') return;
    const ck = e.target.closest('.check');
    if (ck) { checkRow(ck.dataset.check, ck.closest('.item')); return }
    const it = e.target.closest('.item');
    if (it) openPlace(it.dataset.id);
  });
  function checkRow(id, el) {
    const p = byId[id];
    if (isDone(p)) { delete S.done[id]; save(); refresh(); return }
    el.classList.add('checking'); el.querySelector('.check i').innerHTML = CHECK;
    S.done[id] = Date.now(); save();
    toast('Marked as done', 'Undo', () => { delete S.done[id]; save(); refresh() });
    setTimeout(() => { el.classList.add('leaving'); setTimeout(refresh, 260) }, 700);
  }

  /* place */
  const STEPS = [['hint', 'Hint'], ['nudge', 'More help'], ['name', 'Its name']];
  function whenStat(p) {
    if (!p.win) return '<div class="v">Any time</div>';
    if (!S.sync) return `<div class="v">${hhmm(p.win[0])} to ${hhmm(p.win[1])}</div>`;
    return openNow(p) ? `<div class="v open">Open until ${hhmm(p.win[1])}</div>` : `<div class="v closed">Opens at ${hhmm(p.win[0])}</div>`;
  }
  const flyTo = (ll, minZ) => {
    const z = Math.max(map.getZoom(), minZ);
    const target = map.project(ll, z);
    const off = desk() ? L.point(-215, 0) : L.point(0, (visibleBottom('place') - 70) / 2);
    map.flyTo(map.unproject(target.add(off), z), z, { animate: true, duration: .6 });
  };
  function renderPlace(p) {
    view = 'place';
    sheet.className = sheet.className.replace(/\b\w+-view\b/g, '').trim() + ' place-view';
    if (p.spot) {
      scroll.innerHTML = `<div class="place"><div class="place-body" id="placeBody">
        <div class="place-head">
          <div class="h"><h1 class="t-title">${esc(p.label)}</h1><div class="t-sub">${CATS[p.cat].one}, ${esc(p.area)}</div></div>
          <button class="close" id="closeBtn" aria-label="Close"><span>${X}</span></button>
        </div>
        <div class="tips">${p.tips.map(t => `<p>${esc(t)}</p>`).join('')}</div>
      </div></div>`;
      document.getElementById('closeBtn').onclick = () => closePlace();
      return;
    }
    const seen = S.seen[p.id] || {};
    const row = (k, t, val, extra = '') => `<div class="step ${seen[k] ? 'open' : ''}" data-step="${k}"><button class="step-row"><span class="k">${t}</span><span class="pill">Show</span><svg class="chev" viewBox="0 0 20 20"><path d="M5 8l5 5 5-5"/></svg></button>
        <div class="step-body"><div><p>${esc(val)}${k === 'name' && p.namePt ? `<span class="pt">Em português: ${esc(dec(p.namePt))}</span>` : ''}</p>${extra}</div></div></div>`;
    const stepped = !!p.steps && !isDone(p);
    const idx = stepIdx(p), last = p.steps ? idx >= p.steps.length - 1 : true;
    let steps = '';
    if (stepped) {
      const cs = p.steps[idx];
      steps += row('now' + idx, idx === 0 ? 'First step' : 'Next step', dec(cs.t), cs.x != null ? '<button class="spot" id="spotBtn">Show this spot on the map</button>' : '');
      if (dec(p.name)) steps += row('name', 'Its name', dec(p.name));
    } else {
      steps = STEPS.map(([k, t]) => { const val = dec(p[k]); return val ? row(k, t, val) : '' }).join('');
    }
    const progress = isDone(p) ? 'Done' : stepped ? (idx > 0 ? 'In progress' : 'Not started') : p.status === 'started' ? 'Started' : p.status === 'maybe_done' ? 'Maybe done' : 'Not started';
    const notes = [];
    if (p.gate) notes.push('<div class="note fin">Do this last. Talking to Abe starts the finale.</div>');
    else if (p.finale) notes.push('<div class="note fin">Do it before the finale.</div>');
    if (p.whoNote && stepped) notes.push(`<div class="note">${esc(p.whoNote)}.</div>`);
    if (stepped) { const cs = p.steps[idx]; if (cs.r) notes.push('<div class="note">This step is somewhere inside the circle.</div>') }
    else if (p.prec !== 'exact') notes.push('<div class="note">The start is somewhere inside the circle.</div>');
    const foot = isDone(p) ? `<button class="primary secondary" id="doneBtn">Mark as not done</button>`
      : stepped && !last ? `${idx > 0 ? '<button class="ghost" id="backBtn">Back</button>' : ''}<button class="primary" id="stepBtn"><svg viewBox="0 0 20 20"><path d="M4.5 10.4l3.6 3.6 7.4-7.6"/></svg>Done with this step</button>`
      : `${stepped && idx > 0 ? '<button class="ghost" id="backBtn">Back</button>' : ''}<button class="primary" id="doneBtn"><svg viewBox="0 0 20 20"><path d="M4.5 10.4l3.6 3.6 7.4-7.6"/></svg>Mark as done</button>`;
    scroll.innerHTML = `<div class="place">
      <div class="place-body" id="placeBody">
        <div class="place-head">
          <div class="h"><h1 class="t-title">${esc(p.label)}</h1><div class="t-sub">${CATS[p.cat].one}, ${esc(p.area)}</div></div>
          <button class="close" id="closeBtn" aria-label="Close"><span>${X}</span></button>
        </div>
        <div class="stats">
          <div class="stat"><div class="k">Who</div><div class="v">${WHO[p.with] || 'Either'}</div></div>
          <div class="stat"><div class="k">When</div>${whenStat(p)}</div>
          <div class="stat"><div class="k">Progress</div><div class="v">${progress}</div></div>
        </div>
        ${notes.join('')}
        <div class="steps">${steps}</div>
      </div>
      <div class="place-foot">${foot}</div>
    </div>`;
    document.getElementById('closeBtn').onclick = () => closePlace();
    const doneBtn = document.getElementById('doneBtn');
    if (doneBtn) doneBtn.onclick = () => {
      if (isDone(p)) { delete S.done[p.id]; save(); renderPlace(p); drawBlips(); renderHead(); return }
      S.done[p.id] = Date.now(); save();
      doneBtn.innerHTML = '<svg viewBox="0 0 20 20"><path d="M4.5 10.4l3.6 3.6 7.4-7.6"/></svg>Done';
      toast('Marked as done', 'Undo', () => { delete S.done[p.id]; save(); refresh() });
      setTimeout(() => closePlace('peek'), 600);
    };
    const stepBtn = document.getElementById('stepBtn');
    if (stepBtn) stepBtn.onclick = () => {
      const n = idx + 1;
      S.step[p.id] = n;
      S.seen[p.id] = Object.assign({}, S.seen[p.id], { ['now' + n]: true });
      save(); renderPlace(p); drawBlips(); renderHead();
      const ns = p.steps[n]; if (ns && ns.x != null) flyTo([ns.y, ns.x], ns.r ? 2.75 : 3.25);
      const pb = document.getElementById('placeBody'); if (pb) pb.scrollTop = 0;
    };
    const backBtn = document.getElementById('backBtn');
    if (backBtn) backBtn.onclick = () => {
      S.step[p.id] = Math.max(0, idx - 1); save(); renderPlace(p); drawBlips();
      const ps = p.steps[Math.max(0, idx - 1)]; if (ps && ps.x != null) flyTo([ps.y, ps.x], ps.r ? 2.75 : 3.25);
    };
    const spotBtn = document.getElementById('spotBtn');
    if (spotBtn) spotBtn.onclick = () => { const cs = p.steps[idx]; flyTo([cs.y, cs.x], cs.r ? 2.75 : 3.5) };
    scroll.querySelectorAll('.step-row').forEach(b => b.onclick = () => {
      const st = b.closest('.step'), k = st.dataset.step;
      const open = !st.classList.contains('open');
      st.classList.toggle('open', open);
      S.seen[p.id] = Object.assign({}, S.seen[p.id], { [k]: open }); save();
      if (open) setTimeout(() => st.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 300);
    });
  }

  function openPlace(id) {
    const p = byId[id]; if (!p) return;
    closePopovers();
    if (view === 'browse') backTo = detent === 'peek' ? 'peek' : detent;
    selected = id;
    renderPlace(p);
    snap('place', { pan: false });
    drawBlips();
    const z = Math.max(map.getZoom(), p.prec === 'area' ? 2.25 : 3.25);
    const target = map.project(pos(p), z);
    const off = desk() ? L.point(-215, 0) : L.point(0, (visibleBottom('place') - 70) / 2);
    map.flyTo(map.unproject(target.add(off), z), z, { animate: true, duration: .6 });
    history.replaceState(null, '', location.pathname + location.search + '#' + id);
  }
  function closePlace(to) {
    selected = null;
    renderBrowse();
    snap(to || backTo || 'peek', { pan: false });
    drawBlips();
    history.replaceState(null, '', location.pathname + location.search);
  }

  /* filters (one editor, inside the sheet) */
  function renderFilters() {
    view = 'filter';
    sheet.className = sheet.className.replace(/\b\w+-view\b/g, '').trim() + ' filter-view';
    const n = visibleSet().length;
    scroll.innerHTML = `<div class="fview">
      <div class="fbody" id="fBody">
        <div class="fhead"><h2>Filters</h2><button class="close" data-f="close" aria-label="Close"><span>${X}</span></button></div>
        <div class="flabel">Show</div>
        <div class="cgrid">${usedCats.map(k => `<button class="ctog ${S.cats[k] ? 'off' : ''}" data-cat="${k}">${disc(k)}${CATS[k].many}</button>`).join('')}</div>
        <div class="flabel">Who</div>
        <div class="seg">${['any', 'alone', 'together'].map(w => `<button class="${S.who === w ? 'on' : ''}" data-who="${w}">${w === 'any' ? 'Anyone' : WHO[w]}</button>`).join('')}</div>
        <div class="flabel">Narrow down</div>
        <div class="rows">
          <button class="srow" data-t="finaleOnly"><span class="lbl">Before the finale</span><span class="sw ${S.finaleOnly ? 'on' : ''}"></span></button>
          <button class="srow ${S.sync ? '' : 'disabled'}" data-t="nowOnly"><span class="lbl">Open now${S.sync ? '' : '<small>Set the game time first</small>'}</span><span class="sw ${nowFilter() ? 'on' : ''}"></span></button>
          <button class="srow" data-t="hideDone"><span class="lbl">Hide done</span><span class="sw ${S.hideDone ? 'on' : ''}"></span></button>
        </div>
      </div>
      <div class="ffoot"><button class="ghost" data-f="reset">Reset</button><button class="primary" data-f="show">Show ${n} ${n === 1 ? 'place' : 'places'}</button></div>
    </div>`;
    scroll.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => {
      const k = b.dataset.cat; S.cats[k] = !S.cats[k];
      if (usedCats.every(x => S.cats[x])) S.cats[k] = false;
      save(); afterFilter();
    });
    scroll.querySelectorAll('[data-who]').forEach(b => b.onclick = () => { S.who = b.dataset.who; save(); afterFilter() });
    scroll.querySelectorAll('[data-t]').forEach(b => b.onclick = () => {
      const k = b.dataset.t;
      if (k === 'nowOnly' && !S.sync) { openSync(); return }
      S[k] = !S[k]; save(); afterFilter();
    });
    scroll.querySelector('[data-f="close"]').onclick = closeFilters;
    scroll.querySelector('[data-f="show"]').onclick = closeFilters;
    scroll.querySelector('[data-f="reset"]').onclick = () => { resetFilters(true); afterFilter() };
  }
  function afterFilter() { const st = document.getElementById('fBody').scrollTop; renderFilters(); document.getElementById('fBody').scrollTop = st; drawBlips(); markFiltered() }
  function openFilters() { closePopovers(); if (view === 'browse') backTo = detent; selected = null; renderFilters(); snap('full', { pan: false }); drawBlips() }
  function closeFilters() { renderBrowse(); snap(backTo === 'full' ? 'full' : 'peek', { pan: false }); drawBlips() }
  function resetFilters(silent) { S.cats = {}; S.finaleOnly = false; S.who = 'any'; S.nowOnly = false; S.hideDone = false; save(); markFiltered(); if (!silent) refresh() }
  const markFiltered = () => document.body.classList.toggle('filtered', filtersOn());

  function refresh() {
    markFiltered();
    drawBlips();
    if (view === 'place' && selected) { const pb = document.getElementById('placeBody'); const st = pb ? pb.scrollTop : 0; renderPlace(byId[selected]); const nb = document.getElementById('placeBody'); if (nb) nb.scrollTop = st }
    else if (view === 'filter') renderFilters();
    else { const st = scroll.scrollTop; renderBrowse(); scroll.scrollTop = st }
    renderClock();
  }

  /* toast */
  let tt, toastFn = null;
  const toastEl = document.getElementById('toast');
  function toast(text, action, fn) {
    document.getElementById('toastTxt').textContent = text;
    const b = document.getElementById('toastBtn'); b.textContent = action || ''; b.hidden = !action; toastFn = fn || null;
    document.body.classList.add('toast-on'); clearTimeout(tt); tt = setTimeout(() => document.body.classList.remove('toast-on'), 5000);
  }
  document.getElementById('toastBtn').onclick = () => { if (toastFn) toastFn(); document.body.classList.remove('toast-on') };

  /* drag: follows the finger, one detent per gesture */
  const ORDER = { browse: ['peek', 'half', 'full'], place: ['close', 'place', 'full'], filter: ['close', 'full'] };
  let g = null;
  const innerScroller = t => view === 'browse' ? (detent === 'full' ? scroll : null) : view === 'place' ? t.closest('.place-body') : view === 'filter' ? t.closest('.fbody') : null;
  sheet.addEventListener('touchstart', e => {
    touching = true;
    if (desk() || e.touches.length > 1) return;
    const t = e.touches[0];
    const sc = innerScroller(e.target);
    g = { y0: t.clientY, x0: t.clientX, base: yFor(detent), active: false, samples: [[t.clientY, e.timeStamp]], sc, top: sc ? sc.scrollTop <= 0 : true, canScrollUp: sc ? sc.scrollHeight > sc.clientHeight + 2 : false };
  }, { passive: true });
  sheet.addEventListener('touchmove', e => {
    if (!g) return;
    const t = e.touches[0], dy = t.clientY - g.y0, dx = t.clientX - g.x0;
    if (!g.active) {
      if (Math.abs(dy) < 7 || Math.abs(dx) > Math.abs(dy)) return;
      if (g.sc) {
        if (dy < 0 && g.canScrollUp && !(view === 'place' && detent === 'place' && !g.canScrollUp)) { g = null; return }
        if (dy > 0 && !(g.top && g.sc.scrollTop <= 0)) { g = null; return }
      }
      g.active = true; sheet.classList.add('dragging'); document.body.classList.add('dragging');
    }
    e.preventDefault();
    const order = ORDER[view].filter(d => d !== 'close');
    const maxY = yFor(order[0]) + (ORDER[view][0] === 'close' ? 220 : 0);
    setY(Math.min(Math.max(g.base + dy, 0), maxY));
    g.samples.push([t.clientY, e.timeStamp]); if (g.samples.length > 5) g.samples.shift();
  }, { passive: false });
  const endTouch = () => {
    setTimeout(() => { touching = false }, 800);
    if (!g) return;
    if (!g.active) { g = null; return }
    sheet.classList.remove('dragging'); document.body.classList.remove('dragging');
    const s = g.samples, a = s[0], b = s[s.length - 1];
    const v = b[1] > a[1] ? (b[0] - a[0]) / (b[1] - a[1]) : 0;
    const cur = parseFloat(document.documentElement.style.getPropertyValue('--y')) || 0;
    const proj = cur + v * 180;
    const order = ORDER[view];
    const i0 = order.indexOf(detent);
    const pos = d => d === 'close' ? yFor(order[1]) + 160 : yFor(d);
    let best = i0, bd = Infinity;
    order.forEach((d, i) => { const dd = Math.abs(pos(d) - proj); if (dd < bd) { bd = dd; best = i } });
    best = Math.max(i0 - 1, Math.min(i0 + 1, best));
    const target = order[best];
    g = null;
    if (target === 'close') { if (view === 'place') closePlace(); else closeFilters() }
    else snap(target, { pan: view === 'place' });
  };
  sheet.addEventListener('touchend', endTouch);
  sheet.addEventListener('touchcancel', endTouch);
  document.getElementById('grabber').onclick = () => {
    if (view === 'browse') snap(detent === 'peek' ? 'half' : detent === 'half' ? 'full' : 'peek');
    else if (view === 'place') snap(detent === 'full' ? 'place' : 'full');
  };
  document.getElementById('toMap').onclick = () => snap('peek');
  map.on('click', () => {
    if (document.body.classList.contains('sync-open')) { closePopovers(); return }
    if (selected) closePlace();
    else if (view === 'filter') closeFilters();
    else if (detent !== 'peek') snap('peek');
  });
  map.on('dragstart', () => { if (!desk() && view === 'browse' && detent !== 'peek') snap('peek') });

  /* top controls */
  document.getElementById('filterBtn').onclick = e => { e.stopPropagation(); if (view === 'filter') closeFilters(); else openFilters() };
  document.getElementById('homeBtn').onclick = () => home(true);

  /* clock and sync */
  const clockBtn = document.getElementById('clockBtn'), clockTxt = document.getElementById('clockTxt');
  const hourIn = document.getElementById('hourIn'), minIn = document.getElementById('minIn');
  function renderClock() {
    const t = gameNow();
    clockTxt.textContent = t == null ? 'Set time' : stale() ? 'Check time' : hhmm(t);
    clockBtn.classList.toggle('now', nowFilter() && !stale());
    clockBtn.classList.toggle('stale', !!stale());
  }
  function closePopovers() { document.body.classList.remove('sync-open') }
  function openSync() {
    const t = gameNow(); const m = t == null ? 720 : Math.round(t / 5) * 5 % 1440;
    hourIn.value = String(Math.floor(m / 60)); minIn.value = String(m % 60);
    document.body.classList.add('sync-open');
  }
  clockBtn.onclick = e => { e.stopPropagation(); if (document.body.classList.contains('sync-open')) closePopovers(); else openSync() };
  document.getElementById('scrim').onclick = closePopovers;
  document.getElementById('syncBtn').onclick = () => {
    S.sync = { min: (+hourIn.value) * 60 + (+minIn.value), at: Date.now() };
    save(); closePopovers(); refresh();
    const n = quests.filter(p => passes(p, true) && !isDone(p) && openNow(p)).length;
    if (!S.nowOnly) toast(`Synced. ${n} open now`, 'Show only those', () => { S.nowOnly = true; save(); refresh() });
    else toast('Synced', '', null);
  };
  let sig = '';
  setInterval(() => {
    renderClock();
    if (!S.sync || touching) return;
    const s = places.filter(openNow).map(p => p.id).join(',') + '|' + ((nextUp() || {}).id || '');
    if (s !== sig) { sig = s; if (view === 'browse') { renderHead(); if (nowFilter() || detent !== 'peek') refresh(); else drawBlips() } else if (view === 'place' && nowFilter()) drawBlips() }
  }, 1000);

  addEventListener('keydown', e => { if (e.key === 'Escape') { if (document.body.classList.contains('sync-open')) closePopovers(); else if (selected) closePlace(); else if (view === 'filter') closeFilters(); else if (detent !== 'peek') snap('peek') } });
  addEventListener('resize', () => { measure(); snap(detent, { pan: false }); drawBlips() });

  /* boot */
  measure();
  renderBrowse();
  markFiltered();
  snap(desk() ? 'full' : 'peek', { pan: false });
  renderClock();
  home(false);
  drawBlips();
  const h = location.hash.slice(1);
  if (h && byId[h]) openPlace(h);
})();
