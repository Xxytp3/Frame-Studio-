(function () {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  const toast = (m) => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 1900); };
  const loadImg = (src) => new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = j; i.src = src; });
  const uid = () => Math.random().toString(36).slice(2, 9);
  const MAXP = 10;
  const RATIOS = { orig: 0, '1:1': 1, '4:5': .8, '3:4': .75, '3:2': 1.5, '2:3': 2 / 3, '16:9': 16 / 9, '9:16': 9 / 16 };
  const CANV = { auto: 0, '1:1': 1, '4:5': .8, '3:4': .75, '9:16': 9 / 16, '16:9': 16 / 9 };
  const FONTS = { Sans: 'Inter, system-ui, Roboto, Arial, sans-serif', Serif: 'Georgia, "Times New Roman", serif', Mono: '"Courier New", monospace', Bold: 'Impact, "Arial Narrow", sans-serif', Script: '"Brush Script MT", "Segoe Script", cursive' };
  const S = { photos: [], i: 0, samp: null, cat: 'All', tplCat: 'All', tab: 'tpl', sel: null, view: 'grid', defTpl: 'classic', goEdit: false,
    set: Object.assign({ size: 2048, fmt: 'jpeg', q: .93 }, store.get('set', {})), author: store.get('author', ''),
    batchSel: { tpl: 1, ratio: 1, style: 1, text: 1, info: 1, logo: 1 }, logoCache: {}, collage: { n: 4, ratio: 0.8, gap: 12, bg: '#ffffff', imgs: [] } };
  const cur = () => S.photos[S.i] || null;
  const tplById = (id) => TEMPLATES.find(t => t.id === id) || TEMPLATES[0];

  /* ---------- photo model ---------- */
  const defD = () => ({ model: 'Sony ILCE-7M4', make: 'SONY', lens: 'FE 35mm F1.4 GM', focal: 35, f: 1.8, shutter: '1/250', iso: 100, date: '2026.11.02', author: S.author, title: '' });
  function mk(img, d, base) {
    const p = { id: uid(), img, d, tplId: S.defTpl, o: { pad: 1, radius: .4, bg: '', ratio: 'orig', cx: .5, cy: .5, canvas: 'auto', fill: 'match' }, show: { model: 1, lens: 1, specs: 1, date: 1, logo: 1, author: 1 }, texts: [], brand: '', logos: null };
    if (base) { p.tplId = base.tplId; p.o = { ...base.o }; p.show = { ...base.show }; }
    const t = document.createElement('canvas'); const k = 120 / Math.max(img.width, img.height); t.width = Math.round(img.width * k); t.height = Math.round(img.height * k); t.getContext('2d').drawImage(img, 0, 0, t.width, t.height); p.thumb = t.toDataURL('image/jpeg', .7);
    return p;
  }
  function sample(seed = 0) {
    const c = document.createElement('canvas'); c.width = 1600; c.height = 1067; const x = c.getContext('2d'), hue = [28, 205, 340, 150][seed % 4];
    let g = x.createLinearGradient(0, 0, 0, 1067); g.addColorStop(0, `hsl(${hue + 220},45%,22%)`); g.addColorStop(.55, `hsl(${hue},85%,58%)`); g.addColorStop(1, `hsl(${hue + 20},70%,30%)`); x.fillStyle = g; x.fillRect(0, 0, 1600, 1067);
    x.fillStyle = '#fff6d8'; x.beginPath(); x.arc(1000, 560, 90, 0, 7); x.fill();
    [['#2a1d3d', 640], ['#1b1330', 760]].forEach(([col, y], k) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, 1067); x.lineTo(0, y + 60); for (let i = 0; i <= 16; i++) x.lineTo(i * 100, y + Math.sin(i * 1.3 + k * 2 + seed) * 70 - k * 20); x.lineTo(1600, 1067); x.fill(); });
    return loadImg(c.toDataURL('image/jpeg', .9));
  }
  async function fileImg(f) {
    const u = URL.createObjectURL(f), i = await loadImg(u), m = Math.max(i.width, i.height); if (m <= 3200) return i;
    const k = 3200 / m, c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); return c;
  }
  async function setBrand(p, b) {
    p.brand = b; p.logos = null; if (!b || !BRANDS[b]) return;
    if (!S.logoCache[b]) { const L = {}; for (const [v, f] of Object.entries(BRANDS[b].files)) { try { L[v] = await loadImg('logos/' + f); } catch (e) {} } S.logoCache[b] = L; }
    p.logos = S.logoCache[b];
  }
  const guessBrand = (make) => { make = (make || '').toLowerCase(); return Object.keys(BRANDS).find(k => make.includes(k)) || ''; };

  /* ---------- render pipeline ---------- */
  function cropped(p) {
    const r = RATIOS[p.o.ratio]; if (!r) return p.img; const key = p.o.ratio + '|' + p.o.cx + '|' + p.o.cy; if (p._ck === key) return p._cc;
    const iw = p.img.width, ih = p.img.height; let cw = iw, ch = iw / r; if (ch > ih) { ch = ih; cw = ih * r; }
    const k = Math.min(1, 2600 / Math.max(cw, ch)), c = document.createElement('canvas'); c.width = Math.round(cw * k); c.height = Math.round(ch * k);
    c.getContext('2d').drawImage(p.img, (iw - cw) * p.o.cx, (ih - ch) * p.o.cy, cw, ch, 0, 0, c.width, c.height); p._ck = key; p._cc = c; return c;
  }
  function infoD(p) {
    const d = Object.assign({}, p.d, { logos: p.logos }), s = p.show;
    if (!s.model) { d.model = ''; d.make = ''; d.nocam = true; } if (!s.lens) d.lens = ''; if (!s.specs) d.focal = d.f = d.shutter = d.iso = ''; if (!s.date) d.date = ''; if (!s.author) d.author = ''; if (!s.logo) d.logos = null; return d;
  }
  function textBox(c, t, w, h) {
    const px = t.size / 1000 * w; c.font = `${t.bold ? 800 : 500} ${px}px ${FONTS[t.font] || FONTS.Sans}`; if ('letterSpacing' in c) c.letterSpacing = (t.sp || 0) / 1000 * w + 'px';
    const lines = String(t.text).split('\n'), bw = Math.max(...lines.map(l => c.measureText(l).width), px * .5), bh = lines.length * px * 1.2;
    return { px, lines, bw, bh, x0: (t.x * w - bw / 2) / w, y0: (t.y * h - bh / 2) / h, x1: (t.x * w + bw / 2) / w, y1: (t.y * h + bh / 2) / h };
  }
  function drawTexts(p, cv, sel) {
    const c = cv.getContext('2d'), w = cv.width, h = cv.height;
    p.texts.forEach(t => {
      c.save(); const b = textBox(c, t, w, h); t._box = b; c.fillStyle = t.color; c.textAlign = 'center'; c.textBaseline = 'middle';
      if (t.shadow) { c.shadowColor = '#0009'; c.shadowBlur = b.px * .25; c.shadowOffsetY = b.px * .06; }
      b.lines.forEach((l, i) => c.fillText(l, t.x * w, t.y * h - b.bh / 2 + b.px * 1.2 * (i + .5)));
      c.restore();
      if (sel && t.id === sel) { c.save(); c.strokeStyle = '#2a7fff'; c.lineWidth = Math.max(2, w / 400); c.setLineDash([w / 100, w / 160]); c.strokeRect(b.x0 * w - 10, b.y0 * h - 6, b.bw + 20, b.bh + 12); c.restore(); }
    });
  }
  function render(p, cv, scale, o = {}) {
    const src = cropped(p), d = infoD(p), t = o.tpl || tplById(p.tplId), cr = o.noCanvas ? 0 : CANV[p.o.canvas] || 0;
    if (!cr) drawTemplate(t, cv, src, d, p.o, scale);
    else {
      const tmp = document.createElement('canvas'); drawTemplate(t, tmp, src, d, p.o, scale);
      const ow = Math.round(1600 * scale), oh = Math.round(ow / cr); cv.width = ow; cv.height = oh; const c = cv.getContext('2d'), f = p.o.fill;
      if (f === 'blur') { c.filter = `blur(${40 * scale}px)`; const k = Math.max(ow / tmp.width, oh / tmp.height) * 1.2; c.drawImage(tmp, (ow - tmp.width * k) / 2, (oh - tmp.height * k) / 2, tmp.width * k, tmp.height * k); c.filter = 'none'; c.fillStyle = '#0002'; c.fillRect(0, 0, ow, oh); }
      else { c.fillStyle = f === 'white' ? '#fff' : f === 'black' ? '#000' : (() => { const q = tmp.getContext('2d').getImageData(3, 3, 1, 1).data; return `rgb(${q[0]},${q[1]},${q[2]})`; })(); c.fillRect(0, 0, ow, oh); }
      const k = Math.min(ow / tmp.width, oh / tmp.height); c.drawImage(tmp, (ow - tmp.width * k) / 2, (oh - tmp.height * k) / 2, tmp.width * k, tmp.height * k);
    }
    if (!o.noText) drawTexts(p, cv, o.sel);
  }

  /* ---------- aura ---------- */
  function pastel(s) { const m = s.match(/\d+/g).map(Number); return `rgb(${m.map(v => Math.round(v * .8 + 255 * .2))})`; }
  function aura() { const p = cur() || S.samp; if (!p) return; try { const pal = TK.palette(p.img, 3); ['--c1', '--c2', '--c3'].forEach((v, i) => $('#app').style.setProperty(v, pastel(pal[i]))); } catch (e) {} }

  /* ---------- nav ---------- */
  function view(v) {
    S.view = v; $$('.view').forEach(e => e.classList.toggle('on', e.id === 'v-' + v)); $$('.pill button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
    $('#aura').classList.toggle('on', v === 'grid');
    $('#title').textContent = { grid: 'Frames', edit: cur() ? tplById(cur().tplId).name : 'Edit', collage: 'Collage', me: 'Settings' }[v];
    $('#btnExport').hidden = !((v === 'edit' && cur()) || v === 'collage');
    if (v === 'edit') refreshEdit(); if (v === 'collage') { collageUI(); drawCollage(); } if (v === 'me') meUI(); if (v === 'grid') { aura(); renderGrid(); }
  }
  $$('.pill button').forEach(b => b.onclick = () => view(b.dataset.v));
  const badge = () => { const n = $('#fabn'); n.hidden = !S.photos.length; n.textContent = S.photos.length; };

  /* ---------- grid ---------- */
  $('#chips').innerHTML = CATS.map(c => `<button class="chip${c === 'All' ? ' on' : ''}" data-c="${c}">${c}</button>`).join('');
  $('#chips').onclick = (e) => { const b = e.target.closest('.chip'); if (!b) return; S.cat = b.dataset.c; $$('.chip').forEach(x => x.classList.toggle('on', x === b)); renderGrid(); };
  let gridTok = 0;
  async function renderGrid() {
    const tok = ++gridTok, m = $('#masonry'); m.innerHTML = ''; const pv = cur() || S.samp;
    if (S.cat === 'My Frames') { const n = document.createElement('div'); n.className = 'card new'; n.textContent = '+ New frame'; n.onclick = () => openBuilder(); m.append(n); }
    const list = TEMPLATES.filter(t => S.cat === 'All' || t.cat === S.cat);
    for (const t of list) {
      if (tok !== gridTok) return;
      const c = document.createElement('canvas'); render(pv, c, .3, { tpl: t, noCanvas: true, noText: true });
      const card = document.createElement('div'); card.className = 'card' + (t.id === (cur() ? cur().tplId : S.defTpl) ? ' sel' : ''); card.append(c); card.insertAdjacentHTML('beforeend', `<span class="nm">${t.name}</span>${t.custom ? '<span class="ed">✎</span>' : ''}`);
      card.onclick = (e) => { if (e.target.classList.contains('ed')) return openBuilder(t.g); pickTpl(t.id); };
      m.append(card); await new Promise(r => setTimeout(r, 0));
    }
  }
  function pickTpl(id) {
    S.defTpl = id; const p = cur();
    if (!p) { toast('Pick photos first'); S.goEdit = true; $('#file').click(); return; }
    p.tplId = id; view('edit');
  }

  /* ---------- editor ---------- */
  const cv = $('#cv');
  function refreshEdit() {
    const p = cur(); $('#editEmpty').hidden = !!p; $('#editBody').hidden = !p; $('#btnExport').hidden = !p; if (!p) return;
    thumbs(); drawEdit(); editUI();
  }
  function drawEdit() { const p = cur(); if (!p) return; render(p, cv, .6, { sel: S.sel }); $('#title').textContent = tplById(p.tplId).name; $('#cnt').textContent = `${S.i + 1} / ${S.photos.length}`; $('#prev').hidden = $('#next').hidden = S.photos.length < 2; }
  function thumbs() {
    $('#thumbs').innerHTML = S.photos.map((p, i) => `<div class="th${i === S.i ? ' on' : ''}" data-i="${i}"><img src="${p.thumb}">${i === S.i ? '<b data-x="1">×</b>' : ''}</div>`).join('') + (S.photos.length < MAXP ? '<button class="add" id="thAdd">+</button>' : '');
  }
  $('#thumbs').onclick = (e) => {
    if (e.target.id === 'thAdd') return $('#file').click(); const th = e.target.closest('.th'); if (!th) return;
    if (e.target.dataset.x) { S.photos.splice(S.i, 1); S.i = Math.min(S.i, S.photos.length - 1); S.sel = null; badge(); return refreshEdit(); }
    S.i = +th.dataset.i; S.sel = null; refreshEdit();
  };
  function go(dir) {
    const n = S.photos.length; if (n < 2) return; cv.style.transform = `translateX(${-dir * 60}px)`; cv.style.opacity = 0;
    setTimeout(() => { S.i = (S.i + dir + n) % n; S.sel = null; cv.style.transition = 'none'; cv.style.transform = `translateX(${dir * 60}px)`; refreshEdit(); requestAnimationFrame(() => requestAnimationFrame(() => { cv.style.transition = ''; cv.style.transform = ''; cv.style.opacity = 1; })); }, 160);
  }
  $('#prev').onclick = () => go(-1); $('#next').onclick = () => go(1);
  let drag = null;
  const pos = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }; };
  cv.addEventListener('pointerdown', (e) => {
    const p = cur(); if (!p) return; cv.setPointerCapture(e.pointerId); const pt = pos(e);
    const hit = [...p.texts].reverse().find(t => t._box && pt.x >= t._box.x0 - .02 && pt.x <= t._box.x1 + .02 && pt.y >= t._box.y0 - .02 && pt.y <= t._box.y1 + .02);
    if (hit) { S.sel = hit.id; drag = { m: 't', t: hit, ox: pt.x - hit.x, oy: pt.y - hit.y }; drawEdit(); if (S.tab === 'text') editUI(); }
    else drag = { m: 's', x: e.clientX, y: e.clientY, dx: 0 };
  });
  cv.addEventListener('pointermove', (e) => {
    if (!drag) return; if (drag.m === 't') { const pt = pos(e); drag.t.x = Math.min(1, Math.max(0, pt.x - drag.ox)); drag.t.y = Math.min(1, Math.max(0, pt.y - drag.oy)); drawEdit(); }
    else { drag.dx = e.clientX - drag.x; cv.style.transition = 'none'; cv.style.transform = `translateX(${drag.dx * .5}px)`; }
  });
  const endDrag = (e) => {
    if (!drag) return; const d = drag; drag = null;
    if (d.m === 's') { cv.style.transition = ''; cv.style.transform = ''; if (Math.abs(d.dx) > 70) go(d.dx < 0 ? 1 : -1); else if (Math.abs(d.dx) < 6 && S.sel) { S.sel = null; drawEdit(); if (S.tab === 'text') editUI(); } }
  };
  cv.addEventListener('pointerup', endDrag); cv.addEventListener('pointercancel', endDrag);

  const fld = (p, k, l) => `<div><label>${l}</label><input data-k="${k}" value="${String(p.d[k] ?? '').replace(/"/g, '&quot;')}"></div>`;
  const tg = (k, l, on, attr) => `<button class="tg${on ? ' on' : ''}" ${attr}="${k}"><span>${l}</span><i></i></button>`;
  const rowOpts = (arr, cur_, attr) => `<div class="row">${arr.map(([v, n]) => `<button class="opt${String(cur_) === String(v) ? ' on' : ''}" ${attr}="${v}">${n}</button>`).join('')}</div>`;
  const exportUI = () => `<div class="lbl">Size (width)</div>${rowOpts([[1080, 'Social 1080'], [2048, '2K'], [3840, '4K']], S.set.size, 'data-sz')}<div class="lbl">Format</div>${rowOpts([['jpeg', 'JPEG'], ['png', 'PNG']], S.set.fmt, 'data-fm')}<div class="lbl">Quality</div><input type="range" id="eq" min=".6" max="1" step=".01" value="${S.set.q}">`;
  function editUI() {
    const p = cur(), el = $('#ep'); if (!p) return; $$('#etabs button').forEach(b => b.classList.toggle('on', b.dataset.t === S.tab)); const T = S.tab;
    if (T === 'tpl') el.innerHTML = `<div class="row" style="margin-bottom:10px">${CATS.map(c => `<button class="opt${S.tplCat === c ? ' on' : ''}" data-tc="${c}">${c}</button>`).join('')}</div><div class="row">${TEMPLATES.filter(t => S.tplCat === 'All' || t.cat === S.tplCat).map(t => `<button class="opt${t.id === p.tplId ? ' on' : ''}" data-tp="${t.id}">${t.name}</button>`).join('')}</div><div class="lbl"></div><button class="btn dark" data-newframe="1" style="width:100%">+ Create my own frame</button>`;
    if (T === 'info') el.innerHTML = `<div class="fld">${fld(p, 'title', 'Title')}${fld(p, 'author', 'Photographer')}${fld(p, 'model', 'Camera')}${fld(p, 'lens', 'Lens')}${fld(p, 'focal', 'Focal mm')}${fld(p, 'f', 'Aperture f/')}${fld(p, 'shutter', 'Shutter')}${fld(p, 'iso', 'ISO')}${fld(p, 'date', 'Date')}</div><div class="lbl">Show on frame</div>${[['model', 'Camera name'], ['lens', 'Lens'], ['specs', 'Focal / aperture / shutter / ISO'], ['date', 'Date'], ['author', 'Photographer'], ['logo', 'Brand logo']].map(([k, l]) => tg(k, l, p.show[k], 'data-sh')).join('')}`;
    if (T === 'text') {
      const t = p.texts.find(x => x.id === S.sel);
      el.innerHTML = `<button class="btn dark" data-tadd="1" style="width:100%">+ Add text</button><div class="lbl">Layers — drag text on the photo to move</div>${p.texts.map(x => `<div class="tl${x.id === S.sel ? ' on' : ''}" data-tsel="${x.id}"><span>${x.text.replace(/</g, '&lt;') || '(empty)'}</span><button data-tdel="${x.id}">✕</button></div>`).join('') || '<div class="empty" style="padding:12px">No text yet</div>'}` +
        (t ? `<div class="lbl">Edit</div><textarea id="tx_text" rows="2">${t.text.replace(/</g, '&lt;')}</textarea><div class="lbl">Size</div><input type="range" id="tx_size" min="15" max="220" value="${t.size}"><div class="lbl">Spacing</div><input type="range" id="tx_sp" min="0" max="30" value="${t.sp || 0}"><div class="lbl">Font</div>${rowOpts(Object.keys(FONTS).map(k => [k, k]), t.font, 'data-tf')}<div class="crow"><input type="color" id="tx_col" value="${t.color}"><span>Colour</span></div><div style="margin-top:10px">${tg('bold', 'Bold', t.bold, 'data-tb')}${tg('shadow', 'Shadow', t.shadow, 'data-tb')}</div><div class="lbl">Position</div>${rowOpts([['.1', 'Top'], ['.5', 'Middle'], ['.9', 'Bottom']], '', 'data-tpos')}` : '');
    }
    if (T === 'ratio') el.innerHTML = `<div class="lbl">Crop photo</div>${rowOpts([['orig', 'Original'], ...Object.keys(RATIOS).slice(1).map(k => [k, k])], p.o.ratio, 'data-rt')}${p.o.ratio !== 'orig' ? `<div class="lbl">Crop position</div><label class="lab">Left ↔ Right</label><input type="range" id="rcx" min="0" max="1" step=".01" value="${p.o.cx}"><label class="lab">Top ↕ Bottom</label><input type="range" id="rcy" min="0" max="1" step=".01" value="${p.o.cy}">` : ''}<div class="lbl">Final canvas ratio</div>${rowOpts(Object.keys(CANV).map(k => [k, k === 'auto' ? 'Auto' : k]), p.o.canvas, 'data-cv')}${p.o.canvas !== 'auto' ? `<div class="lbl">Fill</div>${rowOpts([['match', 'Match frame'], ['blur', 'Blur'], ['white', 'White'], ['black', 'Black']], p.o.fill, 'data-fl')}` : ''}`;
    if (T === 'style') el.innerHTML = `<div class="lbl">Padding</div><input type="range" id="rp" min=".3" max="2" step=".05" value="${p.o.pad}"><div class="lbl">Corners</div><input type="range" id="rr" min="0" max="1" step=".05" value="${p.o.radius}"><div class="lbl">Background</div>${rowOpts([['', 'Auto'], ['#ffffff', 'White'], ['#f1eee8', 'Cream'], ['#0d0d0d', 'Black'], ['#d9c9ae', 'Sand']], p.o.bg, 'data-bg')}<div class="crow"><input type="color" id="bgc" value="${p.o.bg || '#ffffff'}"><span>Custom colour</span></div>`;
    if (T === 'logo') el.innerHTML = `<div class="lbl">Brand logo</div><div class="logos"><button data-b="" class="${p.brand ? '' : 'on'}">None</button>${Object.entries(BRANDS).map(([k, B]) => { const f = B.files.black || B.files.color || B.files.white; return `<button data-b="${k}" class="${p.brand === k ? 'on' : ''}"><img src="logos/${f}" alt="${B.name}"></button>`; }).join('')}</div>`;
    if (T === 'batch') el.innerHTML = `<div class="lbl" style="margin-top:4px">Copy from this photo to all others</div>${[['tpl', 'Frame template'], ['ratio', 'Ratio, crop & canvas'], ['style', 'Padding, corners, background'], ['text', 'Text layers & positions'], ['info', 'Info toggles'], ['logo', 'Logo']].map(([k, l]) => tg(k, l, S.batchSel[k], 'data-bs')).join('')}<div class="lbl"></div><button class="btn dark" data-apply="1" style="width:100%">Apply to all ${S.photos.length - 1 || ''} other photos</button>`;
    if (T === 'export') el.innerHTML = exportUI() + `<div class="lbl"></div><button class="btn dark" data-go="1" style="width:100%;margin-bottom:8px">Save / Share this photo</button><button class="btn" data-goall="1" style="width:100%">Export all ${S.photos.length} photos</button>`;
  }
  $('#etabs').onclick = (e) => { const b = e.target.closest('button'); if (b) { S.tab = b.dataset.t; editUI(); } };
  function batchApply() {
    const src = cur(), B = S.batchSel; if (!src || S.photos.length < 2) return toast('Add more photos first');
    S.photos.forEach(p => {
      if (p === src) return; if (B.tpl) p.tplId = src.tplId; if (B.ratio) ['ratio', 'cx', 'cy', 'canvas', 'fill'].forEach(k => p.o[k] = src.o[k]); if (B.style) ['pad', 'radius', 'bg'].forEach(k => p.o[k] = src.o[k]);
      if (B.text) p.texts = src.texts.map(t => ({ ...t, id: uid(), _box: null })); if (B.info) p.show = { ...src.show }; if (B.logo) { p.brand = src.brand; p.logos = src.logos; }
    });
    toast(`Applied to ${S.photos.length - 1} photos`);
  }
  $('#batchBtn').onclick = batchApply; $('#expAll').onclick = () => exportAll(); $('#emptyPick').onclick = () => $('#file').click();
  const setT = (f) => { const t = cur().texts.find(x => x.id === S.sel); if (t) { f(t); drawEdit(); } };
  $('#ep').addEventListener('input', (e) => {
    const p = cur(), id = e.target.id, k = e.target.dataset.k; if (!p) return;
    if (k) { p.d[k] = e.target.value; drawEdit(); }
    if (id === 'rp') { p.o.pad = +e.target.value; drawEdit(); } if (id === 'rr') { p.o.radius = +e.target.value; drawEdit(); } if (id === 'bgc') { p.o.bg = e.target.value; drawEdit(); }
    if (id === 'rcx') { p.o.cx = +e.target.value; drawEdit(); } if (id === 'rcy') { p.o.cy = +e.target.value; drawEdit(); }
    if (id === 'tx_text') setT(t => { t.text = e.target.value; }); if (id === 'tx_size') setT(t => { t.size = +e.target.value; }); if (id === 'tx_sp') setT(t => { t.sp = +e.target.value; }); if (id === 'tx_col') setT(t => { t.color = e.target.value; });
    if (id === 'eq') { S.set.q = +e.target.value; store.set('set', S.set); }
  });
  $('#ep').addEventListener('click', async (e) => {
    const p = cur(), b = e.target.closest('button,.tl'); if (!b || !p) return; const D = b.dataset;
    if (D.tdel) { e.stopPropagation(); p.texts = p.texts.filter(t => t.id !== D.tdel); if (S.sel === D.tdel) S.sel = null; drawEdit(); return editUI(); }
    if (D.tsel) { S.sel = D.tsel; drawEdit(); return editUI(); }
    if (D.tadd !== undefined) { const t = { id: uid(), text: 'Your text', x: .5, y: .5, size: 60, color: '#ffffff', font: 'Sans', bold: 1, shadow: 1, sp: 0 }; p.texts.push(t); S.sel = t.id; drawEdit(); return editUI(); }
    if (D.tf) { setT(t => { t.font = D.tf; }); return editUI(); } if (D.tpos) { setT(t => { t.y = +D.tpos; t.x = .5; }); return; }
    if (D.tb) { setT(t => { t[D.tb] = t[D.tb] ? 0 : 1; }); return editUI(); }
    if (D.tc) { S.tplCat = D.tc; return editUI(); } if (D.tp) { p.tplId = D.tp; S.defTpl = D.tp; drawEdit(); return editUI(); }
    if (D.newframe) return openBuilder();
    if (D.sh) { p.show[D.sh] = p.show[D.sh] ? 0 : 1; drawEdit(); return editUI(); } if (D.bs) { S.batchSel[D.bs] = S.batchSel[D.bs] ? 0 : 1; return editUI(); } if (D.apply) return batchApply();
    if (D.rt) { p.o.ratio = D.rt; p.o.cx = p.o.cy = .5; drawEdit(); return editUI(); } if (D.cv) { p.o.canvas = D.cv; drawEdit(); return editUI(); } if (D.fl) { p.o.fill = D.fl; drawEdit(); return editUI(); }
    if (D.bg !== undefined) { p.o.bg = D.bg; drawEdit(); return editUI(); } if (D.b !== undefined) { await setBrand(p, D.b); drawEdit(); return editUI(); }
    if (D.sz) { S.set.size = +D.sz; store.set('set', S.set); return editUI(); } if (D.fm) { S.set.fmt = D.fm; store.set('set', S.set); return editUI(); }
    if (D.go) return doExport(); if (D.goall) return exportAll();
  });

  /* ---------- export ---------- */
  async function blobOf(p) {
    const c = document.createElement('canvas'); render(p, c, Math.max(.4, S.set.size / 1600)); const png = S.set.fmt === 'png';
    return { blob: await new Promise(r => c.toBlob(r, png ? 'image/png' : 'image/jpeg', S.set.q)), ext: png ? 'png' : 'jpg' };
  }
  async function saveFiles(items) {
    const P = window.Capacitor && Capacitor.Plugins;
    if (P && P.Filesystem && P.Share && Capacitor.isNativePlatform && Capacitor.isNativePlatform()) {
      try {
        const uris = [];
        for (const it of items) { const b64 = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result.split(',')[1]); fr.readAsDataURL(it.blob); }); const w = await P.Filesystem.writeFile({ path: it.fn, data: b64, directory: 'CACHE' }); uris.push(w.uri); }
        await P.Share.share(uris.length > 1 ? { title: 'Frames by Ompha', files: uris } : { title: 'Frames by Ompha', url: uris[0] }); return;
      } catch (e) { toast('Share cancelled'); return; }
    }
    for (const it of items) { const a = document.createElement('a'); a.href = URL.createObjectURL(it.blob); a.download = it.fn; a.click(); await new Promise(r => setTimeout(r, 350)); }
    toast('Saved');
  }
  async function doExport() {
    toast('Rendering…');
    if (S.view === 'collage') { const c = document.createElement('canvas'); drawCollage(c, S.set.size / 1600); const png = S.set.fmt === 'png'; const blob = await new Promise(r => c.toBlob(r, png ? 'image/png' : 'image/jpeg', S.set.q)); return saveFiles([{ blob, fn: `collage-${Date.now()}.${png ? 'png' : 'jpg'}` }]); }
    const p = cur(); if (!p) return; const { blob, ext } = await blobOf(p); saveFiles([{ blob, fn: `frame-${Date.now()}.${ext}` }]);
  }
  async function exportAll() {
    if (!S.photos.length) return toast('No photos'); const items = [];
    for (let i = 0; i < S.photos.length; i++) { toast(`Rendering ${i + 1}/${S.photos.length}…`); await new Promise(r => setTimeout(r, 30)); const { blob, ext } = await blobOf(S.photos[i]); items.push({ blob, fn: `frame-${i + 1}-${Date.now()}.${ext}` }); }
    saveFiles(items);
  }
  $('#btnExport').onclick = doExport;

  /* ---------- pick photos ---------- */
  $('#fab').onclick = () => (S.view === 'collage' ? $('#files') : $('#file')).click();
  $('#file').onchange = async (e) => {
    let fs = [...e.target.files]; e.target.value = ''; if (!fs.length) return; const room = MAXP - S.photos.length;
    if (room <= 0) return toast('Max 10 photos — remove one first'); if (fs.length > room) { toast(`Only ${room} more fit (max 10)`); fs = fs.slice(0, room); } else toast('Loading…');
    const base = cur(), first = S.photos.length;
    for (const f of fs) {
      try {
        const ex = await readExif(f), img = await fileImg(f);
        const d = Object.assign(defD(), { make: ex.make || '', model: ex.model || '', lens: ex.lens || '', focal: ex.focal || ex.focal35 || '', f: ex.f || '', shutter: ex.shutter || '', iso: ex.iso || '', date: ex.date || '', title: '' });
        const p = mk(img, d, base); const bb = guessBrand(ex.make); if (bb) await setBrand(p, bb); else if (base && base.brand) await setBrand(p, base.brand); S.photos.push(p);
      } catch (err) { toast('Could not open one photo'); }
    }
    S.i = Math.min(first, S.photos.length - 1); S.sel = null; badge(); toast(`${S.photos.length} photo${S.photos.length > 1 ? 's' : ''} ready`);
    if (S.view === 'grid') { aura(); S.goEdit ? (S.goEdit = false, view('edit')) : renderGrid(); } else if (S.view === 'edit') refreshEdit();
  };
  $('#files').onchange = async (e) => { const fs = [...e.target.files].slice(0, 9); if (!fs.length) return; S.collage.imgs = await Promise.all(fs.map(fileImg)); S.collage.n = Math.min(Math.max(S.collage.n === 'strip' ? 4 : S.collage.n, 2), 9); e.target.value = ''; collageUI(); drawCollage(); };

  /* ---------- collage ---------- */
  const LAY = { 2: [2, 1], 3: [3, 1], 4: [2, 2], 6: [2, 3], 9: [3, 3], strip: [1, 4] };
  function drawCollage(c0, scale) {
    const cc = c0 || $('#cvc'), C = S.collage, s = scale || .6, W = 1600 * s, H = W / C.ratio, g = C.gap * s, strip = C.n === 'strip';
    cc.width = Math.round(W); cc.height = Math.round(H); const c = cc.getContext('2d'); c.fillStyle = strip ? '#0b0b0b' : C.bg; c.fillRect(0, 0, W, H);
    const [cols, rows] = LAY[C.n], m = strip ? 70 * s : g, gx = strip ? 18 * s : g, cw = (W - m * 2 - gx * (cols - 1)) / cols, ch = (H - m * 2 - gx * (rows - 1)) / rows;
    for (let i = 0; i < cols * rows; i++) {
      const im = C.imgs.length ? C.imgs[i % C.imgs.length] : null, x = m + (i % cols) * (cw + gx), y = m + Math.floor(i / cols) * (ch + gx);
      if (!im) { c.fillStyle = '#ece9e3'; c.fillRect(x, y, cw, ch); continue; } const k = Math.max(cw / im.width, ch / im.height), sw = cw / k, sh = ch / k; c.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, x, y, cw, ch);
    }
    if (strip) { c.fillStyle = '#e9e2d0'; for (let y = 10 * s; y < H; y += 44 * s) { c.fillRect(18 * s, y, 22 * s, 24 * s); c.fillRect(W - 40 * s, y, 22 * s, 24 * s); } }
  }
  function collageUI() {
    const C = S.collage; $('#cp').innerHTML = `<div class="lbl" style="margin-top:4px">Layout</div>${rowOpts(Object.keys(LAY).map(n => [n, n === 'strip' ? '35mm strip' : n + ' photos']), C.n, 'data-n')}<div class="lbl">Frame ratio</div>${rowOpts([[.8, '4:5'], [1, '1:1'], [1.5, '3:2'], [.5625, '9:16'], [.75, '3:4']], C.ratio, 'data-r')}<div class="lbl">Spacing</div><input type="range" id="cg" min="0" max="60" value="${C.gap}"><div class="lbl">Background</div>${rowOpts([['#ffffff', 'White'], ['#0d0d0d', 'Black'], ['#f1eee8', 'Cream']], C.bg, 'data-cb')}<div class="lbl">Photos: ${C.imgs.length || 'none'} — tap the camera button to add</div>${exportUI()}<div class="lbl"></div><button class="btn dark" data-go="1" style="width:100%">Save / Share</button>`;
  }
  $('#cp').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const D = b.dataset, C = S.collage;
    if (D.n) C.n = D.n === 'strip' ? 'strip' : +D.n; if (D.r) C.ratio = +D.r; if (D.cb) C.bg = D.cb; if (D.sz) { S.set.size = +D.sz; store.set('set', S.set); } if (D.fm) { S.set.fmt = D.fm; store.set('set', S.set); }
    if (D.go) return doExport(); collageUI(); drawCollage();
  });
  $('#cp').addEventListener('input', (e) => { if (e.target.id === 'cg') { S.collage.gap = +e.target.value; drawCollage(); } if (e.target.id === 'eq') { S.set.q = +e.target.value; store.set('set', S.set); } });

  /* ---------- settings ---------- */
  function meUI() {
    $('#mp').innerHTML = `<div class="lbl" style="margin-top:0">Your details</div><div class="fld"><div class="full"><label>Photographer name (used on new photos)</label><input id="an" value="${S.author || ''}" placeholder="e.g. Ompha"></div></div><div class="lbl">Export defaults</div>${exportUI()}<div class="lbl">My frames</div><button class="btn" id="newFr">+ Create my own frame</button><div class="about"><img src="img/ompha-logo-black-on-white.png" alt=""><p><b>Frames by Ompha</b><br>v2.0.0 · photos never leave your device.</p></div>`;
  }
  $('#mp').addEventListener('input', (e) => { if (e.target.id === 'an') { S.author = e.target.value; store.set('author', e.target.value); S.photos.forEach(p => { if (!p.d.author) p.d.author = S.author; }); } if (e.target.id === 'eq') { S.set.q = +e.target.value; store.set('set', S.set); } });
  $('#mp').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'newFr') return openBuilder(); if (b.dataset.sz) S.set.size = +b.dataset.sz; if (b.dataset.fm) S.set.fmt = b.dataset.fm; store.set('set', S.set); meUI(); });

  /* ---------- custom frame builder ---------- */
  const BD = { name: 'My frame', bg: '#ffffff', tc: '#111111', pad: 56, bar: 'bottom', barH: 190, align: 'split', radius: 24, shadow: 0, bw: 0, bc: '#111111', blur: 0, logo: 1, line: 1, font: 'Sans', fs: 44 };
  const lum = (h) => { const n = parseInt(h.slice(1), 16); return ((n >> 16) * .3 + ((n >> 8) & 255) * .59 + (n & 255) * .11) / 255; };
  function customDraw(g) {
    return (cvs, img, d, o) => {
      const { W, dim, setup, pic, tx, lg, blurBg, line, cam, rr } = TK, p = g.pad * o.pad, pw = W - p * 2, ph = dim(img, pw), bar = g.bar === 'none' ? 0 : g.barH, py = g.bar === 'top' ? bar : p, H = py + ph + (g.bar === 'bottom' ? bar : p);
      const c = setup(cvs, W, H, o.bg || g.bg); if (g.blur) blurBg(c, img, W, H, 70, '#0003'); const r = g.radius * (o.radius / .4);
      c.save(); if (g.shadow) { c.shadowColor = '#0008'; c.shadowBlur = 50; c.shadowOffsetY = 18; } pic(c, img, p, py, pw, ph, r); c.restore();
      if (g.bw > 0) { c.strokeStyle = g.bc; c.lineWidth = g.bw; rr(c, p, py, pw, ph, r); c.stroke(); }
      if (!bar) return; const mid = g.bar === 'top' ? py / 2 : py + ph + bar / 2, F = TK.FONT, ff = g.font === 'Serif' ? TK.SERIF : g.font === 'Mono' ? '"Courier New", monospace' : F, fs = g.fs, dark = lum(g.tc) > .6, ls = line(d);
      const o1 = { c: g.tc, f: ff, w: 700 }, o2 = { c: g.tc + 'bb', f: ff }, lh = Math.min(bar * .42, 80);
      if (g.align === 'center') { if (g.logo) lg(c, d, dark, W / 2, mid - fs * 1.9, fs * 1.1, 'center'); tx(c, cam(d), W / 2, mid + fs * .2, fs, { ...o1, a: 'center' }); if (g.line) tx(c, ls, W / 2, mid + fs * .95, fs * .6, { ...o2, a: 'center' }); }
      else if (g.align === 'left') { tx(c, cam(d), p, mid - 4, fs, o1); if (g.line) tx(c, ls, p, mid + fs * .75, fs * .6, o2); if (g.logo) lg(c, d, dark, W - p, mid - lh / 2, lh, 'right'); }
      else { tx(c, cam(d), p, mid - 4, fs, o1); tx(c, d.lens || d.author || '', p, mid + fs * .75, fs * .6, o2); if (g.logo) lg(c, d, dark, W - p, mid - fs * 1.3, fs * 1.1, 'right'); if (g.line) tx(c, ls, W - p, mid + fs * .75, fs * .6, { ...o2, a: 'right' }); }
    };
  }
  function registerCustom(g) { const t = { id: g.id, name: g.name || 'Custom', cat: 'My Frames', custom: 1, g, draw: customDraw(g) }, i = TEMPLATES.findIndex(x => x.id === g.id); i < 0 ? TEMPLATES.push(t) : (TEMPLATES[i] = t); }
  let BU = null;
  function openBuilder(g) { BU = Object.assign({}, BD, g || {}, { id: (g && g.id) || 'c' + Date.now() }); BU._new = !g; $('#builder').classList.add('on'); builderUI(); drawB(); }
  function drawB() { const pv = cur() || S.samp; render(pv, $('#cvb'), .45, { tpl: { id: 'tmp', name: '', draw: customDraw(BU) }, noCanvas: true, noText: true }); }
  const sl = (k, l, a, b, st = 1) => `<div class="lbl">${l}</div><input type="range" data-bk="${k}" min="${a}" max="${b}" step="${st}" value="${BU[k]}">`;
  function builderUI() {
    $('#bp').innerHTML = `<div class="lbl">Name</div><input data-bk="name" value="${BU.name}"><div class="lbl">Colours</div><div class="crow"><input type="color" data-bk="bg" value="${BU.bg}"><span>Background</span><input type="color" data-bk="tc" value="${BU.tc}"><span>Text</span></div>
    <div class="lbl">Info bar</div>${rowOpts([['bottom', 'Bottom'], ['top', 'Top'], ['none', 'None']], BU.bar, 'data-bb')}${BU.bar !== 'none' ? `${sl('barH', 'Bar height', 100, 320)}<div class="lbl">Text layout</div>${rowOpts([['split', 'Split'], ['center', 'Centre'], ['left', 'Left']], BU.align, 'data-ba')}<div class="lbl">Font</div>${rowOpts([['Sans', 'Sans'], ['Serif', 'Serif'], ['Mono', 'Mono']], BU.font, 'data-bf')}${sl('fs', 'Text size', 24, 72)}${tg('logo', 'Brand logo', BU.logo, 'data-bt')}${tg('line', 'Spec line', BU.line, 'data-bt')}` : ''}
    ${sl('pad', 'Padding', 0, 140)}${sl('radius', 'Corners', 0, 90)}${sl('bw', 'Photo border', 0, 20)}<div class="crow"><input type="color" data-bk="bc" value="${BU.bc}"><span>Border colour</span></div><div style="margin-top:10px">${tg('shadow', 'Shadow', BU.shadow, 'data-bt')}${tg('blur', 'Blurred photo background', BU.blur, 'data-bt')}</div>${BU._new ? '' : '<div class="lbl"></div><button class="btn" id="bDel" style="width:100%;color:#c22">Delete this frame</button>'}`;
  }
  $('#bp').addEventListener('input', (e) => { const k = e.target.dataset.bk; if (!k) return; BU[k] = e.target.type === 'range' ? +e.target.value : e.target.value; drawB(); });
  $('#bp').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const D = b.dataset;
    if (b.id === 'bDel') { const l = store.get('custom', []).filter(x => x.id !== BU.id); store.set('custom', l); const i = TEMPLATES.findIndex(t => t.id === BU.id); if (i >= 0) TEMPLATES.splice(i, 1); S.photos.forEach(p => { if (p.tplId === BU.id) p.tplId = 'classic'; }); if (S.defTpl === BU.id) S.defTpl = 'classic'; $('#builder').classList.remove('on'); toast('Deleted'); return view(S.view); }
    if (D.bb) BU.bar = D.bb; if (D.ba) BU.align = D.ba; if (D.bf) BU.font = D.bf; if (D.bt) BU[D.bt] = BU[D.bt] ? 0 : 1; builderUI(); drawB();
  });
  $('#bCancel').onclick = () => $('#builder').classList.remove('on');
  $('#bSave').onclick = () => {
    const g = { ...BU }; delete g._new; const l = store.get('custom', []), i = l.findIndex(x => x.id === g.id); i < 0 ? l.push(g) : (l[i] = g); store.set('custom', l); registerCustom(g);
    S.defTpl = g.id; if (cur()) cur().tplId = g.id; S.cat = 'My Frames'; $$('.chip').forEach(x => x.classList.toggle('on', x.dataset.c === 'My Frames')); $('#builder').classList.remove('on'); toast('Frame saved'); view(S.view === 'me' ? 'grid' : S.view);
  };

  /* ---------- boot ---------- */
  (async () => {
    store.get('custom', []).forEach(registerCustom);
    const img = await sample(0); S.samp = mk(img, defD()); await setBrand(S.samp, 'sony'); S.collage.imgs = await Promise.all([0, 1, 2, 3].map(sample));
    badge(); view('grid');
  })();
})();
