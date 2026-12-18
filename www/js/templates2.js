/* More templates. Uses window.TK from templates.js */
(function () {
  const { W, SERIF, dim, line, cam, rr, pic, tx, lg, blurBg, setup, palette, add } = TK, MONO = '"Courier New", monospace', COND = 'Impact, "Arial Narrow", sans-serif';
  const cover = (c, img, w, h) => { const s = Math.max(w / img.width, h / img.height); c.drawImage(img, (w - img.width * s) / 2, (h - img.height * s) / 2, img.width * s, img.height * s); };
  const grad = (c, y0, y1, a0, a1, w) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a0); g.addColorStop(1, a1); c.fillStyle = g; c.fillRect(0, Math.min(y0, y1), w || W, Math.abs(y1 - y0)); };
  const ttl = (d, def) => (d.title || d.author || def || 'FRAMES');

  /* ---------- FRAMES ---------- */
  add('thin', 'Thin Line', 'Minimal', (cv, img, d, o) => {
    const p = 34 * o.pad, pw = W - p * 2, ph = dim(img, pw), c = setup(cv, W, p + ph + 120, o.bg || '#fff');
    pic(c, img, p, p, pw, ph, o.radius * 20); tx(c, [cam(d), line(d)].filter(Boolean).join('    ·    '), W / 2, p + ph + 72, 22, { a: 'center', c: '#666', s: 1 });
  });
  add('thinblack', 'Thin Black', 'Minimal', (cv, img, d, o) => {
    const p = 34 * o.pad, pw = W - p * 2, ph = dim(img, pw), c = setup(cv, W, p + ph + 120, o.bg || '#000');
    pic(c, img, p, p, pw, ph, o.radius * 20); tx(c, [cam(d), line(d)].filter(Boolean).join('    ·    '), W / 2, p + ph + 72, 22, { a: 'center', c: '#aaa', s: 1 });
  });
  add('hassel', 'Spaced Name', 'Minimal', (cv, img, d, o) => {
    const p = 60 * o.pad, pw = W - p * 2, ph = dim(img, pw), c = setup(cv, W, p + ph + 190, o.bg || '#fff');
    pic(c, img, p, p, pw, ph, 0); tx(c, cam(d).toUpperCase(), W / 2, p + ph + 90, 30, { a: 'center', w: 600, s: 14 }); tx(c, line(d), W / 2, p + ph + 140, 20, { a: 'center', c: '#888', s: 3 });
  });
  add('hasselk', 'Spaced Dark', 'Minimal', (cv, img, d, o) => {
    const p = 60 * o.pad, pw = W - p * 2, ph = dim(img, pw), c = setup(cv, W, p + ph + 190, o.bg || '#0b0b0b');
    pic(c, img, p, p, pw, ph, 0); tx(c, cam(d).toUpperCase(), W / 2, p + ph + 90, 30, { a: 'center', w: 600, s: 14, c: '#fff' }); tx(c, line(d), W / 2, p + ph + 140, 20, { a: 'center', c: '#999', s: 3 });
  });
  add('outline', 'Outline Frame', 'Minimal', (cv, img, d, o) => {
    const p = 90 * o.pad, pw = W - p * 2, ph = dim(img, pw), c = setup(cv, W, p + ph + 150, o.bg || '#fff');
    c.strokeStyle = '#111'; c.lineWidth = 3; c.strokeRect(24, 24, W - 48, p + ph + 150 - 48); pic(c, img, p, p, pw, ph, 0); tx(c, cam(d), p, p + ph + 80, 28, { w: 700 }); tx(c, line(d), W - p, p + ph + 80, 24, { a: 'right', c: '#555' });
  });
  add('topbar', 'Top Bar', 'Classic', (cv, img, d, o) => {
    const p = 50 * o.pad, pw = W - p * 2, ph = dim(img, pw), c = setup(cv, W, 170 + ph + p, o.bg || '#fff');
    tx(c, cam(d), p, 100, 42, { w: 700 }); lg(c, d, false, W - p, 52, 56, 'right'); tx(c, line(d), p, 140, 24, { c: '#777' }); pic(c, img, p, 170, pw, ph, o.radius * 30);
  });
  add('leftcap', 'Wide Caption', 'Classic', (cv, img, d, o) => {
    const p = 60 * o.pad, pw = W - p * 2, ph = dim(img, pw), c = setup(cv, W, p + ph + 260, o.bg || '#f4f2ee');
    pic(c, img, p, p, pw, ph, o.radius * 20); tx(c, ttl(d, cam(d)), p, p + ph + 100, 56, { f: SERIF, w: 400, c: '#222' });
    tx(c, [cam(d), d.lens].filter(Boolean).join(' — '), p, p + ph + 160, 24, { c: '#777' }); tx(c, line(d), p, p + ph + 205, 24, { c: '#777' }); tx(c, d.date || '', W - p, p + ph + 100, 26, { a: 'right', c: '#777' });
  });
  add('pillchip', 'Spec Chip', 'Modern', (cv, img, d, o) => {
    const ph = dim(img, W), c = setup(cv, W, ph, '#000'); c.drawImage(img, 0, 0, W, ph);
    const t = line(d) || cam(d); c.font = '600 28px Inter, sans-serif'; const w = Math.min(W - 80, c.measureText(t).width + 150);
    c.fillStyle = '#000a'; rr(c, 40, ph - 130, w, 90, 45); c.fill(); lg(c, d, true, 70, ph - 113, 56, 'left'); tx(c, t, 70 + (logoW(d) || 0) + 20, ph - 74, 28, { c: '#fff', w: 600 });
  });
  const logoW = (d) => { const L = d.logos; const i = L && (L.white || L.black || L.color); return i ? 56 * i.width / i.height : 0; };
  add('cornertag', 'Corner Tag', 'Modern', (cv, img, d, o) => {
    const ph = dim(img, W), c = setup(cv, W, ph, '#000'); c.drawImage(img, 0, 0, W, ph); c.fillStyle = '#fffe'; rr(c, W - 420, ph - 120, 380, 80, 12); c.fill(); tx(c, cam(d), W - 230, ph - 70, 26, { a: 'center', w: 700 });
  });
  add('darkcard', 'Dark Card', 'Modern', (cv, img, d, o) => {
    const p = 80 * o.pad, pw = W - p * 2, ph = dim(img, pw), H = p + ph + 250, c = setup(cv, W, H, o.bg || '#161616');
    pic(c, img, p, p, pw, ph, 50 * o.radius + 10); lg(c, d, true, p, p + ph + 50, 60, 'left'); tx(c, cam(d), p, p + ph + 170, 40, { c: '#fff', w: 700 }); tx(c, line(d), W - p, p + ph + 170, 26, { a: 'right', c: '#aaa' }); tx(c, d.date || '', W - p, p + ph + 100, 24, { a: 'right', c: '#777' });
  });
  add('wash', 'Color Wash', 'Swatch', (cv, img, d, o) => {
    const pal = palette(img, 3), p = 90 * o.pad, pw = W - p * 2, ph = dim(img, pw), c = setup(cv, W, p + ph + 270, o.bg || pal[0]);
    pic(c, img, p, p, pw, ph, o.radius * 20); tx(c, cam(d), p, p + ph + 110, 44, { c: '#fff', w: 700 }); tx(c, line(d), p, p + ph + 165, 26, { c: '#fffc' }); lg(c, d, true, W - p, p + ph + 70, 60, 'right');
  });
  add('palbar', 'Palette Bar', 'Swatch', (cv, img, d, o) => {
    const p = 50 * o.pad, pw = W - p * 2, ph = dim(img, pw), c = setup(cv, W, p + ph + 220, o.bg || '#fff'); pic(c, img, p, p, pw, ph, o.radius * 20);
    palette(img, 6).forEach((col, i) => { c.fillStyle = col; c.fillRect(p + i * pw / 6, p + ph + 30, pw / 6, 60); });
    tx(c, cam(d), p, p + ph + 150, 32, { w: 700 }); tx(c, line(d), W - p, p + ph + 150, 24, { a: 'right', c: '#777' });
  });
  add('palside', 'Swatch Side', 'Swatch', (cv, img, d, o) => {
    const p = 50 * o.pad, sw = 150, pw = W - p * 2 - sw - 20, ph = dim(img, pw), c = setup(cv, W, ph + p * 2, o.bg || '#fff'); pic(c, img, p, p, pw, ph, o.radius * 20);
    const pal = palette(img, 5), h = (ph - 4 * 12) / 5; pal.forEach((col, i) => { c.fillStyle = col; rr(c, p + pw + 20, p + i * (h + 12), sw, h, 14); c.fill(); });
  });
  add('swatchdots', 'Dot Palette', 'Swatch', (cv, img, d, o) => {
    const p = 70 * o.pad, pw = W - p * 2, ph = dim(img, pw), c = setup(cv, W, p + ph + 230, o.bg || '#faf8f4'); pic(c, img, p, p, pw, ph, o.radius * 16);
    palette(img, 5).forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.arc(p + 40 + i * 90, p + ph + 80, 34, 0, 7); c.fill(); });
    tx(c, cam(d), W - p, p + ph + 80, 34, { a: 'right', w: 700 }); tx(c, line(d), W - p, p + ph + 130, 24, { a: 'right', c: '#888' });
  });
  add('ticket', 'Ticket', 'Ticket', (cv, img, d, o) => {
    const p = 60, st = 330, pw = W - p * 2 - st, ph = dim(img, pw), H = ph + p * 2, c = setup(cv, W, H, o.bg || '#dcdde1');
    c.fillStyle = '#fff'; rr(c, p - 20, p - 20, W - p * 2 + 40, H - p * 2 + 40, 30); c.fill(); pic(c, img, p, p, pw, ph, 14);
    const x = p + pw + 30; c.setLineDash([10, 10]); c.strokeStyle = '#bbb'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, p - 10); c.lineTo(x, H - p + 10); c.stroke(); c.setLineDash([]);
    c.fillStyle = '#dcdde1'; c.beginPath(); c.arc(x, p - 20, 20, 0, 7); c.arc(x, H - p + 20, 20, 0, 7); c.fill();
    tx(c, cam(d), x + 40, p + 70, 30, { w: 700 }); tx(c, d.lens || '', x + 40, p + 110, 20, { c: '#888' }); tx(c, [d.focal && d.focal + 'mm', d.f && 'f/' + d.f].filter(Boolean).join('  '), x + 40, p + 170, 24, { w: 600 }); tx(c, [d.shutter && d.shutter + 's', d.iso && 'ISO ' + d.iso].filter(Boolean).join('  '), x + 40, p + 210, 24, { w: 600 }); tx(c, d.date || '', x + 40, p + 250, 22, { c: '#888' });
    c.fillStyle = '#111'; for (let i = 0; i < 26; i++) c.fillRect(x + 40 + i * 9, H - p - 150, i % 3 ? 4 : 7, 100);
  });
  add('ticketdark', 'Ticket Dark', 'Ticket', (cv, img, d, o) => {
    const p = 60, pw = W - p * 2, ph = dim(img, pw), c = setup(cv, W, p + ph + 300, o.bg || '#15171c');
    pic(c, img, p, p, pw, ph, 20); const y = p + ph + 40; c.setLineDash([12, 12]); c.strokeStyle = '#444'; c.lineWidth = 3; c.beginPath(); c.moveTo(p, y + 20); c.lineTo(W - p, y + 20); c.stroke(); c.setLineDash([]);
    tx(c, cam(d).toUpperCase(), p, y + 100, 34, { c: '#fff', w: 700, s: 4 }); tx(c, line(d), p, y + 150, 24, { c: '#9aa' }); c.fillStyle = '#fff'; for (let i = 0; i < 30; i++) c.fillRect(W - p - 300 + i * 10, y + 60, i % 3 ? 4 : 7, 100);
  });
  add('boarding', 'Boarding Pass', 'Ticket', (cv, img, d, o) => {
    const p = 50, ph = dim(img, W - p * 2), H = 250 + ph + p, c = setup(cv, W, H, o.bg || '#e9ecf2');
    c.fillStyle = '#fff'; rr(c, p, p, W - p * 2, H - p * 2, 36); c.fill(); c.fillStyle = '#1f3a8a'; c.save(); rr(c, p, p, W - p * 2, 130, 36); c.clip(); c.fillRect(p, p, W - p * 2, 130); c.restore();
    tx(c, 'BOARDING PASS', p + 50, p + 82, 34, { c: '#fff', w: 700, s: 6 }); tx(c, d.date || '', W - p - 50, p + 82, 28, { a: 'right', c: '#fff' });
    pic(c, img, p + 30, p + 160, W - p * 2 - 60, ph - 60 > 0 ? ph - 60 : ph, 16);
    const y = p + 160 + (ph - 60) + 70; tx(c, cam(d), p + 50, y + 30, 32, { w: 700 }); tx(c, line(d), W - p - 50, y + 30, 24, { a: 'right', c: '#666' });
  });
  add('postcard', 'Postcard', 'Ticket', (cv, img, d, o) => {
    const p = 60, pw = W - p * 2, ph = dim(img, pw), c = setup(cv, W, p + ph + 260, o.bg || '#f3ead7'); pic(c, img, p, p, pw, ph, 0);
    tx(c, 'GREETINGS FROM', p, p + ph + 90, 24, { c: '#b25a1e', w: 700, s: 6 }); tx(c, ttl(d, cam(d)), p, p + ph + 170, 70, { f: SERIF, w: 700, c: '#2a2a2a' });
    c.strokeStyle = '#b25a1e'; c.lineWidth = 3; c.strokeRect(W - p - 150, p + ph + 50, 120, 150); tx(c, 'POST', W - p - 90, p + ph + 135, 22, { a: 'center', c: '#b25a1e', w: 700 });
  });
  add('stamp', 'Date Stamp', 'Fun', (cv, img, d, o) => {
    const ph = dim(img, W), c = setup(cv, W, ph, '#000'); c.drawImage(img, 0, 0, W, ph); c.save(); c.shadowColor = '#ff7a00'; c.shadowBlur = 14; tx(c, (d.date || '2026.01.01').replace(/\./g, ' / '), W - 70, ph - 70, 58, { a: 'right', f: MONO, c: '#ff8a1c', w: 700 }); c.restore();
  });
  add('lcd', 'Camera Back', 'Fun', (cv, img, d, o) => {
    const p = 90, sw = W - p * 2, sh = dim(img, sw - 60), H = sh + 400, c = setup(cv, W, H, o.bg || '#d9d9d9');
    c.fillStyle = '#1b1b1d'; rr(c, 30, 30, W - 60, H - 60, 70); c.fill(); c.fillStyle = '#000'; rr(c, p - 10, 90, sw + 20, sh + 30, 22); c.fill(); pic(c, img, p + 20, 105, sw - 40, sh, 10);
    tx(c, cam(d).toUpperCase(), W / 2, sh + 230, 30, { a: 'center', c: '#e8a33c', w: 700, s: 6 }); tx(c, line(d), W / 2, sh + 285, 22, { a: 'center', c: '#aaa', f: MONO });
    [0, 1, 2].forEach(i => { c.fillStyle = '#333'; c.beginPath(); c.arc(W / 2 - 90 + i * 90, sh + 345, 18, 0, 7); c.fill(); });
  });
  add('cine', 'Cinema', 'Film', (cv, img, d, o) => {
    const ph = dim(img, W), bar = Math.max(110, ph * 0.14), c = setup(cv, W, ph + bar * 2, '#000'); c.drawImage(img, 0, bar, W, ph);
    tx(c, ttl(d, cam(d)), W / 2, bar + ph + bar * .62, 36, { a: 'center', c: '#fff', f: SERIF, w: 400 });
  });
  add('contact', 'Contact Sheet', 'Film', (cv, img, d, o) => {
    const g = 24, w3 = (W - g * 4) / 3, h = dim(img, w3), c = setup(cv, W, g + (h + g) * 2 + 100, '#101010');
    for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) pic(c, img, g + i * (w3 + g), g + r * (h + g), w3, h, 0);
    tx(c, cam(d).toUpperCase() + '   ' + line(d), g, g + (h + g) * 2 + 60, 22, { c: '#e8a33c', f: MONO });
  });
  add('filmv', 'Film Frame', 'Film', (cv, img, d, o) => {
    const p = 80, pw = W - p * 2, ph = dim(img, pw), c = setup(cv, W, ph + p * 2 + 80, '#16110c'); c.fillStyle = '#e8a33c'; rr(c, p - 14, p - 14, pw + 28, ph + 28, 8); c.fill(); pic(c, img, p, p, pw, ph, 0);
    tx(c, '▶ ' + (d.date || '') + '   ' + cam(d).toUpperCase(), p, p + ph + 80, 22, { c: '#e8a33c', f: MONO, w: 700 }); tx(c, line(d), W - p, p + ph + 80, 22, { a: 'right', c: '#e8a33c', f: MONO });
  });
  add('blueprint', 'Blueprint', 'Fun', (cv, img, d, o) => {
    const p = 80, pw = W - p * 2, ph = dim(img, pw), H = p + ph + 300, c = setup(cv, W, H, '#0d3b66'); c.strokeStyle = '#ffffff22'; c.lineWidth = 1; for (let x = 0; x < W; x += 40) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); } for (let y = 0; y < H; y += 40) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    pic(c, img, p, p, pw, ph, 0); c.strokeStyle = '#fff'; c.lineWidth = 3; c.strokeRect(p, p, pw, ph); tx(c, 'MODEL: ' + cam(d).toUpperCase(), p, p + ph + 90, 28, { c: '#fff', f: MONO, w: 700 }); tx(c, line(d), p, p + ph + 140, 24, { c: '#bcd', f: MONO }); tx(c, 'DATE: ' + (d.date || ''), p, p + ph + 190, 24, { c: '#bcd', f: MONO });
  });
  add('tilt', 'Tilted Print', 'Fun', (cv, img, d, o) => {
    const pw = 1000, ph = dim(img, pw), H = ph + 420, c = setup(cv, W, H, o.bg || '#e7ddd0'); c.save(); c.translate(W / 2, H / 2 - 20); c.rotate(-0.05); c.fillStyle = '#fff'; c.shadowColor = '#0004'; c.shadowBlur = 40; c.shadowOffsetY = 14; c.fillRect(-pw / 2 - 40, -ph / 2 - 40, pw + 80, ph + 190); c.shadowColor = 'transparent'; c.drawImage(img, -pw / 2, -ph / 2, pw, ph); tx(c, ttl(d, cam(d)), 0, ph / 2 + 90, 50, { a: 'center', f: SERIF, w: 400, c: '#333' }); c.restore();
  });
  add('story', 'Blur Story', 'Modern', (cv, img, d, o) => {
    const pw = 1200, ph = dim(img, pw), H = Math.max(ph + 600, W * 1.5), c = setup(cv, W, H, '#222'); blurBg(c, img, W, H, 80, '#0005'); c.save(); c.shadowColor = '#0008'; c.shadowBlur = 50; c.shadowOffsetY = 20; pic(c, img, 200, (H - ph) / 2 - 60, pw, ph, 30); c.restore();
    lg(c, d, true, W / 2, (H + ph) / 2 + 30, 50, 'center'); tx(c, cam(d), W / 2, (H + ph) / 2 + 150, 34, { a: 'center', c: '#fff', w: 600 }); tx(c, line(d), W / 2, (H + ph) / 2 + 200, 24, { a: 'center', c: '#fffc' });
  });
  add('doublemat', 'Double Mat', 'Minimal', (cv, img, d, o) => {
    const p = 120 * o.pad, pw = W - p * 2, ph = dim(img, pw), c = setup(cv, W, p + ph + p, o.bg || '#fff'); c.fillStyle = '#111'; c.fillRect(p - 30, p - 30, pw + 60, ph + 60); c.fillStyle = '#fff'; c.fillRect(p - 20, p - 20, pw + 40, ph + 40); pic(c, img, p, p, pw, ph, 0); tx(c, cam(d).toUpperCase(), W / 2, p + ph + p * .7, 22, { a: 'center', s: 8, w: 600 });
  });
  add('goldline', 'Gold Line', 'Modern', (cv, img, d, o) => {
    const p = 90 * o.pad, pw = W - p * 2, ph = dim(img, pw), c = setup(cv, W, p + ph + 230, o.bg || '#101010'); pic(c, img, p, p, pw, ph, 0); c.fillStyle = '#c9a24a'; c.fillRect(p, p + ph + 40, pw, 3);
    tx(c, cam(d).toUpperCase(), W / 2, p + ph + 120, 30, { a: 'center', c: '#c9a24a', w: 600, s: 10 }); tx(c, line(d), W / 2, p + ph + 170, 22, { a: 'center', c: '#8a7a55', s: 3 });
  });

  /* ---------- MAGAZINE COVERS ---------- */
  function mag(id, name, o) {
    add(id, name, 'Magazine', (cv, img, d, op) => {
      const ph = W * (o.r || 1.3), c = setup(cv, W, ph, o.bg || '#000'), b = o.border || 0; c.save(); c.beginPath(); c.rect(b, b, W - b * 2, ph - b * 2); c.clip(); cover(c, img, W, ph); c.restore();
      if (o.top) grad(c, 0, 420, '#000b', '#0000'); if (o.bot) grad(c, ph - 460, ph, '#0000', '#000c');
      if (o.border) { c.strokeStyle = o.bc; c.lineWidth = b * 2; c.strokeRect(0, 0, W, ph); }
      const t = o.up === false ? ttl(d, 'Frames') : ttl(d, 'FRAMES').toUpperCase(), y = o.my || 230, m = b + 70;
      tx(c, t, o.al === 'left' ? m : W / 2, y, o.ms || 190, { a: o.al || 'center', f: o.font || SERIF, c: o.mc || '#fff', w: o.mw || 400, s: o.sp || 10 });
      if (o.sub) tx(c, o.sub, o.al === 'left' ? m : W / 2, y + 60, 24, { a: o.al || 'center', c: o.mc || '#fff', w: 700, s: 8 });
      if (o.issue) { tx(c, 'ISSUE 01  ·  ' + (d.date || '2026'), m, ph - 190, 22, { c: o.hc || '#fff', w: 700, s: 5 }); }
      const hl = o.head || ''; if (hl) tx(c, hl, m, ph - 280, o.hs || 80, { f: o.font2 || o.font || SERIF, c: o.hc || '#fff', w: 700, s: 0 });
      tx(c, cam(d).toUpperCase(), m, ph - 110 - b, 26, { c: o.hc || '#fff', w: 700, s: 4 }); tx(c, line(d), m, ph - 66 - b, 24, { c: o.hc || '#fffc' }); lg(c, d, true, W - m, ph - 140 - b, 64, 'right');
      if (o.bar) { c.fillStyle = o.bar; c.fillRect(m, y + 90, 120, 8); }
    });
  }
  mag('m_vogue', 'Vogue', { top: 1, bot: 1, my: 250, ms: 230, sp: 14, issue: 1, head: 'The Light Issue' });
  mag('m_bold', 'Bold Sans', { top: 1, bot: 1, font: COND, ms: 300, sp: 4, my: 280, mc: '#ffd400', al: 'left', head: 'NEW SEASON', hs: 110, font2: COND, bar: '#ffd400' });
  mag('m_geo', 'Natural World', { r: 1.35, border: 34, bc: '#ffd400', top: 1, bot: 1, al: 'left', font: COND, ms: 150, my: 190, mc: '#ffd400', sp: 6, sub: 'PHOTOGRAPHY', head: 'WILD LIGHT', font2: COND, hs: 100 });
  mag('m_min', 'Minimal Issue', { top: 1, al: 'left', ms: 120, my: 170, sp: 24, mw: 300, issue: 1 });
  mag('m_mono', 'Tech Mono', { top: 1, bot: 1, font: MONO, ms: 120, sp: 2, mw: 700, my: 190, al: 'left', head: '> shot_on_' + 'frame', hs: 60, font2: MONO, mc: '#7CFF9E', hc: '#7CFF9E' });
  mag('m_pulse', 'Style Pulse', { top: 1, bot: 1, font: 'Georgia, serif', ms: 210, my: 260, up: false, mw: 700, sp: 0, head: 'Spring Summer 2026', hs: 70, issue: 1 });
  mag('m_news', 'Daily Edition', { r: 1.2, bg: '#f3efe6', top: 0, bot: 1, mc: '#fff', font: '"Times New Roman", serif', ms: 200, my: 240, sp: 2, mw: 700, head: 'The Frame Daily', hs: 76 });
  mag('m_pink', 'Pop Cover', { top: 1, bot: 1, font: COND, ms: 330, my: 300, sp: 2, mc: '#ff4f9a', al: 'center', head: 'ICONIC', hs: 120, font2: COND, hc: '#fff', bar: '#ff4f9a' });
  mag('m_wide', 'Landscape Issue', { r: .75, top: 1, bot: 1, ms: 150, my: 170, sp: 12, head: 'Horizons', hs: 90, issue: 1 });
  mag('m_cult', 'Cult', { top: 1, bot: 1, font: COND, ms: 360, my: 330, sp: 0, mc: '#e63946', al: 'left', head: 'ART  /  CULTURE', hs: 70, font2: COND });
  add('m_spread', 'Spread', 'Magazine', (cv, img, d, o) => {
    const H = 1100, c = setup(cv, W, H, '#f6f3ee'); cover(c, img, W / 2, H);
    c.save(); c.beginPath(); c.rect(0, 0, W / 2, H); c.clip(); cover(c, img, W / 2, H); c.restore(); c.fillStyle = '#0002'; c.fillRect(W / 2 - 2, 0, 4, H);
    tx(c, ttl(d, cam(d)), W / 2 + 80, 220, 76, { f: SERIF, w: 700, c: '#111' }); c.fillStyle = '#111'; c.fillRect(W / 2 + 80, 260, 100, 6);
    for (let i = 0; i < 12; i++) { c.fillStyle = i % 5 === 4 ? '#0000' : '#cfcac0'; c.fillRect(W / 2 + 80, 330 + i * 38, W / 2 - 160 - (i % 3) * 40, 14); }
    tx(c, cam(d), W / 2 + 80, H - 100, 24, { w: 700 }); tx(c, line(d), W - 80, H - 100, 22, { a: 'right', c: '#777' });
  });
  add('m_port', 'Portfolio Page', 'Magazine', (cv, img, d, o) => {
    const H = 1900 * 0.6 + 600, p = 70, c = setup(cv, W, H, o.bg || '#fff'); tx(c, 'PORTFOLIO', p, 140, 110, { f: COND, w: 400, c: '#111' }); tx(c, ttl(d, cam(d)).toUpperCase(), p, 200, 26, { w: 700, s: 6, c: '#e63946' });
    const pw = W - p * 2, ph = Math.min(dim(img, pw), H - 480); c.save(); c.beginPath(); c.rect(p, 260, pw, H - 360); c.clip(); const s = Math.max(pw / img.width, (H - 360) / img.height); c.drawImage(img, p + (pw - img.width * s) / 2, 260 + (H - 360 - img.height * s) / 2, img.width * s, img.height * s); c.restore();
    tx(c, line(d), p, H - 40, 22, { c: '#777' }); lg(c, d, false, W - p, H - 80, 48, 'right');
  });
  add('m_cat', 'Catalog', 'Magazine', (cv, img, d, o) => {
    const pal = palette(img, 2), ph = W * 1.1, H = ph + 360, c = setup(cv, W, H, o.bg || pal[1]); tx(c, ttl(d, 'catalog').toLowerCase(), 70, 220, 190, { c: '#fff', f: 'Georgia, serif', w: 700 }); tx(c, 'THE ' + (d.date || '2026') + ' COLLECTION', 74, 290, 24, { c: '#fff', w: 700, s: 8 });
    c.save(); rr(c, 70, 340, W - 140, ph - 60, o.radius * 200); c.clip(); c.restore();
    c.save(); c.beginPath(); c.rect(70, 340, W - 140, ph - 60); c.clip(); const s = Math.max((W - 140) / img.width, (ph - 60) / img.height); c.drawImage(img, 70 + (W - 140 - img.width * s) / 2, 340 + (ph - 60 - img.height * s) / 2, img.width * s, img.height * s); c.restore();
    tx(c, cam(d).toUpperCase(), 70, H - 70, 24, { c: '#fff', w: 700, s: 4 }); tx(c, line(d), W - 70, H - 70, 24, { a: 'right', c: '#fffd' });
  });
  window.CATS = ['All', 'Classic', 'Minimal', 'Modern', 'Swatch', 'Film', 'Ticket', 'Magazine', 'Fun'];
})();
