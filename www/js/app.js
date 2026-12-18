(function () {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  const S = { img: null, d: { model: 'Sony ILCE-7M4', make: 'SONY', lens: 'FE 35mm F1.4 GM', focal: 35, f: 1.8, shutter: '1/250', iso: 100, date: '2026.11.02', author: '', title: '' }, tpl: TEMPLATES[0], o: { pad: 1, radius: .4, bg: '' }, brand: 'sony', cat: 'All', tab: 'info', set: store.get('set', { size: 2048, fmt: 'jpeg' }), logoImgs: {}, collage: { n: 4, ratio: 0.8, gap: 12, bg: '#ffffff', imgs: [] } };
  const toast = (m) => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 1800); };
  const loadImg = (src) => new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = j; i.src = src; });
  const fileImg = (f) => loadImg(URL.createObjectURL(f));

  // sample photo
  function sample(seed = 0) {
    const c = document.createElement('canvas'); c.width = 1600; c.height = 1067; const x = c.getContext('2d');
    const hue = [28, 205, 340, 150][seed % 4];
    let g = x.createLinearGradient(0, 0, 0, 1067); g.addColorStop(0, `hsl(${hue + 220},45%,22%)`); g.addColorStop(.55, `hsl(${hue},85%,58%)`); g.addColorStop(1, `hsl(${hue + 20},70%,30%)`); x.fillStyle = g; x.fillRect(0, 0, 1600, 1067);
    x.fillStyle = '#fff6d8'; x.beginPath(); x.arc(1000, 560, 90, 0, 7); x.fill();
    [['#2a1d3d', 640], ['#1b1330', 760]].forEach(([col, y], k) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, 1067); x.lineTo(0, y + 60); for (let i = 0; i <= 16; i++) x.lineTo(i * 100, y + Math.sin(i * 1.3 + k * 2 + seed) * 70 - k * 20); x.lineTo(1600, 1067); x.fill(); });
    return loadImg(c.toDataURL('image/jpeg', .9));
  }

  // logos
  async function setBrand(b) {
    S.brand = b; S.d.logos = null; if (!b) return;
    const B = BRANDS[b]; if (!B) return; const L = {};
    for (const [v, f] of Object.entries(B.files)) { try { L[v] = await loadImg('logos/' + f); } catch (e) {} }
    S.d.logos = L;
  }
  const guessBrand = (make) => { make = (make || '').toLowerCase(); return Object.keys(BRANDS).find(k => make.includes(k)) || ''; };

  // nav
  function view(v) {
    $$('.view').forEach(e => e.classList.toggle('on', e.id === 'v-' + v)); $$('.pill button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
    $('#title').textContent = { grid: 'Frames', edit: S.tpl.name, collage: 'Collage', me: 'Settings' }[v]; $('#btnExport').hidden = !(v === 'edit' || v === 'collage');
    S.view = v; if (v === 'edit') drawEdit(); if (v === 'collage') { collageUI(); drawCollage(); } if (v === 'me') meUI(); if (v === 'grid') renderGrid();
  }
  $$('.pill button').forEach(b => b.onclick = () => view(b.dataset.v));

  // grid
  $('#chips').innerHTML = CATS.map(c => `<button class="chip${c === 'All' ? ' on' : ''}" data-c="${c}">${c}</button>`).join('');
  $('#chips').onclick = (e) => { const b = e.target.closest('.chip'); if (!b) return; S.cat = b.dataset.c; $$('.chip').forEach(x => x.classList.toggle('on', x === b)); renderGrid(); };
  let gridTok = 0;
  async function renderGrid() {
    const tok = ++gridTok, m = $('#masonry'); m.innerHTML = '';
    const list = TEMPLATES.filter(t => S.cat === 'All' || t.cat === S.cat);
    const big = document.createElement('canvas');
    for (const t of list) {
      if (tok !== gridTok) return;
      drawTemplate(t, big, S.img, S.d, S.o, 0.34);
      const c = document.createElement('canvas'); c.width = big.width; c.height = big.height; c.getContext('2d').drawImage(big, 0, 0);
      const card = document.createElement('div'); card.className = 'card' + (t === S.tpl ? ' sel' : ''); card.append(c); card.insertAdjacentHTML('beforeend', `<span class="nm">${t.name}</span>`);
      card.onclick = () => { S.tpl = t; view('edit'); }; m.append(card);
      await new Promise(r => setTimeout(r, 0));
    }
  }

  // editor
  function drawEdit() { drawTemplate(S.tpl, $('#cv'), S.img, S.d, S.o, 0.6); $('#title').textContent = S.tpl.name; }
  const fld = (k, l, ph = '') => `<div><label>${l}</label><input data-k="${k}" value="${S.d[k] ?? ''}" placeholder="${ph}"></div>`;
  function editUI() {
    const p = $('#ep'); $$('#etabs button').forEach(b => b.classList.toggle('on', b.dataset.t === S.tab));
    if (S.tab === 'info') p.innerHTML = `<div class="fld">${fld('title', 'Title')}${fld('author', 'Photographer')}${fld('model', 'Camera')}${fld('lens', 'Lens')}${fld('focal', 'Focal mm')}${fld('f', 'Aperture f/')}${fld('shutter', 'Shutter')}${fld('iso', 'ISO')}<div class="full">${''}</div>${fld('date', 'Date')}</div>`;
    if (S.tab === 'style') p.innerHTML = `<div class="lbl">Template</div><div class="row">${TEMPLATES.map(t => `<button class="opt${t === S.tpl ? ' on' : ''}" data-tp="${t.id}">${t.name}</button>`).join('')}</div>
      <div class="lbl">Padding</div><input type="range" id="rp" min=".3" max="2" step=".05" value="${S.o.pad}"><div class="lbl">Corners</div><input type="range" id="rr" min="0" max="1" step=".05" value="${S.o.radius}">
      <div class="lbl">Background</div><div class="row">${[['Auto', ''], ['White', '#ffffff'], ['Cream', '#f1eee8'], ['Black', '#0d0d0d'], ['Sand', '#d9c9ae']].map(([n, v]) => `<button class="opt${S.o.bg === v ? ' on' : ''}" data-bg="${v}">${n}</button>`).join('')}</div>`;
    if (S.tab === 'logo') p.innerHTML = `<div class="lbl">Brand logo</div><div class="logos"><button data-b="" class="${S.brand ? '' : 'on'}">None</button>${Object.entries(BRANDS).map(([k, B]) => { const f = B.files.black || B.files.color || B.files.white; return `<button data-b="${k}" class="${S.brand === k ? 'on' : ''}"><img src="logos/${f}" alt="${B.name}"></button>`; }).join('')}</div>`;
    if (S.tab === 'export') p.innerHTML = exportUI();
  }
  const exportUI = () => `<div class="lbl">Size</div><div class="row">${[[1080, 'Social 1080'], [2048, '2K'], [3840, '4K']].map(([v, n]) => `<button class="opt${S.set.size === v ? ' on' : ''}" data-sz="${v}">${n}</button>`).join('')}</div>
    <div class="lbl">Format</div><div class="row">${[['jpeg', 'JPEG'], ['png', 'PNG']].map(([v, n]) => `<button class="opt${S.set.fmt === v ? ' on' : ''}" data-fm="${v}">${n}</button>`).join('')}</div><div class="lbl"></div><button class="btn dark" id="goExp" style="width:100%">Save / Share</button>`;
  $('#etabs').onclick = (e) => { const b = e.target.closest('button'); if (b) { S.tab = b.dataset.t; editUI(); } };
  $('#ep').addEventListener('input', (e) => { const k = e.target.dataset.k; if (k) { S.d[k] = e.target.value; drawEdit(); } if (e.target.id === 'rp') { S.o.pad = +e.target.value; drawEdit(); } if (e.target.id === 'rr') { S.o.radius = +e.target.value; drawEdit(); } });
  $('#ep').addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return; const D = b.dataset;
    if (D.tp) { S.tpl = TEMPLATES.find(t => t.id === D.tp); drawEdit(); editUI(); }
    if (D.bg !== undefined) { S.o.bg = D.bg; drawEdit(); editUI(); }
    if (D.b !== undefined) { await setBrand(D.b); drawEdit(); editUI(); }
    if (D.sz) { S.set.size = +D.sz; store.set('set', S.set); editUI(); }
    if (D.fm) { S.set.fmt = D.fm; store.set('set', S.set); editUI(); }
    if (b.id === 'goExp') doExport();
  });

  // export
  async function save(cv, name) {
    const mime = S.set.fmt === 'png' ? 'image/png' : 'image/jpeg', ext = S.set.fmt === 'png' ? 'png' : 'jpg';
    const blob = await new Promise(r => cv.toBlob(r, mime, .93)); const fn = `${name}-${Date.now()}.${ext}`;
    const P = window.Capacitor && Capacitor.Plugins;
    if (P && P.Filesystem && P.Share && Capacitor.isNativePlatform && Capacitor.isNativePlatform()) {
      try {
        const b64 = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result.split(',')[1]); fr.readAsDataURL(blob); });
        const w = await P.Filesystem.writeFile({ path: fn, data: b64, directory: 'CACHE' }); await P.Share.share({ title: 'Frames by Ompha', url: w.uri }); return;
      } catch (e) { toast('Share cancelled'); return; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fn; a.click(); toast('Saved');
  }
  async function doExport() {
    const cv = document.createElement('canvas'); toast('Rendering…');
    if (S.view === 'collage') { drawCollage(cv, S.set.size / 1600); return save(cv, 'collage'); }
    drawTemplate(S.tpl, cv, S.img, S.d, S.o, Math.max(.4, S.set.size / 1600)); save(cv, 'frame');
  }
  $('#btnExport').onclick = doExport;

  // pick photo
  $('#fab').onclick = () => (S.view === 'collage' ? $('#files') : $('#file')).click();
  $('#file').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return; const ex = await readExif(f); S.img = await fileImg(f);
    S.d = Object.assign({ title: '', author: S.d.author }, { make: ex.make || '', model: ex.model || '', lens: ex.lens || '', focal: ex.focal35 && !ex.focal ? ex.focal35 : ex.focal || '', f: ex.f || '', shutter: ex.shutter || '', iso: ex.iso || '', date: ex.date || '' });
    await setBrand(guessBrand(ex.make)); e.target.value = ''; toast(ex.model ? 'EXIF loaded' : 'No EXIF found — edit in Info');
    if (S.view === 'grid') renderGrid(); else { editUI(); drawEdit(); }
    if (S.view === 'grid') { S.tab = 'info'; }
  };
  $('#files').onchange = async (e) => { const fs = [...e.target.files]; if (!fs.length) return; S.collage.imgs = await Promise.all(fs.map(fileImg)); S.collage.n = Math.min(Math.max(S.collage.n, 2), 9); e.target.value = ''; collageUI(); drawCollage(); };

  // collage
  const LAY = { 2: [2, 1], 3: [3, 1], 4: [2, 2], 6: [2, 3], 9: [3, 3], strip: [1, 4] };
  function drawCollage(cv, scale) {
    cv = cv || $('#cvc'); const C = S.collage, s = scale || 0.6, W = 1600 * s, H = W / C.ratio, g = C.gap * s, strip = C.n === 'strip';
    cv.width = Math.round(W); cv.height = Math.round(H); const c = cv.getContext('2d'); c.fillStyle = strip ? '#0b0b0b' : C.bg; c.fillRect(0, 0, W, H);
    const [cols, rows] = LAY[C.n], m = strip ? 70 * s : g, gx = strip ? 18 * s : g;
    const cw = (W - m * 2 - gx * (cols - 1)) / cols, ch = (H - m * 2 - gx * (rows - 1)) / rows;
    for (let i = 0; i < cols * rows; i++) {
      const im = C.imgs.length ? C.imgs[i % C.imgs.length] : null, x = m + (i % cols) * (cw + gx), y = m + Math.floor(i / cols) * (ch + gx);
      if (!im) { c.fillStyle = '#ece9e3'; c.fillRect(x, y, cw, ch); continue; }
      const k = Math.max(cw / im.width, ch / im.height), sw = cw / k, sh = ch / k; c.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, x, y, cw, ch);
    }
    if (strip) { c.fillStyle = '#e9e2d0'; for (let y = 10 * s; y < H; y += 44 * s) { c.fillRect(18 * s, y, 22 * s, 24 * s); c.fillRect(W - 40 * s, y, 22 * s, 24 * s); } }
  }
  function collageUI() {
    const C = S.collage; $('#cp').innerHTML = `<div class="lbl">Layout</div><div class="row">${Object.keys(LAY).map(n => `<button class="opt${String(C.n) === n ? ' on' : ''}" data-n="${n}">${n === 'strip' ? '35mm strip' : n + ' photos'}</button>`).join('')}</div>
    <div class="lbl">Frame ratio</div><div class="row">${[[.8, '4:5'], [1, '1:1'], [1.5, '3:2'], [.5625, '9:16'], [.75, '3:4']].map(([v, n]) => `<button class="opt${C.ratio === v ? ' on' : ''}" data-r="${v}">${n}</button>`).join('')}</div>
    <div class="lbl">Spacing</div><input type="range" id="cg" min="0" max="60" value="${C.gap}"><div class="lbl">Background</div><div class="row">${[['#ffffff', 'White'], ['#0d0d0d', 'Black'], ['#f1eee8', 'Cream']].map(([v, n]) => `<button class="opt${C.bg === v ? ' on' : ''}" data-cb="${v}">${n}</button>`).join('')}</div>
    <div class="lbl">Photos: ${C.imgs.length || 'none'} — tap the camera button to add</div>${exportUI()}`;
  }
  $('#cp').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const D = b.dataset, C = S.collage;
    if (D.n) C.n = D.n === 'strip' ? 'strip' : +D.n; if (D.r) C.ratio = +D.r; if (D.cb) C.bg = D.cb;
    if (D.sz) { S.set.size = +D.sz; store.set('set', S.set); } if (D.fm) { S.set.fmt = D.fm; store.set('set', S.set); }
    if (b.id === 'goExp') return doExport(); collageUI(); drawCollage(); });
  $('#cp').addEventListener('input', (e) => { if (e.target.id === 'cg') { S.collage.gap = +e.target.value; drawCollage(); } });

  // settings
  function meUI() {
    $('#mp').innerHTML = `<div class="lbl" style="margin-top:0">Your details</div><div class="fld"><div class="full"><label>Photographer name (used on frames)</label><input id="an" value="${S.d.author || ''}" placeholder="e.g. Ompha"></div></div>
    <div class="lbl">Export defaults</div>${exportUI().replace(/<div class="lbl"><\/div><button[^]*$/, '')}
    <div class="about"><img src="img/ompha-logo-black-on-white.png" alt=""><p><b>Frames by Ompha</b><br>v1.0.0 · photos never leave your device.</p></div>`;
  }
  $('#mp').addEventListener('input', (e) => { if (e.target.id === 'an') { S.d.author = e.target.value; store.set('author', e.target.value); } });
  $('#mp').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.sz) S.set.size = +b.dataset.sz; if (b.dataset.fm) S.set.fmt = b.dataset.fm; store.set('set', S.set); meUI(); });

  // boot
  (async () => { S.d.author = store.get('author', ''); S.img = await sample(0); await setBrand('sony'); S.collage.imgs = await Promise.all([0, 1, 2, 3].map(sample)); editUI(); view('grid'); })();
})();
