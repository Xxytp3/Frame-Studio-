/* Frame templates. draw(cv, img, d, o) sizes cv and paints. */
(function () {
  const W = 1600; let S = 1;
  const FONT = 'Inter, system-ui, Roboto, Arial, sans-serif', SERIF = 'Georgia, "Times New Roman", serif';
  const dim = (img, w) => w * img.height / img.width;
  const line = (d) => [d.focal && d.focal + 'mm', d.f && 'f/' + d.f, d.shutter && d.shutter + 's', d.iso && 'ISO ' + d.iso].filter(Boolean).join('   ');
  const cam = (d) => d.model || d.make || (d.nocam ? '' : 'Camera');
  function rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function pic(c, img, x, y, w, h, r) { c.save(); rr(c, x, y, w, h, r || 0); c.clip(); c.drawImage(img, x, y, w, h); c.restore(); }
  function tx(c, s, x, y, size, o = {}) { c.font = `${o.w || 500} ${size}px ${o.f || FONT}`; c.fillStyle = o.c || '#111'; c.textAlign = o.a || 'left'; c.textBaseline = o.b || 'alphabetic'; if ('letterSpacing' in c) c.letterSpacing = (o.s || 0) + 'px'; c.fillText(s, x, y); if ('letterSpacing' in c) c.letterSpacing = '0px'; }
  function logo(d, dark) { const L = d.logos || {}; return (dark ? L.white : L.black) || L.color || L.white || L.black || null; }
  function lg(c, d, dark, x, y, h, align) { const i = logo(d, dark); if (!i) return 0; const w = h * i.width / i.height; const lx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x; c.drawImage(i, lx, y, w, h); return w; }
  function blurBg(c, img, w, h, amt, shade) { c.save(); c.filter = `blur(${amt}px) saturate(1.2)`; const s = Math.max(w / img.width, h / img.height) * 1.25; c.drawImage(img, (w - img.width * s) / 2, (h - img.height * s) / 2, img.width * s, img.height * s); c.restore(); c.fillStyle = shade; c.fillRect(0, 0, w, h); }
  function setup(cv, w, h, bg) { cv.width = Math.round(w * S); cv.height = Math.round(h * S); const c = cv.getContext('2d'); c.setTransform(S, 0, 0, S, 0, 0); c.fillStyle = bg; c.fillRect(0, 0, w, h); return c; }
  function palette(img, n) {
    const t = document.createElement('canvas'); t.width = t.height = 48; const c = t.getContext('2d'); c.drawImage(img, 0, 0, 48, 48);
    const px = c.getImageData(0, 0, 48, 48).data, m = {};
    for (let i = 0; i < px.length; i += 4) { const k = (px[i] >> 5) + ',' + (px[i + 1] >> 5) + ',' + (px[i + 2] >> 5); (m[k] = m[k] || [0, 0, 0, 0]); m[k][0] += px[i]; m[k][1] += px[i + 1]; m[k][2] += px[i + 2]; m[k][3]++; }
    const l = Object.values(m).sort((a, b) => b[3] - a[3]).map(a => [a[0] / a[3], a[1] / a[3], a[2] / a[3]]), out = [];
    for (const col of l) { if (out.every(o => Math.hypot(o[0] - col[0], o[1] - col[1], o[2] - col[2]) > 55)) out.push(col); if (out.length === n) break; }
    while (out.length < n) out.push([200, 200, 200]);
    return out.map(a => `rgb(${a.map(Math.round)})`);
  }

  const T = [];
  const add = (id, name, cat, draw) => T.push({ id, name, cat, draw });

  add('classic', 'Classic Bar', 'Classic', (cv, img, d, o) => {
    const p = 56 * o.pad, pw = W - p * 2, ph = dim(img, pw), bar = 190, c = setup(cv, W, p + ph + bar, o.bg || '#fff');
    pic(c, img, p, p, pw, ph, o.radius * 40);
    tx(c, cam(d), p, p + ph + 82, 44, { w: 700 }); tx(c, d.lens || d.author || '', p, p + ph + 132, 28, { c: '#777' });
    const lw = lg(c, d, false, W - p, p + ph + 40, 56, 'right');
    tx(c, line(d), W - p, p + ph + 136, 28, { a: 'right', c: '#555', w: 500 });
  });
  add('noir', 'Noir Bar', 'Classic', (cv, img, d, o) => {
    const p = 56 * o.pad, pw = W - p * 2, ph = dim(img, pw), bar = 190, c = setup(cv, W, p + ph + bar, o.bg || '#0d0d0d');
    pic(c, img, p, p, pw, ph, o.radius * 40);
    tx(c, cam(d), p, p + ph + 82, 44, { w: 700, c: '#fff' }); tx(c, d.lens || d.author || '', p, p + ph + 132, 28, { c: '#999' });
    lg(c, d, true, W - p, p + ph + 40, 56, 'right'); tx(c, line(d), W - p, p + ph + 136, 28, { a: 'right', c: '#bbb' });
  });
  add('split', 'Spec Split', 'Classic', (cv, img, d, o) => {
    const p = 0, ph = dim(img, W), bar = 150, c = setup(cv, W, ph + bar, o.bg || '#fff');
    pic(c, img, 0, 0, W, ph, 0);
    tx(c, cam(d), 56, ph + 70, 38, { w: 700 }); tx(c, d.author ? 'by ' + d.author : d.date || '', 56, ph + 114, 24, { c: '#888' });
    c.fillStyle = '#ddd'; c.fillRect(W - 800, ph + 34, 2, 82);
    lg(c, d, false, W - 840, ph + 44, 62, 'right'); tx(c, line(d), W - 56, ph + 70, 30, { a: 'right', w: 700 }); tx(c, d.date || '', W - 56, ph + 114, 24, { a: 'right', c: '#888' });
  });
  add('polaroid', 'Instant', 'Classic', (cv, img, d, o) => {
    const p = 70 * o.pad, pw = W - p * 2, ph = dim(img, pw), c = setup(cv, W, p + ph + 300, o.bg || '#fbfaf7');
    c.save(); c.shadowColor = '#0003'; c.shadowBlur = 20; c.shadowOffsetY = 6; pic(c, img, p, p, pw, ph, o.radius * 20); c.restore();
    tx(c, d.title || cam(d), W / 2, p + ph + 140, 64, { a: 'center', f: SERIF, w: 400, c: '#222' });
    tx(c, [d.date, line(d)].filter(Boolean).join('   ·   '), W / 2, p + ph + 205, 26, { a: 'center', c: '#888' });
  });
  add('film', 'Film Strip', 'Film', (cv, img, d, o) => {
    const ph = dim(img, W), s = 96, c = setup(cv, W, ph + s * 2, '#0b0b0b');
    for (let y of [14, ph + s * 2 - 14 - 26]) for (let x = 24; x < W; x += 52) { c.fillStyle = '#e9e2d0'; rr(c, x, y, 28, 26, 6); c.fill(); }
    pic(c, img, 0, s, W, ph, 0);
    tx(c, cam(d).toUpperCase(), W / 2, ph + s + 52, 22, { a: 'center', c: '#e8a33c', w: 700, s: 4 }); tx(c, d.date || '', 30, ph + s + 52, 20, { c: '#e8a33c' }); tx(c, line(d), W - 30, ph + s + 52, 20, { a: 'right', c: '#e8a33c' });
  });
  add('recipe', 'Recipe Card', 'Film', (cv, img, d, o) => {
    const p = 60 * o.pad, pw = W - p * 2, ph = dim(img, pw), c = setup(cv, W, p + ph + 300, o.bg || '#efe7d6');
    pic(c, img, p, p, pw, ph, o.radius * 30);
    c.strokeStyle = '#2a2a2a'; c.lineWidth = 2; c.beginPath(); c.moveTo(p, p + ph + 40); c.lineTo(W - p, p + ph + 40); c.stroke();
    tx(c, 'SHOT ON', p, p + ph + 100, 20, { c: '#b25a1e', w: 700, s: 5 }); tx(c, cam(d), p, p + ph + 150, 46, { w: 700, c: '#222' });
    tx(c, 'LENS', W / 2 + 40, p + ph + 100, 20, { c: '#b25a1e', w: 700, s: 5 }); tx(c, d.lens || (d.focal ? d.focal + 'mm' : ''), W / 2 + 40, p + ph + 150, 34, { c: '#222' });
    tx(c, line(d), p, p + ph + 230, 30, { c: '#333', w: 600 }); lg(c, d, false, W - p, p + ph + 180, 56, 'right');
  });
  add('side', 'Side Specs', 'Modern', (cv, img, d, o) => {
    const pw = 1150, ph = dim(img, pw), c = setup(cv, W, ph, '#000'); blurBg(c, img, W, ph, 60, '#0006');
    pic(c, img, 0, 0, pw, ph, 0); const cx = pw + (W - pw) / 2;
    lg(c, d, true, cx, ph / 2 - 200, 64, 'center'); tx(c, cam(d), cx, ph / 2 - 90, 34, { a: 'center', c: '#fff', w: 600 });
    [['mm', d.focal], ['F', d.f], ['S', d.shutter], ['ISO', d.iso]].forEach(([k, v], i) => { const y = ph / 2 - 20 + i * 76; c.strokeStyle = '#fff9'; c.lineWidth = 2; rr(c, cx - 150, y, 90, 50, 25); c.stroke(); tx(c, k, cx - 105, y + 34, 22, { a: 'center', c: '#fff' }); tx(c, String(v || '—'), cx - 30, y + 36, 32, { c: '#fff', w: 600 }); });
  });
  add('glass', 'Glass Card', 'Modern', (cv, img, d, o) => {
    const p = 100 * o.pad, pw = W - p * 2, ph = dim(img, pw), H = p + ph + 260, c = setup(cv, W, H, '#222'); blurBg(c, img, W, H, 70, '#0004');
    c.save(); c.shadowColor = '#0008'; c.shadowBlur = 50; c.shadowOffsetY = 20; pic(c, img, p, p, pw, ph, 40 * (0.4 + o.radius)); c.restore();
    lg(c, d, true, W / 2, p + ph + 40, 50, 'center'); tx(c, cam(d), W / 2, p + ph + 150, 36, { a: 'center', c: '#fff', w: 600 }); tx(c, line(d), W / 2, p + ph + 205, 26, { a: 'center', c: '#fffc' });
  });
  add('mat', 'Museum Mat', 'Modern', (cv, img, d, o) => {
    const p = 170 * o.pad, pw = W - p * 2, ph = dim(img, pw), c = setup(cv, W, p + ph + p * 1.25, o.bg || '#f1eee8');
    c.strokeStyle = '#d8d3c8'; c.lineWidth = 2; c.strokeRect(p - 14, p - 14, pw + 28, ph + 28); pic(c, img, p, p, pw, ph, 0);
    tx(c, (d.title || cam(d)).toUpperCase(), p, p + ph + 90, 24, { w: 600, s: 6, c: '#222' }); tx(c, [d.author, d.date].filter(Boolean).join(' · '), p, p + ph + 130, 22, { f: SERIF, c: '#777' }); tx(c, line(d), W - p, p + ph + 90, 22, { a: 'right', c: '#777', s: 2 });
  });
  add('mag', 'Cover Story', 'Magazine', (cv, img, d, o) => {
    const ph = W * 1.25, c = setup(cv, W, ph, '#000'); const s = Math.max(W / img.width, ph / img.height); c.drawImage(img, (W - img.width * s) / 2, (ph - img.height * s) / 2, img.width * s, img.height * s);
    let g = c.createLinearGradient(0, 0, 0, 380); g.addColorStop(0, '#000a'); g.addColorStop(1, '#0000'); c.fillStyle = g; c.fillRect(0, 0, W, 380);
    g = c.createLinearGradient(0, ph - 360, 0, ph); g.addColorStop(0, '#0000'); g.addColorStop(1, '#000b'); c.fillStyle = g; c.fillRect(0, ph - 360, W, 360);
    tx(c, (d.title || d.author || 'FRAMES').toUpperCase(), W / 2, 220, 190, { a: 'center', f: SERIF, c: '#fff', w: 400, s: 10 });
    tx(c, cam(d).toUpperCase(), 70, ph - 120, 28, { c: '#fff', w: 700, s: 4 }); tx(c, line(d), 70, ph - 70, 26, { c: '#fffc' }); lg(c, d, true, W - 70, ph - 140, 66, 'right');
  });
  add('swatch', 'Colorwalk', 'Swatch', (cv, img, d, o) => {
    const p = 56 * o.pad, pw = W - p * 2, ph = dim(img, pw), c = setup(cv, W, p + ph + 330, o.bg || '#fff'); pic(c, img, p, p, pw, ph, o.radius * 30);
    const pal = palette(img, 5), sw = (pw - 4 * 14) / 5; pal.forEach((col, i) => { c.fillStyle = col; rr(c, p + i * (sw + 14), p + ph + 36, sw, 96, 16); c.fill(); });
    tx(c, cam(d), p, p + ph + 220, 40, { w: 700 }); tx(c, line(d), p, p + ph + 270, 26, { c: '#777' }); lg(c, d, false, W - p, p + ph + 186, 62, 'right');
  });
  add('overlay', 'Full Bleed', 'Minimal', (cv, img, d, o) => {
    const ph = dim(img, W), c = setup(cv, W, ph, '#000'); c.drawImage(img, 0, 0, W, ph);
    const g = c.createLinearGradient(0, ph - 300, 0, ph); g.addColorStop(0, '#0000'); g.addColorStop(1, '#000a'); c.fillStyle = g; c.fillRect(0, ph - 300, W, 300);
    if (logo(d, true)) lg(c, d, true, 60, ph - 150, 56, 'left'); tx(c, cam(d), 60, ph - 60, 32, { c: '#fff', w: 600 }); tx(c, line(d), W - 60, ph - 60, 26, { a: 'right', c: '#fffd' });
  });
  add('vert', 'Margin Note', 'Minimal', (cv, img, d, o) => {
    const p = 50 * o.pad, strip = 130, pw = W - p - strip, ph = dim(img, pw), c = setup(cv, W, ph + p * 2, o.bg || '#fff');
    pic(c, img, p, p, pw, ph, o.radius * 30); c.save(); c.translate(W - strip / 2 + 10, p + ph); c.rotate(-Math.PI / 2); tx(c, cam(d).toUpperCase() + '   ·   ' + line(d), 0, 0, 24, { c: '#222', w: 600, s: 3 }); c.restore();
    if (logo(d, false)) lg(c, d, false, W - strip / 2 - 36, p, 72, 'left');
  });
  window.TEMPLATES = T;
  window.CATS = ['All', 'Classic', 'Minimal', 'Modern', 'Swatch', 'Film', 'Ticket', 'Magazine', 'Fun', 'My Frames'];
  window.TK = { W, FONT, SERIF, dim, line, cam, rr, pic, tx, logo, lg, blurBg, setup, palette, add, T };
  window.setScale = (s) => { S = s; };
  window.drawTemplate = (t, cv, img, d, o, s) => { S = s || 1; try { t.draw(cv, img, d, o || { pad: 1, radius: .4 }); } finally { S = 1; } };
  window.TPL_W = W;
})();
