(() => {
  const D = window.LEONIDA;
  const KEY = 'leonida.v1';
  const CATS = {
    questline: { name: 'Side story', plural: 'Side stories' },
    strange: { name: 'Strange', plural: 'Strange' },
    stranger: { name: 'Encounter', plural: 'Encounters' },
    mystery: { name: 'Mystery', plural: 'Mysteries' },
    oddity: { name: 'Oddity', plural: 'Oddities' },
    activity: { name: 'Activity', plural: 'Activities' },
  };
  const ICONS = {
    questline: '<path class="g" d="M7.6 8.9C7.6 5.9 9.6 3.8 12.3 3.8c2.8 0 4.8 1.9 4.8 4.4 0 2-1 3.1-2.6 4.2-1.2.8-1.6 1.4-1.6 2.6v.5H9.4v-.9c0-2.1.8-3.3 2.4-4.4 1.1-.8 1.6-1.3 1.6-2.1 0-.9-.7-1.5-1.5-1.5-1 0-1.7.7-1.8 1.9zM9.3 17.2h3.9v3.6H9.3z"/>',
    strange: '<path class="g" fill-rule="evenodd" d="M12 5C6.2 5 2 12 2 12s4.2 7 10 7 10-7 10-7-4.2-7-10-7zm0 3.4a3.6 3.6 0 1 1 0 7.2 3.6 3.6 0 0 1 0-7.2zm0 2a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2z"/>',
    stranger: '<path class="g" d="M12 3.2a4.2 4.2 0 1 1 0 8.4 4.2 4.2 0 0 1 0-8.4zM3.8 21c0-4.6 3.7-7.8 8.2-7.8s8.2 3.2 8.2 7.8z"/>',
    mystery: '<path class="g" fill-rule="evenodd" d="M10.2 2.8a7.4 7.4 0 0 1 6.1 11.6l5 5-2.6 2.6-5-5A7.4 7.4 0 1 1 10.2 2.8zm0 3.3a4.1 4.1 0 1 0 0 8.2 4.1 4.1 0 0 0 0-8.2z"/>',
    oddity: '<path class="g" fill-rule="evenodd" d="M3.8 7.3h3.3l1.7-2.6h6.4l1.7 2.6h3.3c.9 0 1.6.7 1.6 1.6v9.3c0 .9-.7 1.6-1.6 1.6H3.8c-.9 0-1.6-.7-1.6-1.6V8.9c0-.9.7-1.6 1.6-1.6zm8.2 2.6a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2z"/>',
    activity: '<path class="g" d="M12 2.6a3.7 3.7 0 0 1 1.1 7.2v5.1H10.9V9.8A3.7 3.7 0 0 1 12 2.6zM4.6 15.6h14.8c.9 0 1.6.7 1.6 1.6v2.6c0 .9-.7 1.6-1.6 1.6H4.6c-.9 0-1.6-.7-1.6-1.6v-2.6c0-.9.7-1.6 1.6-1.6z"/>',
  };
  const glyph = (cat) => `<svg class="blip" viewBox="0 0 24 24" aria-hidden="true" style="fill:var(--c-${cat})">${ICONS[cat]}</svg>`;
  const dec = s => { try { return s ? decodeURIComponent(escape(atob(s))) : '' } catch (e) { return '' } };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch (e) { return {} } };
  const S = Object.assign({ done: {}, seen: {}, cats: Object.fromEntries(Object.keys(CATS).map(k => [k, true])), hideDone: false, finaleOnly: false }, load());
  const save = () => localStorage.setItem(KEY, JSON.stringify(S));

  const places = D.places.slice().sort((a, b) => a.rank - b.rank);
  const byId = Object.fromEntries(places.map(p => [p.id, p]));
  const isDone = p => !!S.done[p.id];
  const visible = p => S.cats[p.cat] && !(S.hideDone && isDone(p)) && !(S.finaleOnly && !p.finale);

  // map
  const crs = L.extend({}, L.CRS.Simple, { transformation: new L.Transformation(1 / 32, 512, -1 / 32, 512) });
  const ISLAND = L.latLngBounds([[-8300, -10000], [9900, 3500]]);
  const map = L.map('map', {
    crs, minZoom: 0, maxZoom: 6, zoomSnap: 0.25, zoomDelta: 0.5, wheelPxPerZoomLevel: 90,
    maxBounds: ISLAND.pad(0.25), maxBoundsViscosity: 0.8, attributionControl: false, zoomControl: false,
    bounceAtZoomLimits: false,
  });
  L.tileLayer('tiles/{z}/{x}/{y}.webp', {
    minZoom: 0, maxZoom: 6, maxNativeZoom: 5, tileSize: 256, detectRetina: true, keepBuffer: 4,
    bounds: L.latLngBounds([[-8448, -10240], [10240, 3840]]), updateWhenIdle: false,
  }).addTo(map);

  const isDesk = () => matchMedia('(min-width: 900px)').matches;
  const pad = () => isDesk() ? { paddingTopLeft: [440, 40], paddingBottomRight: [40, 40] } : { paddingTopLeft: [20, 110], paddingBottomRight: [20, 170] };
  const home = (animate) => map.fitBounds(ISLAND, Object.assign({ animate }, pad()));
  home(false);

  const zoomClass = () => { const el = map.getContainer(); el.className = el.className.replace(/\bz-\d\b/g, '').trim() + ' z-' + Math.max(0, Math.min(6, Math.floor(map.getZoom()))) };
  map.on('zoomend', zoomClass); zoomClass();

  for (const r of D.regions) {
    L.marker([r.y, r.x], { interactive: false, keyboard: false, icon: L.divIcon({ className: 'region r-' + r.size, html: `<span>${esc(r.name)}</span>`, iconSize: [0, 0] }) }).addTo(map);
  }

  const markers = {}, rings = {};
  let selected = null;
  const pinIcon = p => {
    const big = p.tier === 'must';
    const s = big ? 34 : 26;
    const cls = ['pin', isDone(p) ? 'is-done' : '', selected === p.id ? 'is-sel' : ''].join(' ');
    return L.divIcon({ className: 'pin-wrap', iconSize: [s, s], iconAnchor: [s / 2, s / 2], html: `<div class="${cls}">${glyph(p.cat)}${big ? `<span class="rank">${p.rank}</span>` : ''}</div>` });
  };
  for (const p of places) {
    const m = L.marker([p.y, p.x], { icon: pinIcon(p), keyboard: true, title: p.label, riseOnHover: true, zIndexOffset: 1000 - p.rank });
    m.on('click', () => open(p.id, { fly: false }));
    markers[p.id] = m;
    if (p.prec === 'area' || p.prec === 'near') {
      rings[p.id] = L.circle([p.y, p.x], { radius: p.r || (p.prec === 'area' ? 600 : 250), color: '#1e1838', weight: 2, dashArray: '2 7', lineCap: 'round', fillColor: '#fffcf7', fillOpacity: 0.22, interactive: false });
    }
  }
  const refreshPins = () => {
    for (const p of places) {
      const m = markers[p.id], on = visible(p);
      if (on && !map.hasLayer(m)) m.addTo(map);
      if (!on && map.hasLayer(m)) m.remove();
      if (on) m.setIcon(pinIcon(p));
      const r = rings[p.id];
      if (r) { const show = on && (selected === p.id || map.getZoom() >= 3); if (show && !map.hasLayer(r)) r.addTo(map); if (!show && map.hasLayer(r)) r.remove() }
    }
  };
  map.on('zoomend', refreshPins);

  // sheet
  const sheet = document.getElementById('sheet');
  const body = document.getElementById('sheetBody');
  const vList = document.getElementById('viewList');
  const vDetail = document.getElementById('viewDetail');
  const snaps = ['peek', 'half', 'full'];
  const setSnap = s => { sheet.dataset.snap = s; };

  let drag = null;
  const grip = document.getElementById('grip');
  const startDrag = (e) => {
    if (isDesk()) return;
    const y = e.clientY;
    const r = sheet.getBoundingClientRect();
    drag = { y0: y, top0: r.top, moved: false, id: e.pointerId };
    sheet.classList.add('dragging');
  };
  const moveDrag = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dy = e.clientY - drag.y0;
    if (Math.abs(dy) > 4) drag.moved = true;
    const H = sheet.offsetHeight;
    const top = Math.max(innerHeight - H, Math.min(innerHeight - 90, drag.top0 + dy));
    sheet.style.transform = `translateY(${top - (innerHeight - H)}px)`;
  };
  const endDrag = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    sheet.classList.remove('dragging');
    const dy = e.clientY - drag.y0;
    sheet.style.transform = '';
    const cur = snaps.indexOf(sheet.dataset.snap);
    if (!drag.moved) setSnap(snaps[(cur + 1) % 3] === 'full' && cur === 1 ? 'full' : cur === 2 ? 'peek' : snaps[cur + 1]);
    else if (dy < -60) setSnap(snaps[Math.min(2, cur + (dy < -260 ? 2 : 1))]);
    else if (dy > 60) setSnap(snaps[Math.max(0, cur - (dy > 260 ? 2 : 1))]);
    drag = null;
  };
  grip.addEventListener('pointerdown', e => { grip.setPointerCapture(e.pointerId); startDrag(e) });
  grip.addEventListener('pointermove', moveDrag);
  grip.addEventListener('pointerup', endDrag);
  grip.addEventListener('pointercancel', endDrag);
  // dragging the sheet body when it is scrolled to the top, or when peeking
  let bodyDrag = null;
  body.addEventListener('pointerdown', e => { if (isDesk() || e.pointerType === 'mouse') return; bodyDrag = { y: e.clientY, id: e.pointerId, st: body.scrollTop } });
  body.addEventListener('pointermove', e => {
    if (!bodyDrag || drag) return;
    const dy = e.clientY - bodyDrag.y;
    const peek = sheet.dataset.snap === 'peek';
    if ((peek && Math.abs(dy) > 10) || (bodyDrag.st <= 0 && body.scrollTop <= 0 && dy > 10) || (sheet.dataset.snap === 'half' && dy < -10)) {
      try { body.setPointerCapture(e.pointerId) } catch (er) {}
      startDrag({ clientY: bodyDrag.y, pointerId: e.pointerId }); moveDrag(e);
    }
  });
  body.addEventListener('pointermove', moveDrag);
  body.addEventListener('pointerup', e => { if (drag) { drag.moved = true; endDrag(e) } bodyDrag = null });
  body.addEventListener('pointercancel', e => { if (drag) endDrag(e); bodyDrag = null });
  map.on('dragstart', () => { if (!isDesk() && sheet.dataset.snap !== 'peek' && !selected) setSnap('peek') });

  // tally
  const tally = () => {
    const total = places.length, done = places.filter(isDone).length;
    const left = places.filter(p => p.finale && !isDone(p)).length;
    document.getElementById('tally').innerHTML = `<b>${done}</b> of ${total} done${left ? `, ${left} before the finale` : ''}`;
  };

  const GROUPS = [
    { key: 'must', title: 'Do these before the final mission' },
    { key: 'great', title: 'Worth the drive' },
    { key: 'nice', title: 'If you are nearby' },
  ];
  const where = p => [p.area, p.when].filter(Boolean).join(', ');
  const row = p => `
    <button class="row ${isDone(p) ? 'is-done' : ''}" data-id="${p.id}">
      ${glyph(p.cat)}
      <span class="what"><strong>${esc(p.label)}</strong><span>${esc(CATS[p.cat].name)} in ${esc(p.area)}</span>${isDone(p) ? '' : p.status === 'started' ? '<em class="flag">Started</em>' : p.finale ? '<em class="flag">Before the finale</em>' : ''}</span>
      <span class="num">${p.rank}</span>
    </button>`;
  const renderList = () => {
    const vis = places.filter(visible);
    let html = `<div class="list-head"><h2>Where to next</h2><p>${vis.filter(p => !isDone(p)).length} left</p></div>`;
    if (!vis.length) html += `<p class="empty">Nothing matches these filters. Turn a category back on in the filter menu.</p>`;
    for (const g of GROUPS) {
      const items = vis.filter(p => p.tier === g.key && !isDone(p));
      if (!items.length) continue;
      html += `<div class="group">${g.title}</div>` + items.map(row).join('');
    }
    const fin = vis.filter(isDone);
    if (fin.length) html += `<div class="group">Finished</div>` + fin.map(row).join('');
    html += `<p class="credit">Map based on the <a href="https://gtadb.org" target="_blank" rel="noopener">GTA VI Community Map by Yanis and contributors (gtadb.org)</a>, CC BY 4.0, recolored and relabeled. A fan project, not affiliated with Rockstar Games.</p>`;
    vList.innerHTML = html;
    vList.querySelectorAll('.row').forEach(b => b.addEventListener('click', () => open(b.dataset.id, { fly: true })));
  };

  const STEPS = [
    { key: 'hint', label: 'Show hint', sub: 'How to start it', card: 'Hint' },
    { key: 'nudge', label: 'Still stuck', sub: 'More help', card: 'More help' },
    { key: 'name', label: 'Show the name', sub: 'As it appears in game', card: 'Name in the game' },
  ];
  const renderDetail = (p) => {
    const seen = S.seen[p.id] || 0;
    const idx = places.filter(visible).indexOf(p);
    const vis = places.filter(visible);
    const tags = [];
    if (p.finale) tags.push('<span class="tag warn">Do before the final mission</span>');
    if (p.status === 'started') tags.push('<span class="tag started">You have started this</span>');
    if (p.prec === 'area') tags.push('<span class="tag">Somewhere in the circle</span>');
    if (p.parts > 1) tags.push(`<span class="tag">${p.parts} parts</span>`);
    let steps = '';
    STEPS.forEach((st, i) => {
      const val = st.key === 'name' ? dec(p.name) : dec(p[st.key]);
      if (!val) return;
      const isOpen = seen > i, locked = seen < i;
      steps += isOpen
        ? `<div class="step-card"><small>${st.card}</small><p class="step-text">${esc(val)}${st.key === 'name' && p.namePt ? `<span class="pt">Em português: ${esc(dec(p.namePt))}</span>` : ''}</p></div>`
        : `<button class="step-btn" data-step="${i}" ${locked ? 'disabled' : ''}><strong>${st.label}</strong><em>${locked ? 'Open the one above first' : st.sub}</em></button>`;
    });
    vDetail.innerHTML = `
      <button class="back" id="backBtn"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg>All places</button>
      <div class="d-top">
        ${glyph(p.cat)}
        <div class="d-title"><h2>${esc(p.label)}</h2><p class="d-meta"><b>${esc(CATS[p.cat].name)}</b> in ${esc(p.area)}</p></div>
      </div>
      <div class="d-tags"><span class="tag rank">Number ${p.rank}</span>${tags.join('')}</div>
      <div class="reveal">${steps}</div>
      <div class="d-actions">
        <button class="btn" id="goBtn"><svg viewBox="0 0 24 24"><circle cx="12" cy="10" r="3"/><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11Z"/></svg>Show on map</button>
        <button class="btn primary ${isDone(p) ? 'is-on' : ''}" id="doneBtn" aria-pressed="${isDone(p)}">${isDone(p) ? 'Not done yet' : 'Mark as done'}</button>
      </div>
      <div class="d-nav">
        <button id="prevBtn" ${idx <= 0 ? 'disabled' : ''}>Previous</button>
        <button id="nextBtn" ${idx < 0 || idx >= vis.length - 1 ? 'disabled' : ''}>Next</button>
      </div>`;
    vDetail.querySelector('#backBtn').onclick = closeDetail;
    vDetail.querySelector('#goBtn').onclick = () => { focusOn(p, true); if (!isDesk()) setSnap('peek') };
    vDetail.querySelector('#doneBtn').onclick = () => { S.done[p.id] ? delete S.done[p.id] : S.done[p.id] = Date.now(); save(); renderDetail(p); refreshPins(); tally() };
    vDetail.querySelectorAll('.step-btn:not([disabled])').forEach(b => b.onclick = () => { S.seen[p.id] = +b.dataset.step + 1; save(); renderDetail(p) });
    const pr = vDetail.querySelector('#prevBtn'), nx = vDetail.querySelector('#nextBtn');
    pr.onclick = () => open(vis[idx - 1].id, { fly: true }); nx.onclick = () => open(vis[idx + 1].id, { fly: true });
  };

  const focusOn = (p, animate) => {
    const z = Math.max(map.getZoom(), p.prec === 'area' ? 3 : 4);
    const target = map.project([p.y, p.x], z);
    const off = isDesk() ? L.point(-210, 0) : L.point(0, sheet.dataset.snap === 'peek' ? 60 : innerHeight * 0.22);
    map.flyTo(map.unproject(target.add(off), z), z, { animate, duration: animate ? .8 : 0 });
  };
  function open(id, { fly }) {
    const p = byId[id]; if (!p) return;
    const prev = selected; selected = id;
    if (prev && markers[prev]) markers[prev].setIcon(pinIcon(byId[prev]));
    refreshPins();
    vList.hidden = true; vDetail.hidden = false; body.scrollTop = 0;
    renderDetail(p);
    if (!isDesk() && sheet.dataset.snap === 'peek') setSnap('half');
    if (fly) focusOn(p, true);
    history.replaceState(null, '', '#' + id);
  }
  function closeDetail() {
    const prev = selected; selected = null;
    if (prev && markers[prev]) markers[prev].setIcon(pinIcon(byId[prev]));
    refreshPins();
    vDetail.hidden = true; vList.hidden = false; renderList();
    history.replaceState(null, '', location.pathname + location.search);
  }

  // filters
  const fBtn = document.getElementById('filterBtn'), fPanel = document.getElementById('filters');
  fBtn.onclick = () => { const on = fPanel.hidden; fPanel.hidden = !on; fBtn.setAttribute('aria-expanded', on) };
  const chips = document.getElementById('catChips');
  const renderChips = () => {
    chips.innerHTML = Object.entries(CATS).filter(([k]) => places.some(p => p.cat === k)).map(([k, c]) =>
      `<button class="chip" data-cat="${k}" aria-pressed="${S.cats[k]}">${glyph(k)}${c.plural} <small>${places.filter(p => p.cat === k).length}</small></button>`).join('');
    chips.querySelectorAll('.chip').forEach(b => b.onclick = () => { S.cats[b.dataset.cat] = !S.cats[b.dataset.cat]; save(); renderChips(); refreshAll() });
  };
  const hd = document.getElementById('hideDone'), fo = document.getElementById('finaleOnly');
  hd.checked = S.hideDone; fo.checked = S.finaleOnly;
  hd.onchange = () => { S.hideDone = hd.checked; save(); refreshAll() };
  fo.onchange = () => { S.finaleOnly = fo.checked; save(); refreshAll() };
  document.getElementById('resetBtn').onclick = () => { if (confirm('Clear everything you marked as done and every hint you opened?')) { S.done = {}; S.seen = {}; save(); refreshAll() } };
  document.getElementById('homeBtn').onclick = () => home(true);
  map.on('click', () => { if (!fPanel.hidden) { fPanel.hidden = true; fBtn.setAttribute('aria-expanded', false) } });

  function refreshAll() { refreshPins(); tally(); if (selected) renderDetail(byId[selected]); else renderList() }

  renderChips(); refreshAll();
  const h = location.hash.slice(1); if (h && byId[h]) open(h, { fly: true });
  addEventListener('keydown', e => { if (e.key === 'Escape') { if (!fPanel.hidden) { fPanel.hidden = true; fBtn.setAttribute('aria-expanded', false) } else if (selected) closeDetail() } });
})();
