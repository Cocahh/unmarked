(() => {
  const D = window.LEONIDA;
  const KEY = 'unmarked.v1';

  const CATS = {
    questline: { one: 'Side story', many: 'Side stories', d: 'M7.2 2.8h9.6c.9 0 1.6.7 1.6 1.6v16.8L12 16.6l-6.4 4.6V4.4c0-.9.7-1.6 1.6-1.6z', k: 1.04 },
    strange: { one: 'Strange', many: 'Strange', d: 'M14.6 2.6A9.4 9.4 0 1 0 21.4 16.2 7.6 7.6 0 0 1 14.6 2.6z', k: .98 },
    stranger: { one: 'Encounter', many: 'Encounters', d: 'M6 3.6h12a3.4 3.4 0 0 1 3.4 3.4v6.6a3.4 3.4 0 0 1-3.4 3.4h-5.4L7.4 21v-4H6a3.4 3.4 0 0 1-3.4-3.4V7A3.4 3.4 0 0 1 6 3.6z', k: .96 },
    mystery: { one: 'Mystery', many: 'Mysteries', d: 'M7 6.25h3a3 3 0 1 1 6 0h4v4.5a3 3 0 1 0 0 6v4H7v-4.5a3 3 0 1 1 0-6z', k: 1.14 },
    oddity: { one: 'Oddity', many: 'Oddities', d: 'M12 18.6 2.9 10.9A2.4 2.4 0 0 1 4.4 6.8 2.7 2.7 0 0 1 8.1 3.5 2.8 2.8 0 0 1 12 2.3 2.8 2.8 0 0 1 15.9 3.5 2.7 2.7 0 0 1 19.6 6.8 2.4 2.4 0 0 1 21.1 10.9ZM8 18.4h8l1.2 3.4H6.8z', ribs: 'M12 16.4 6.6 6.4M12 16.4V4.6M12 16.4l5.4-10', k: 1 },
    activity: { one: 'Activity', many: 'Activities', d: 'M4 4.6h16c1 0 1.8.8 1.8 1.8v3a2.6 2.6 0 0 0 0 5.2v3c0 1-.8 1.8-1.8 1.8H4c-1 0-1.8-.8-1.8-1.8v-3a2.6 2.6 0 0 0 0-5.2v-3c0-1 .8-1.8 1.8-1.8z', k: 1.04 },
  };
  const HEX = { questline: '#EC5B45', stranger: '#F0901F', mystery: '#5A5FD8', strange: '#A84FD0', oddity: '#109FA6', activity: '#2E9E57', done: '#8E8E96' };
  const gp = (c, fg, bg) => `<path d="${CATS[c].d}" fill="${fg}"/>` + (CATS[c].ribs ? `<path d="${CATS[c].ribs}" fill="none" stroke="${bg}" stroke-width="1.5" stroke-linecap="round"/>` : '');
  const glyph = (c, bg) => `<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="translate(12 12) scale(${CATS[c].k}) translate(-12 -12)">${gp(c, '#fff', bg)}</g></svg>`;
  const disc = (c, fill) => `<span class="disc" style="background:${fill || HEX[c]}">${glyph(c, fill || HEX[c])}</span>`;
  const CHECK = '<svg viewBox="0 0 14 14"><path d="M3 7.4l2.6 2.6L11 4.4"/></svg>';
  const dec = s => { try { return s ? decodeURIComponent(escape(atob(s))) : '' } catch (e) { return '' } };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* state */
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null } catch (e) { return null } };
  let S = load();
  if (!S) {
    S = { done: {}, seen: {}, hidden: {}, hideDone: false, pill: 'all' };
    try { const old = JSON.parse(localStorage.getItem('leonida.v1')); if (old && old.done) S.done = old.done } catch (e) {}
  }
  S.seen = S.seen || {}; S.hidden = S.hidden || {}; S.done = S.done || {};
  const save = () => localStorage.setItem(KEY, JSON.stringify(S));

  const places = D.places.slice().sort((a, b) => a.rank - b.rank);
  const byId = Object.fromEntries(places.map(p => [p.id, p]));
  const isDone = p => !!S.done[p.id];
  const onMap = p => !S.hidden[p.cat] && !(S.hideDone && isDone(p));
  const inList = p => S.pill === 'all' || p.cat === S.pill;

  /* map */
  const crs = L.extend({}, L.CRS.Simple, { transformation: new L.Transformation(1 / 32, 512, -1 / 32, 512) });
  const LAND = L.latLngBounds([[-8250, -8900], [9800, 2650]]);
  const map = L.map('map', { crs, minZoom: 0, maxZoom: 6, zoomSnap: 0.25, zoomDelta: .5, attributionControl: false, zoomControl: false, maxBounds: LAND.pad(0.35), maxBoundsViscosity: .8, bounceAtZoomLimits: false });
  L.tileLayer('tiles/{z}/{x}/{y}.webp', { minZoom: 0, maxZoom: 6, maxNativeZoom: 5, tileSize: 256, detectRetina: true, keepBuffer: 4, bounds: L.latLngBounds([[-8448, -10240], [10240, 3840]]) }).addTo(map);

  const desk = () => matchMedia('(min-width: 900px)').matches;
  const H = () => window.innerHeight;
  const sheet = document.getElementById('sheet');
  const scroll = document.getElementById('scroll');
  const footer = document.getElementById('footer');
  const PEEK = 112;

  let mode = 'peek';
  let selected = null;
  let cameFromList = false;

  const visibleRect = () => {
    if (desk()) return { left: 430, top: 0, bottom: 0 };
    const h = mode === 'peek' ? PEEK + 16 : mode === 'place' ? (parseFloat(sheet.style.height) || sheet.offsetHeight) + 16 : 0;
    return { left: 0, top: 70, bottom: h };
  };
  const home = (animate) => {
    const v = visibleRect();
    map.fitBounds(LAND, { paddingTopLeft: [v.left + 14, v.top], paddingBottomRight: [14, v.bottom + 10], animate });
  };

  /* region labels */
  const labelMarkers = D.regions.map(r => ({ r, m: L.marker([r.y, r.x], { interactive: false, keyboard: false, icon: L.divIcon({ className: '', iconSize: [0, 0], html: `<span class="mlabel ${r.size}">${esc(r.name)}</span>` }) }).addTo(map) }));

  /* blips */
  const SZ = { disc: 22, sel: 40, dot: 10 };
  const svgBlip = (p, kind) => {
    const c = isDone(p) ? HEX.done : HEX[p.cat];
    if (kind === 'dot') { const d = SZ.dot; return `<svg width="${d}" height="${d}" viewBox="${-d / 2} ${-d / 2} ${d} ${d}"><circle r="${d / 2 - .75}" fill="${c}" stroke="#fff" stroke-width="1.5"/></svg>` }
    const d = kind === 'sel' ? SZ.sel : SZ.disc, r = d / 2, sc = (d * .5) / 24 * CATS[p.cat].k;
    if (kind !== 'sel' && p.prec !== 'exact' && !isDone(p)) {
      return `<svg width="${d}" height="${d}" viewBox="${-r} ${-r} ${d} ${d}"><circle r="${r - 1.25}" fill="#fff" stroke="${c}" stroke-width="2.5"/><g transform="scale(${sc}) translate(-12 -12)">${gp(p.cat, c, '#fff')}</g></svg>`;
    }
    return `<svg width="${d}" height="${d}" viewBox="${-r} ${-r} ${d} ${d}"><circle r="${r - (kind === 'sel' ? 1.25 : .75)}" fill="${c}" stroke="#fff" stroke-width="${kind === 'sel' ? 2.5 : 1.5}"/><g transform="scale(${sc}) translate(-12 -12)">${gp(p.cat, '#fff', c)}</g></svg>`;
  };
  const markers = {};
  let ring = null;
  function drawBlips() {
    const vis = places.filter(onMap);
    const order = vis.slice().sort((a, b) => (b.id === selected) - (a.id === selected) || isDone(a) - isDone(b) || a.rank - b.rank);
    const placed = [];
    const z = map.getZoom();
    for (const p of places) if (markers[p.id] && !vis.includes(p)) { markers[p.id].remove(); delete markers[p.id] }
    for (const p of order) {
      const pt = map.latLngToContainerPoint([p.y, p.x]);
      let kind = p.id === selected ? 'sel' : isDone(p) || p.status === 'maybe_done' ? 'dot' : 'disc';
      if (kind === 'disc' && z < 4 && placed.some(o => o.kind !== 'dot' && Math.hypot(o.pt.x - pt.x, o.pt.y - pt.y) < 22)) kind = 'dot';
      placed.push({ p, pt, kind });
      const label = kind === 'sel' ? `<span class="mlabel l pinlabel" style="transform:translate(${SZ.sel / 2 + 6}px,-50%)">${esc(p.label)}</span>` : '';
      const html = `<div class="pinwrap">${svgBlip(p, kind)}${label}</div>`;
      const key = kind + (isDone(p) ? 'd' : '');
      let m = markers[p.id];
      if (!m) {
        m = L.marker([p.y, p.x], { keyboard: true, title: p.label, icon: L.divIcon({ className: '', iconSize: [0, 0], html }) });
        m.on('click', () => openPlace(p.id, { fly: false }));
        m.addTo(map); markers[p.id] = m; m._k = key;
      } else if (m._k !== key) { m.setIcon(L.divIcon({ className: '', iconSize: [0, 0], html })); m._k = key }
      m.setZIndexOffset(kind === 'sel' ? 3000 : kind === 'disc' ? 1000 - p.rank : -500);
    }
    if (ring) { ring.remove(); ring = null }
    const sp = selected && byId[selected];
    if (sp && sp.prec !== 'exact') ring = L.circle([sp.y, sp.x], { radius: sp.r || (sp.prec === 'area' ? 800 : 300), color: HEX[sp.cat], weight: 1.5, fillColor: HEX[sp.cat], fillOpacity: .14, interactive: false }).addTo(map);
    requestAnimationFrame(() => declutterLabels(placed));
  }
  function declutterLabels(placed) {
    const z = map.getZoom();
    for (const { r, m } of labelMarkers) {
      const el = m.getElement() && m.getElement().querySelector('.mlabel');
      if (!el) continue;
      const showZ = r.size === 'l' ? true : r.size === 'm' ? z >= 1.5 : z >= 2.5;
      el.classList.toggle('hidden', !showZ);
      if (!showZ) continue;
      const b = el.getBoundingClientRect();
      const hit = placed.some(({ pt, kind }) => { const rr = kind === 'sel' ? 22 : kind === 'disc' ? 12 : 6; return pt.x + rr > b.left - 2 && pt.x - rr < b.right + 2 && pt.y + rr > b.top - 2 && pt.y - rr < b.bottom + 2 });
      if (hit) el.classList.add('hidden');
    }
  }
  map.on('zoomend moveend', drawBlips);

  /* views */
  const counts = () => ({ done: places.filter(isDone).length, total: places.length });
  const nextUp = () => places.find(p => !isDone(p) && p.status !== 'maybe_done' && onMap(p)) || places.find(p => !isDone(p));
  const meta = p => `${CATS[p.cat].one}, ${esc(p.area)}`;

  function setMode(m) {
    mode = m;
    document.body.classList.toggle('large', m === 'list');
    document.body.classList.toggle('place-open', m === 'place');
    if (m === 'peek' && !desk()) sheet.style.height = PEEK + 'px';
  }

  function viewPeek() {
    setMode('peek'); footer.hidden = true;
    const p = nextUp(), c = counts();
    if (!p) { scroll.innerHTML = `<div class="peek"><div class="txt"><div class="name">Everything is done</div><div class="meta">${c.done} of ${c.total} found</div></div></div>`; return }
    scroll.innerHTML = `<div class="peek" id="peek">
      ${disc(p.cat)}
      <div class="txt"><div class="kicker">Up next${p.finale ? ', <b>before the final mission</b>' : ''}</div><div class="name">${esc(p.label)}</div><div class="meta">${meta(p)}</div></div>
      <div class="count"><div class="k">Found</div><div class="v">${c.done} of ${c.total}</div></div>
    </div>`;
    document.getElementById('peek').onclick = e => { if (e.target.closest('.disc') || e.target.closest('.name')) openPlace(p.id, { fly: true }); else viewList() };
  }

  const ringSvg = '';
  const row = p => {
    const m = `${meta(p)}${p.status === 'started' && !isDone(p) ? ', started' : ''}${p.finale && !isDone(p) ? ', <b>before the finale</b>' : ''}`;
    return `<div class="item ${isDone(p) ? 'is-done' : ''} ${p.status === 'maybe_done' ? 'maybe' : ''}" data-id="${p.id}">
      ${disc(p.cat)}
      <div class="txt"><div class="name">${esc(p.label)}</div><div class="meta">${m}</div></div>
      <button class="check" data-check="${p.id}" aria-label="${isDone(p) ? 'Mark as not done' : 'Mark as done'}"><i>${isDone(p) ? CHECK : ringSvg}</i></button>
    </div>`;
  };
  function viewList() {
    setMode('list'); footer.hidden = true; if (!desk()) sheet.style.height = '';
    const c = counts();
    const L1 = places.filter(inList);
    const groups = [
      ['Do these first', L1.filter(p => !isDone(p) && p.tier === 'must' && p.status !== 'maybe_done'), 'The best ones, and the ones that lock when the story ends.', ''],
      ['Worth the drive', L1.filter(p => !isDone(p) && p.tier === 'great' && p.status !== 'maybe_done'), '', ''],
      ['If you are nearby', L1.filter(p => !isDone(p) && p.tier === 'nice' && p.status !== 'maybe_done'), '', ''],
      ['You might have done these', L1.filter(p => !isDone(p) && p.status === 'maybe_done'), 'They show up on the in-game map, so check them off if they are behind you.', 'quiet'],
      ['Done', L1.filter(isDone), '', ''],
    ];
    const pill = (k) => `<button class="pill ${k === 'all' ? 'all' : ''} ${S.pill === k ? 'on' : ''}" data-pill="${k}">${k === 'all' ? 'Everything' : disc(k) + CATS[k].many}</button>`;
    scroll.innerHTML = `<div class="list">
      <div class="list-head">
        <h1 class="wordmark">Unmarked</h1>
        <div class="t-sub"><b>${c.done} of ${c.total}</b> found</div>
        <div class="progress"><i style="width:${c.total ? c.done / c.total * 100 : 0}%"></i></div>
      </div>
      <div class="pills">${pill('all')}${Object.keys(CATS).filter(k => places.some(p => p.cat === k)).map(pill).join('')}</div>
      ${groups.filter(g => g[1].length).map(([t, items, note, cls]) => `
        <div class="section"><h3>${t}</h3><span class="n">${items.length}</span></div>
        ${note ? `<div class="section-note ${cls}">${note}</div>` : ''}
        <div class="box">${items.map(row).join('')}</div>`).join('') || '<div class="empty">Nothing in this category.</div>'}
      <div class="list-foot">
        <button class="reset" id="resetBtn">Reset progress</button>
        <div class="credit">Map based on the <a href="https://gtadb.org" target="_blank" rel="noopener">GTA VI Community Map by Yanis and contributors (gtadb.org)</a>, CC BY 4.0, recolored. A fan project, not affiliated with Rockstar Games.</div>
      </div>
    </div>`;
    scroll.scrollTop = 0;
    scroll.querySelectorAll('.pill').forEach(b => b.onclick = () => { S.pill = b.dataset.pill; save(); const st = scroll.scrollTop; viewList(); scroll.scrollTop = st });
    scroll.querySelectorAll('.item').forEach(el => el.onclick = e => { if (e.target.closest('.check')) return; cameFromList = true; openPlace(el.dataset.id, { fly: true }) });
    scroll.querySelectorAll('.check').forEach(b => b.onclick = () => { const st = scroll.scrollTop; toggleDone(b.dataset.check); viewList(); scroll.scrollTop = st });
    document.getElementById('resetBtn').onclick = () => { if (confirm('Clear everything you marked as done and every hint you opened?')) { S.done = {}; S.seen = {}; save(); drawBlips(); viewList() } };
  }

  const STEPS = [['hint', 'Hint'], ['nudge', 'More help'], ['name', 'Its name']];
  function viewPlace(p) {
    setMode('place');
    const seen = S.seen[p.id] || {};
    const steps = STEPS.map(([k, t]) => {
      const val = dec(p[k]); if (!val) return '';
      const open = !!seen[k];
      return `<div class="step"><div class="row"><span class="k">${t}</span><button class="show ${open ? 'hide' : ''}" data-step="${k}">${open ? 'Hide' : 'Show'}</button></div>
        ${open ? `<div class="body">${esc(val)}${k === 'name' && p.namePt ? `<span class="pt">Em português: ${esc(dec(p.namePt))}</span>` : ''}</div>` : ''}</div>`;
    }).join('');
    const progress = isDone(p) ? 'Done' : p.status === 'started' ? 'Started' : p.status === 'maybe_done' ? 'Maybe done' : 'Not started';
    scroll.innerHTML = `<div class="place">
      <div class="place-head">
        <div class="h"><h1 class="t-title">${esc(p.label)}</h1><div class="t-sub">${meta(p)}</div></div>
        <button class="close" id="closeBtn" aria-label="Close"><svg viewBox="0 0 16 16"><path d="M3 3l10 10M13 3L3 13"/></svg></button>
      </div>
      <div class="stats">
        <div class="stat"><div class="k">Locks</div><div class="v ${p.finale ? 'due-text' : ''}">${p.finale ? 'Final mission' : 'Never'}</div></div>
        <div class="stat"><div class="k">Where</div><div class="v">${p.prec === 'exact' ? 'Exact spot' : 'In the circle'}</div></div>
        <div class="stat"><div class="k">Progress</div><div class="v">${progress}</div></div>
      </div>
      <div class="steps">${steps}</div>
    </div>`;
    footer.hidden = false;
    footer.innerHTML = `<button class="primary ${isDone(p) ? 'is-done' : ''}" id="doneBtn"><svg viewBox="0 0 20 20"><path d="M4.5 10.4l3.6 3.6 7.4-7.6"/></svg>${isDone(p) ? 'Done' : 'Mark as done'}</button>`;
    document.getElementById('closeBtn').onclick = closePlace;
    document.getElementById('doneBtn').onclick = () => { toggleDone(p.id); viewPlace(p); fitPlaceSheet() };
    scroll.querySelectorAll('.show').forEach(b => b.onclick = () => {
      const k = b.dataset.step; S.seen[p.id] = Object.assign({}, S.seen[p.id], { [k]: !((S.seen[p.id] || {})[k]) }); save();
      const st = scroll.scrollTop; viewPlace(p); fitPlaceSheet(); scroll.scrollTop = st;
    });
  }
  function fitPlaceSheet() {
    if (desk()) return;
    const inner = scroll.firstElementChild;
    const h = Math.min(Math.round(H() * .66), inner.scrollHeight + footer.offsetHeight + 12);
    sheet.style.height = h + 'px';
  }

  function openPlace(id, { fly }) {
    const p = byId[id]; if (!p) return;
    selected = id;
    viewPlace(p); fitPlaceSheet();
    drawBlips();
    const z = Math.max(map.getZoom(), p.prec === 'area' ? 2.25 : 3.25);
    requestAnimationFrame(() => {
      const v = visibleRect();
      const target = map.project([p.y, p.x], z);
      const offY = desk() ? 0 : (v.top - v.bottom) / 2 - 0;
      const offX = desk() ? -215 : 0;
      const c = map.unproject(target.subtract(L.point(offX, offY)), z);
      map.flyTo(c, z, { animate: true, duration: fly ? .7 : .45 });
    });
    history.replaceState(null, '', location.pathname + location.search + '#' + id);
  }
  function closePlace() {
    selected = null; drawBlips();
    history.replaceState(null, '', location.pathname + location.search);
    if (cameFromList || desk()) { cameFromList = false; viewList() } else viewPeek();
  }

  let lastDone = null;
  function toggleDone(id) {
    if (S.done[id]) delete S.done[id];
    else { S.done[id] = Date.now(); lastDone = id; toast() }
    save(); drawBlips();
  }
  let tt;
  function toast() {
    document.body.classList.add('toast-on'); clearTimeout(tt);
    tt = setTimeout(() => document.body.classList.remove('toast-on'), 3500);
  }
  document.getElementById('undoBtn').onclick = () => {
    if (lastDone) { delete S.done[lastDone]; save(); drawBlips(); if (mode === 'place' && selected) viewPlace(byId[selected]); else if (mode === 'list') viewList(); else viewPeek() }
    document.body.classList.remove('toast-on');
  };

  /* filter menu */
  const menu = document.getElementById('menu');
  function renderMenu() {
    menu.innerHTML = Object.keys(CATS).filter(k => places.some(p => p.cat === k)).map(k => `<button class="mi ${S.hidden[k] ? 'off' : ''}" data-cat="${k}" role="menuitemcheckbox" aria-checked="${!S.hidden[k]}"><span class="ck">${S.hidden[k] ? '' : CHECK}</span><span class="lbl">${CATS[k].many}</span>${disc(k)}</button>`).join('') +
      `<div class="gap"></div><button class="mi" id="hideDoneBtn" role="menuitemcheckbox" aria-checked="${S.hideDone}"><span class="ck"></span><span class="lbl">Hide done</span><span class="sw ${S.hideDone ? 'on' : ''}"></span></button>`;
    menu.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { const k = b.dataset.cat; S.hidden[k] = !S.hidden[k]; save(); renderMenu(); drawBlips(); if (mode === 'peek') viewPeek() });
    document.getElementById('hideDoneBtn').onclick = () => { S.hideDone = !S.hideDone; save(); renderMenu(); drawBlips() };
  }
  document.getElementById('filterBtn').onclick = e => { e.stopPropagation(); renderMenu(); document.body.classList.toggle('menu-open') };
  document.getElementById('homeBtn').onclick = () => home(true);
  map.on('click', () => document.body.classList.remove('menu-open'));
  document.addEventListener('click', e => { if (!e.target.closest('.menu') && !e.target.closest('.controls')) document.body.classList.remove('menu-open') });

  /* sheet drag (mobile) */
  const grab = document.getElementById('grabber');
  let drag = null;
  const startDrag = y => { if (desk()) return; drag = { y0: y, h0: sheet.getBoundingClientRect().height, moved: false }; sheet.classList.add('dragging') };
  const moveDrag = y => { if (!drag) return; const dy = y - drag.y0; if (Math.abs(dy) > 4) drag.moved = true; if (mode === 'list') { sheet.style.transform = `translateY(${Math.max(0, dy)}px)` } else sheet.style.height = Math.max(90, Math.min(H() - 60, drag.h0 - dy)) + 'px' };
  const endDrag = y => {
    if (!drag) return; sheet.classList.remove('dragging'); const dy = y - drag.y0; sheet.style.transform = '';
    if (mode === 'list') { if (dy > 90) { if (selected) viewPlace(byId[selected]), fitPlaceSheet(); else viewPeek() } }
    else if (mode === 'peek') { if (dy < -40 || !drag.moved) viewList(); else sheet.style.height = PEEK + 'px' }
    else if (mode === 'place') { if (dy < -80) { cameFromList = false; viewList() } else if (dy > 80) closePlace(); else fitPlaceSheet() }
    drag = null;
  };
  grab.addEventListener('pointerdown', e => { grab.setPointerCapture(e.pointerId); startDrag(e.clientY) });
  grab.addEventListener('pointermove', e => moveDrag(e.clientY));
  grab.addEventListener('pointerup', e => endDrag(e.clientY));
  grab.addEventListener('pointercancel', e => endDrag(e.clientY));
  let td = null;
  scroll.addEventListener('touchstart', e => { td = { y: e.touches[0].clientY, top: scroll.scrollTop <= 0 } }, { passive: true });
  scroll.addEventListener('touchmove', e => { if (!td || desk()) return; const dy = e.touches[0].clientY - td.y; if (mode === 'peek' && Math.abs(dy) > 8 && !drag) startDrag(td.y); if (mode === 'list' && td.top && scroll.scrollTop <= 0 && dy > 8 && !drag) startDrag(td.y); if (drag) moveDrag(e.touches[0].clientY) }, { passive: true });
  scroll.addEventListener('touchend', e => { if (drag) endDrag(e.changedTouches[0].clientY); td = null });
  addEventListener('keydown', e => { if (e.key === 'Escape') { if (document.body.classList.contains('menu-open')) document.body.classList.remove('menu-open'); else if (selected) closePlace(); else if (mode === 'list' && !desk()) viewPeek() } });

  /* boot */
  if (desk()) viewList(); else viewPeek();
  home(false);
  drawBlips();
  const h = location.hash.slice(1);
  if (h && byId[h]) openPlace(h, { fly: true });
  addEventListener('resize', () => { drawBlips() });
})();
