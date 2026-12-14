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
  };
  const HEX = { questline: '#EC5B45', stranger: '#F0901F', mystery: '#5A5FD8', strange: '#A84FD0', oddity: '#109FA6', activity: '#2E9E57', done: '#8E8E96' };
  const WHO = { alone: 'Alone', together: 'Together', either: 'Either' };
  const gp = (c, fg, bg) => `<path d="${CATS[c].d}" fill="${fg}"/>` + (CATS[c].ribs ? `<path d="${CATS[c].ribs}" fill="none" stroke="${bg}" stroke-width="1.5" stroke-linecap="round"/>` : '');
  const glyph = (c, bg) => `<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="translate(12 12) scale(${CATS[c].k}) translate(-12 -12)">${gp(c, '#fff', bg)}</g></svg>`;
  const disc = (c, fill) => `<span class="disc" style="background:${fill || HEX[c]}">${glyph(c, fill || HEX[c])}</span>`;
  const CHECK = '<svg viewBox="0 0 14 14"><path d="M3 7.4l2.6 2.6L11 4.4"/></svg>';
  const dec = s => { try { return s ? decodeURIComponent(escape(atob(s))) : '' } catch (e) { return '' } };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const hhmm = m => { m = ((Math.floor(m) % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0') };

  /* state */
  const DEF = { done: {}, seen: {}, cats: {}, finaleOnly: false, who: 'any', hideDone: false, nowOnly: false, sync: null };
  let S;
  try { S = Object.assign({}, DEF, JSON.parse(localStorage.getItem(KEY)) || {}) } catch (e) { S = Object.assign({}, DEF) }
  for (const k of ['done', 'seen', 'cats']) if (!S[k] || typeof S[k] !== 'object') S[k] = {};
  try { const old = JSON.parse(localStorage.getItem('leonida.v1')); if (old && old.done) for (const k in old.done) S.done[k] = S.done[k] || old.done[k] } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)) } catch (e) {} };

  const places = D.places.slice().sort((a, b) => a.rank - b.rank);
  const byId = Object.fromEntries(places.map(p => [p.id, p]));
  const usedCats = Object.keys(CATS).filter(k => places.some(p => p.cat === k));
  const isDone = p => !!S.done[p.id];

  /* game clock */
  const gameNow = () => S.sync ? (S.sync.min + (Date.now() - S.sync.at) / 1000 / GAME_SEC_PER_MIN) % 1440 : null;
  const inWin = (t, w) => w[0] <= w[1] ? t >= w[0] && t < w[1] : t >= w[0] || t < w[1];
  const openNow = p => { const t = gameNow(); return t == null || !p.win || inWin(t, p.win) };
  const nowFilter = () => S.nowOnly && S.sync;
  const passes = p => !S.cats[p.cat] && !(S.finaleOnly && !p.finale) && !(S.who === 'alone' && p.with === 'together') && !(S.who === 'together' && p.with === 'alone') && !(nowFilter() && !openNow(p));
  const onMap = p => passes(p) && !(S.hideDone && isDone(p));

  /* map */
  const crs = L.extend({}, L.CRS.Simple, { transformation: new L.Transformation(1 / 32, 512, -1 / 32, 512) });
  const LAND = L.latLngBounds([[-8250, -8900], [9800, 2650]]);
  const TB = L.latLngBounds([[-8448, -10240], [10240, 3840]]);
  const map = L.map('map', { crs, minZoom: 0, maxZoom: 6, zoomSnap: 0.25, zoomDelta: .5, attributionControl: false, zoomControl: false, maxBounds: LAND.pad(0.35), maxBoundsViscosity: .8, bounceAtZoomLimits: false });
  map.createPane('under'); map.getPane('under').style.zIndex = 150; map.getPane('under').style.pointerEvents = 'none';
  L.imageOverlay('underlay.webp', L.latLngBounds([[-10240, -10240], [10240, 4096]]), { interactive: false, pane: 'under' }).addTo(map);
  const PadTiles = L.TileLayer.extend({ _getTiledPixelBounds: function (c) { const b = L.TileLayer.prototype._getTiledPixelBounds.call(this, c); const p = this.options.pad || 0; return L.bounds(b.min.subtract([p, p]), b.max.add([p, p])) } });
  new PadTiles('tiles/{z}/{x}/{y}.webp', { minZoom: 0, maxZoom: 6, maxNativeZoom: 3, tileSize: 256, keepBuffer: 10, bounds: TB, pad: 512 }).addTo(map);
  new PadTiles('tiles/{z}/{x}/{y}.webp', { minZoom: 0, maxZoom: 6, maxNativeZoom: 5, tileSize: 256, detectRetina: true, keepBuffer: 6, bounds: TB, updateWhenIdle: false, updateInterval: 120, pad: 256 }).addTo(map);

  const desk = () => matchMedia('(min-width: 900px)').matches;
  const sheet = document.getElementById('sheet');
  const scroll = document.getElementById('scroll');

  let view = 'browse';
  let detent = 'peek';
  let selected = null;
  let placeH = 0;
  let browseScroll = 0;

  /* sheet engine */
  let APPH = 0, ST = 0, SB = 0;
  function measure() {
    const pr = document.createElement('div');
    pr.style.cssText = 'position:fixed;left:0;top:0;width:1px;visibility:hidden;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)';
    document.body.appendChild(pr);
    const cs = getComputedStyle(pr); ST = parseFloat(cs.paddingTop) || 0; SB = parseFloat(cs.paddingBottom) || 0; pr.remove();
    const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
    const portrait = innerHeight >= innerWidth;
    APPH = standalone && portrait ? Math.max(innerHeight, screen.height) : innerHeight;
    const R = document.documentElement.style;
    R.setProperty('--appH', APPH + 'px');
    R.setProperty('--top0', (ST + 10) + 'px');
    R.setProperty('--sheetH', (APPH - ST - 10) + 'px');
    if (map) map.invalidateSize(false);
  }
  const sheetH = () => APPH - ST - 10;
  const peekVis = () => { const pk = document.getElementById('peek'); return 22 + (pk ? pk.offsetHeight : 76) + Math.max(SB, 8) };
  const yFor = d => d === 'full' ? 0 : d === 'place' ? Math.max(0, sheetH() - placeH) : Math.max(0, sheetH() - peekVis());
  function setY(y) { sheet.style.setProperty('--y', y + 'px') }
  function snap(d) {
    detent = d;
    if (desk()) { sheet.classList.add('full'); document.body.classList.remove('large'); return }
    sheet.classList.toggle('full', d === 'full');
    document.body.classList.toggle('large', d === 'full');
    setY(yFor(d));
    if (d !== 'full') scroll.scrollTop = 0;
  }
  const visibleBottom = () => desk() ? 0 : (detent === 'full' ? 0 : APPH - (ST + 10 + yFor(detent)));

  /* region labels */
  const labelMarkers = D.regions.map(r => ({ r, m: L.marker([r.y, r.x], { interactive: false, keyboard: false, icon: L.divIcon({ className: '', iconSize: [0, 0], html: `<span class="mlabel ${r.size}">${esc(r.name)}</span>` }) }).addTo(map) }));

  /* blips */
  const SZ = { disc: 22, sel: 40, dot: 10 };
  const svgBlip = (p, kind) => {
    const c = isDone(p) ? HEX.done : HEX[p.cat];
    if (kind === 'dot') { const d = SZ.dot; return `<svg width="${d}" height="${d}" viewBox="${-d / 2} ${-d / 2} ${d} ${d}"><circle r="${d / 2 - .75}" fill="${c}" stroke="#fff" stroke-width="1.5"/></svg>` }
    const d = kind === 'sel' ? SZ.sel : SZ.disc, r = d / 2, sc = (d * .5) / 24 * CATS[p.cat].k;
    if (kind !== 'sel' && p.prec !== 'exact' && !isDone(p)) return `<svg width="${d}" height="${d}" viewBox="${-r} ${-r} ${d} ${d}"><circle r="${r - 1.25}" fill="#fff" stroke="${c}" stroke-width="2.5"/><g transform="scale(${sc}) translate(-12 -12)">${gp(p.cat, c, '#fff')}</g></svg>`;
    return `<svg width="${d}" height="${d}" viewBox="${-r} ${-r} ${d} ${d}"><circle r="${r - (kind === 'sel' ? 1.25 : .75)}" fill="${c}" stroke="#fff" stroke-width="${kind === 'sel' ? 2.5 : 1.5}"/><g transform="scale(${sc}) translate(-12 -12)">${gp(p.cat, '#fff', c)}</g></svg>`;
  };
  const markers = {};
  let ring = null;
  function drawBlips() {
    const vis = places.filter(p => onMap(p) || p.id === selected);
    const order = vis.slice().sort((a, b) => (b.id === selected) - (a.id === selected) || isDone(a) - isDone(b) || a.rank - b.rank);
    const placed = [];
    const z = map.getZoom();
    for (const id in markers) if (!vis.some(p => p.id === id)) { markers[id].remove(); delete markers[id] }
    for (const p of order) {
      const pt = map.latLngToContainerPoint([p.y, p.x]);
      let kind = p.id === selected ? 'sel' : isDone(p) || p.status === 'maybe_done' ? 'dot' : 'disc';
      if (kind === 'disc' && z < 4 && placed.some(o => o.kind !== 'dot' && Math.hypot(o.pt.x - pt.x, o.pt.y - pt.y) < 22)) kind = 'dot';
      placed.push({ pt, kind });
      const label = kind === 'sel' ? `<span class="mlabel l pinlabel" style="transform:translate(${SZ.sel / 2 + 6}px,-50%)">${esc(p.label)}</span>` : '';
      const key = kind + (isDone(p) ? 'd' : '');
      const html = `<div class="pinwrap">${svgBlip(p, kind)}${label}</div>`;
      let m = markers[p.id];
      if (!m) {
        m = L.marker([p.y, p.x], { keyboard: true, title: p.label, icon: L.divIcon({ className: '', iconSize: [0, 0], html }) });
        m.on('click', () => openPlace(p.id));
        m.addTo(map); markers[p.id] = m; m._k = key;
      } else if (m._k !== key) { m.setIcon(L.divIcon({ className: '', iconSize: [0, 0], html })); m._k = key }
      m.setZIndexOffset(kind === 'sel' ? 3000 : kind === 'disc' ? 1000 - p.rank : -500);
    }
    if (ring) { ring.remove(); ring = null }
    const sp = selected && byId[selected];
    if (sp && sp.prec !== 'exact') ring = L.circle([sp.y, sp.x], { radius: sp.r || (sp.prec === 'area' ? 800 : 300), color: HEX[sp.cat], weight: 1.5, fillColor: HEX[sp.cat], fillOpacity: .14, interactive: false }).addTo(map);
    requestAnimationFrame(() => declutter(placed));
  }
  function declutter(placed) {
    const z = map.getZoom();
    for (const { r, m } of labelMarkers) {
      const el = m.getElement() && m.getElement().querySelector('.mlabel');
      if (!el) continue;
      const showZ = r.size === 'l' ? true : r.size === 'm' ? z >= 1.5 : z >= 2.5;
      el.classList.toggle('hidden', !showZ);
      if (!showZ) continue;
      const b = el.getBoundingClientRect();
      if (placed.some(({ pt, kind }) => { const rr = kind === 'sel' ? 22 : kind === 'disc' ? 12 : 6; return pt.x + rr > b.left - 2 && pt.x - rr < b.right + 2 && pt.y + rr > b.top - 2 && pt.y - rr < b.bottom + 2 })) el.classList.add('hidden');
    }
  }
  map.on('zoomend moveend', drawBlips);

  const home = animate => map.fitBounds(LAND, { paddingTopLeft: [(desk() ? 440 : 0) + 14, 70], paddingBottomRight: [14, visibleBottom() + 12], animate });

  /* content */
  const counts = () => ({ done: places.filter(isDone).length, total: places.length });
  const meta = p => `${CATS[p.cat].one}, ${esc(p.area)}`;
  const whenText = p => p.win ? `${hhmm(p.win[0])} to ${hhmm(p.win[1])}` : 'Any time';
  const nextUp = () => places.find(p => !isDone(p) && p.status !== 'maybe_done' && passes(p) && openNow(p)) || places.find(p => !isDone(p) && passes(p)) || places.find(p => !isDone(p));

  const row = p => {
    const bits = [meta(p)];
    if (!isDone(p) && p.status === 'started') bits.push('started');
    if (!isDone(p) && p.finale) bits.push('<b>before the finale</b>');
    if (!isDone(p) && S.sync && p.win && !openNow(p)) bits.push(`<span class="soon">from ${hhmm(p.win[0])}</span>`);
    return `<div class="item ${isDone(p) ? 'is-done' : ''} ${p.status === 'maybe_done' ? 'maybe' : ''}" data-id="${p.id}">
      ${disc(p.cat)}
      <div class="txt"><div class="name">${esc(p.label)}</div><div class="meta">${bits.join(', ')}</div></div>
      <button class="check" data-check="${p.id}" aria-label="${isDone(p) ? 'Mark as not done' : 'Mark as done'}"><i>${isDone(p) ? CHECK : ''}</i></button>
    </div>`;
  };

  function renderBrowse() {
    view = 'browse'; sheet.classList.remove('place-view');
    const c = counts(), p = nextUp();
    document.getElementById('shSub').textContent = `${c.done} of ${c.total} found`;
    const list = places.filter(passes);
    const groups = [
      ['Do these first', list.filter(x => !isDone(x) && x.tier === 'must' && x.status !== 'maybe_done'), 'The best ones. Pink means do it before the final mission.', 'quiet'],
      ['Worth the drive', list.filter(x => !isDone(x) && x.tier === 'great' && x.status !== 'maybe_done'), '', ''],
      ['If you are nearby', list.filter(x => !isDone(x) && x.tier === 'nice' && x.status !== 'maybe_done'), '', ''],
      ['You might have done these', list.filter(x => !isDone(x) && x.status === 'maybe_done'), 'They show up on the in-game map, so check them off if they are behind you.', 'quiet'],
      ['Done', list.filter(isDone), '', ''],
    ];
    const allOn = usedCats.every(k => !S.cats[k]);
    const pill = (k, label, on, inner = '') => `<button class="pill ${inner ? '' : 'all'} ${on ? 'on' : ''}" data-pill="${k}">${inner}${label}</button>`;
    scroll.innerHTML = `
      ${p ? `<div class="peek" id="peek">${disc(p.cat)}
        <div class="txt"><div class="kicker">Up next${p.finale ? ', <b>before the final mission</b>' : ''}</div><div class="name">${esc(p.label)}</div><div class="meta">${meta(p)}</div></div>
        <div class="count"><div class="k">Found</div><div class="v">${c.done} of ${c.total}</div></div></div>` : `<div class="peek"><div class="txt"><div class="name">Everything is done</div><div class="meta">${c.done} of ${c.total} found</div></div></div>`}
      <div class="list">
        <div class="list-head">
          <h1 class="wordmark">Unmarked</h1>
          <div class="t-sub"><b>${c.done} of ${c.total}</b> found</div>
          <div class="progress"><i style="width:${c.total ? c.done / c.total * 100 : 0}%"></i></div>
        </div>
        <div class="seg" role="tablist">${['any', 'alone', 'together'].map(w => `<button class="${S.who === w ? 'on' : ''}" data-who="${w}">${w === 'any' ? 'Anyone' : WHO[w]}</button>`).join('')}</div>
        <div class="pills">
          ${pill('all', 'Everything', allOn && !S.finaleOnly && !nowFilter())}
          ${pill('finale', 'Before the finale', S.finaleOnly)}
          ${S.sync ? pill('now', 'Open now', !!S.nowOnly) : ''}
          ${usedCats.map(k => pill(k, CATS[k].many, !allOn && !S.cats[k] && usedCats.filter(x => !S.cats[x]).length === 1, disc(k))).join('')}
        </div>
        ${groups.filter(g => g[1].length).map(([t, items, note, cls]) => `
          <div class="section"><h3>${t}</h3><span class="n">${items.length}</span></div>
          ${note ? `<div class="section-note ${cls}">${note}</div>` : ''}
          <div class="box">${items.map(row).join('')}</div>`).join('') || '<div class="empty">Nothing matches these filters right now.</div>'}
        <div class="list-foot">
          <button class="reset" id="resetBtn">Reset progress</button>
          <div class="credit">Map based on the <a href="https://gtadb.org" target="_blank" rel="noopener">GTA VI Community Map by Yanis and contributors (gtadb.org)</a>, CC BY 4.0, recolored. A fan project, not affiliated with Rockstar Games.</div>
        </div>
      </div>`;
    const pk = document.getElementById('peek');
    if (pk && p) pk.onclick = () => openPlace(p.id);
    scroll.querySelectorAll('[data-who]').forEach(b => b.onclick = () => { S.who = b.dataset.who; save(); refresh() });
    scroll.querySelectorAll('[data-pill]').forEach(b => b.onclick = () => {
      const k = b.dataset.pill;
      if (k === 'all') { S.cats = {}; S.finaleOnly = false; S.nowOnly = false }
      else if (k === 'finale') S.finaleOnly = !S.finaleOnly;
      else if (k === 'now') S.nowOnly = !S.nowOnly;
      else { const only = !allOn && !S.cats[k] && usedCats.filter(x => !S.cats[x]).length === 1; S.cats = {}; if (!only) usedCats.forEach(x => { if (x !== k) S.cats[x] = true }) }
      save(); refresh();
    });
    scroll.querySelectorAll('.item').forEach(el => el.onclick = e => { if (!e.target.closest('.check')) openPlace(el.dataset.id) });
    scroll.querySelectorAll('.check').forEach(b => b.onclick = () => toggleDone(b.dataset.check));
    document.getElementById('resetBtn').onclick = () => { if (confirm('Clear everything you marked as done and every hint you opened?')) { S.done = {}; S.seen = {}; save(); refresh() } };
  }

  const STEPS = [['hint', 'Hint'], ['nudge', 'More help'], ['name', 'Its name']];
  function renderPlace(p) {
    view = 'place'; sheet.classList.add('place-view');
    const seen = S.seen[p.id] || {};
    const steps = STEPS.map(([k, t]) => {
      const val = dec(p[k]); if (!val) return '';
      const open = !!seen[k];
      return `<div class="step"><div class="row"><span class="k">${t}</span><button class="show ${open ? 'hide' : ''}" data-step="${k}">${open ? 'Hide' : 'Show'}</button></div>
        ${open ? `<div class="body">${esc(val)}${k === 'name' && p.namePt ? `<span class="pt">Em português: ${esc(dec(p.namePt))}</span>` : ''}</div>` : ''}</div>`;
    }).join('');
    const progress = isDone(p) ? 'Done' : p.status === 'started' ? 'Started' : p.status === 'maybe_done' ? 'Maybe done' : 'Not started';
    const notes = [];
    if (p.finale) notes.push('<div class="note">Do it before the final mission.</div>');
    if (p.prec !== 'exact') notes.push('<div class="note soft">The start is somewhere inside the circle.</div>');
    if (S.sync && p.win && !openNow(p)) notes.push(`<div class="note soft">Not now. Come back between ${hhmm(p.win[0])} and ${hhmm(p.win[1])}.</div>`);
    scroll.innerHTML = `<div class="place">
      <div class="place-head">
        <div class="h"><h1 class="t-title">${esc(p.label)}</h1><div class="t-sub">${meta(p)}</div></div>
        <button class="close" id="closeBtn" aria-label="Close"><svg viewBox="0 0 16 16"><path d="M3 3l10 10M13 3L3 13"/></svg></button>
      </div>
      <div class="stats">
        <div class="stat"><div class="k">Who</div><div class="v">${WHO[p.with] || 'Either'}</div></div>
        <div class="stat"><div class="k">When</div><div class="v">${whenText(p)}</div></div>
        <div class="stat"><div class="k">Progress</div><div class="v">${progress}</div></div>
      </div>
      ${notes.join('')}
      <div class="steps">${steps}</div>
      <button class="primary ${isDone(p) ? 'is-done' : ''}" id="doneBtn"><svg viewBox="0 0 20 20"><path d="M4.5 10.4l3.6 3.6 7.4-7.6"/></svg>${isDone(p) ? 'Done' : 'Mark as done'}</button>
    </div>`;
    document.getElementById('closeBtn').onclick = closePlace;
    document.getElementById('doneBtn').onclick = () => toggleDone(p.id);
    scroll.querySelectorAll('.show').forEach(b => b.onclick = () => {
      const k = b.dataset.step; S.seen[p.id] = Object.assign({}, S.seen[p.id], { [k]: !((S.seen[p.id] || {})[k]) }); save();
      renderPlace(p); fitPlace(true);
    });
  }
  function fitPlace(keep) {
    const inner = scroll.firstElementChild;
    placeH = Math.min(Math.round(APPH * .72), inner.scrollHeight + 22 + Math.max(SB, 8));
    if (!keep || detent !== 'full') snap('place');
  }

  function refresh() {
    drawBlips();
    if (view === 'place' && selected) { renderPlace(byId[selected]); if (detent !== 'full') fitPlace(true) }
    else { const st = scroll.scrollTop; renderBrowse(); scroll.scrollTop = st }
  }

  function openPlace(id) {
    const p = byId[id]; if (!p) return;
    if (view === 'browse') browseScroll = scroll.scrollTop;
    selected = id;
    renderPlace(p); scroll.scrollTop = 0; fitPlace(false);
    drawBlips();
    const z = Math.max(map.getZoom(), p.prec === 'area' ? 2.25 : 3.25);
    const target = map.project([p.y, p.x], z);
    const off = desk() ? L.point(-215, 0) : L.point(0, (visibleBottom() - 70) / 2);
    map.flyTo(map.unproject(target.add(off), z), z, { animate: true, duration: .6 });
    history.replaceState(null, '', location.pathname + location.search + '#' + id);
  }
  function closePlace() {
    const back = detent === 'full' ? 'full' : 'peek';
    selected = null;
    renderBrowse();
    drawBlips();
    history.replaceState(null, '', location.pathname + location.search);
    snap(back);
    if (back === 'full') scroll.scrollTop = browseScroll;
  }

  let lastDone = null, tt;
  function toggleDone(id) {
    if (S.done[id]) delete S.done[id];
    else { S.done[id] = Date.now(); lastDone = id; document.body.classList.add('toast-on'); clearTimeout(tt); tt = setTimeout(() => document.body.classList.remove('toast-on'), 3500) }
    save(); refresh();
  }
  document.getElementById('undoBtn').onclick = () => { if (lastDone) { delete S.done[lastDone]; save(); refresh() } document.body.classList.remove('toast-on') };

  /* drag: follows the finger, snaps with velocity */
  let g = null;
  const order = () => view === 'place' ? ['place', 'full'] : ['peek', 'full'];
  sheet.addEventListener('touchstart', e => {
    if (desk() || e.touches.length > 1) return;
    const t = e.touches[0];
    g = { y0: t.clientY, x0: t.clientX, base: yFor(detent), active: false, samples: [[t.clientY, e.timeStamp]], fromScroll: !!e.target.closest('.scroll'), top: scroll.scrollTop <= 0 };
  }, { passive: true });
  sheet.addEventListener('touchmove', e => {
    if (!g) return;
    const t = e.touches[0], dy = t.clientY - g.y0, dx = t.clientX - g.x0;
    if (!g.active) {
      if (Math.abs(dy) < 7 || Math.abs(dx) > Math.abs(dy)) return;
      const canScroll = detent === 'full' && g.fromScroll;
      if (canScroll && !(g.top && scroll.scrollTop <= 0 && dy > 0)) { g = null; return }
      g.active = true; sheet.classList.add('dragging');
    }
    e.preventDefault();
    const maxY = yFor(order()[0]);
    let y = Math.min(Math.max(g.base + dy, 0), maxY + (view === 'place' ? 140 : 0));
    setY(y);
    g.samples.push([t.clientY, e.timeStamp]); if (g.samples.length > 5) g.samples.shift();
  }, { passive: false });
  const endTouch = e => {
    if (!g) return;
    if (!g.active) { g = null; return }
    sheet.classList.remove('dragging');
    const s = g.samples, a = s[0], b = s[s.length - 1];
    const v = b[1] > a[1] ? (b[0] - a[0]) / (b[1] - a[1]) : 0;
    const cur = parseFloat(sheet.style.getPropertyValue('--y')) || 0;
    const [low, high] = order();
    let target;
    if (v < -0.45) target = 'full';
    else if (v > 0.45) target = detent === 'full' ? low : (view === 'place' ? 'close' : low);
    else target = cur < yFor(low) / 2 ? 'full' : (view === 'place' && cur > yFor(low) + 90 ? 'close' : low);
    g = null;
    if (target === 'close') closePlace(); else snap(target);
    if (target === 'full' && view === 'browse') {}
  };
  sheet.addEventListener('touchend', endTouch);
  sheet.addEventListener('touchcancel', endTouch);
  document.getElementById('grabber').onclick = () => snap(detent === 'full' ? order()[0] : 'full');
  document.getElementById('shClose').onclick = () => { if (view === 'place') closePlace(); else snap('peek') };
  map.on('dragstart', () => { if (!desk() && detent === 'full') snap(order()[0]) });

  /* filter menu */
  const menu = document.getElementById('menu');
  function renderMenu() {
    const sw = on => `<span class="sw ${on ? 'on' : ''}"></span>`;
    menu.innerHTML = usedCats.map(k => `<button class="mi ${S.cats[k] ? 'off' : ''}" data-cat="${k}" role="menuitemcheckbox" aria-checked="${!S.cats[k]}"><span class="ck">${S.cats[k] ? '' : CHECK}</span><span class="lbl">${CATS[k].many}</span>${disc(k)}</button>`).join('') +
      `<div class="gap"></div>` +
      ['any', 'alone', 'together'].map(w => `<button class="mi" data-who="${w}" role="menuitemradio" aria-checked="${S.who === w}"><span class="ck">${S.who === w ? CHECK : ''}</span><span class="lbl">${w === 'any' ? 'Anyone' : WHO[w]}</span></button>`).join('') +
      `<div class="gap"></div>
      <button class="mi" data-t="finaleOnly"><span class="ck"></span><span class="lbl">Before the finale</span>${sw(S.finaleOnly)}</button>
      ${S.sync ? `<button class="mi" data-t="nowOnly"><span class="ck"></span><span class="lbl">Open now</span>${sw(S.nowOnly)}</button>` : ''}
      <button class="mi" data-t="hideDone"><span class="ck"></span><span class="lbl">Hide done</span>${sw(S.hideDone)}</button>`;
    menu.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { const k = b.dataset.cat; S.cats[k] = !S.cats[k]; save(); renderMenu(); refresh() });
    menu.querySelectorAll('[data-who]').forEach(b => b.onclick = () => { S.who = b.dataset.who; save(); renderMenu(); refresh() });
    menu.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { const k = b.dataset.t; S[k] = !S[k]; save(); renderMenu(); refresh(); renderClock() });
  }
  const closeOverlays = () => document.body.classList.remove('menu-open', 'sync-open');
  document.getElementById('filterBtn').onclick = e => { e.stopPropagation(); const open = !document.body.classList.contains('menu-open'); closeOverlays(); if (open) { renderMenu(); document.body.classList.add('menu-open') } };
  document.getElementById('homeBtn').onclick = () => home(true);
  map.on('click', closeOverlays);
  document.addEventListener('click', e => { if (!e.target.closest('.menu, .controls, .sync, .clock')) closeOverlays() });

  /* clock and sync */
  const clockBtn = document.getElementById('clockBtn'), clockTxt = document.getElementById('clockTxt');
  const timeIn = document.getElementById('timeIn'), nowSw = document.getElementById('nowSw');
  function renderClock() {
    const t = gameNow();
    clockTxt.textContent = t == null ? 'Set time' : hhmm(t);
    clockTxt.classList.toggle('dim', t == null);
    clockBtn.classList.toggle('now', !!nowFilter());
    nowSw.classList.toggle('on', !!S.nowOnly);
  }
  clockBtn.onclick = e => {
    e.stopPropagation();
    const open = !document.body.classList.contains('sync-open'); closeOverlays();
    if (open) { const t = gameNow(); timeIn.value = hhmm(t == null ? 720 : t); renderClock(); document.body.classList.add('sync-open') }
  };
  document.getElementById('syncBtn').onclick = () => {
    const [h, m] = (timeIn.value || '12:00').split(':').map(Number);
    const first = !S.sync;
    S.sync = { min: h * 60 + m, at: Date.now() };
    if (first) S.nowOnly = true;
    save(); renderClock(); refresh(); document.body.classList.remove('sync-open');
  };
  nowSw.onclick = () => { S.nowOnly = !S.nowOnly; save(); renderClock(); refresh() };
  let lastBucket = -1;
  setInterval(() => {
    renderClock();
    const t = gameNow();
    if (t != null) { const b = Math.floor(t / 10); if (b !== lastBucket) { lastBucket = b; if (nowFilter() || view === 'browse') refresh() } }
  }, 1000);

  addEventListener('keydown', e => { if (e.key === 'Escape') { if (document.body.className.match(/menu-open|sync-open/)) closeOverlays(); else if (selected) closePlace(); else if (detent === 'full') snap('peek') } });
  addEventListener('resize', () => { measure(); snap(detent); drawBlips() });
  addEventListener('orientationchange', () => setTimeout(() => { measure(); snap(detent) }, 300));

  /* boot */
  measure();
  renderBrowse();
  snap('peek');
  renderClock();
  home(false);
  drawBlips();
  const h = location.hash.slice(1);
  if (h && byId[h]) openPlace(h);
})();
