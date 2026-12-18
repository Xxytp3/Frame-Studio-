/* Extra magazine + misc templates */
(function () {
  const { W, SERIF, dim, line, cam, rr, pic, tx, lg, blurBg, setup, palette, add } = TK, COND = 'Impact, "Arial Narrow", sans-serif', MONO = '"Courier New", monospace';
  const cover = (c, img, x, y, w, h) => { const s = Math.max(w / img.width, h / img.height); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.drawImage(img, x + (w - img.width * s) / 2, y + (h - img.height * s) / 2, img.width * s, img.height * s); c.restore(); };
  const grad = (c, y0, y1, a0, a1) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a0); g.addColorStop(1, a1); c.fillStyle = g; c.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0)); };
  const ttl = (d, def) => d.title || d.author || def || 'FRAMES';
  const sub = (d) => [cam(d), d.lens].filter(Boolean).join(' · ');

  add('m_vogue', 'Vogue Cover', 'Magazine', (cv, img, d) => {
    const H = W * 1.3, c = setup(cv, W, H, '#000'); cover(c, img, 0, 0, W, H); grad(c, 0, 450, '#0009', '#0000'); grad(c, H - 460, H, '#0000', '#000c');
    tx(c, ttl(d, 'VOGUE').toUpperCase(), W / 2, 250, 230, { a: 'center', f: SERIF, c: '#fff', s: -6 }); tx(c, (d.date || '2026') + '   ·   ISSUE 01', W / 2, 312, 22, { a: 'center', c: '#fff', s: 6, w: 600 });
    tx(c, 'THE LIGHT ISSUE', 70, H - 230, 56, { f: SERIF, c: '#fff' }); tx(c, sub(d), 70, H - 170, 26, { c: '#fffd' }); tx(c, line(d), 70, H - 125, 24, { c: '#fffb' }); lg(c, d, true, W - 70, H - 200, 64, 'right');
  });
  add('m_closer', 'Closer', 'Magazine', (cv, img, d) => {
    const H = W * 1.3, c = setup(cv, W, H, '#dcdbd7'); cover(c, img, 0, 230, W, H - 230); tx(c, ttl(d, 'CLOSER').toLowerCase(), W / 2, 640, 560, { a: 'center', f: COND, c: '#111', s: -10 });
    tx(c, cam(d), 60, H - 110, 22, { w: 700, c: '#fff' }); tx(c, line(d), 60, H - 75, 20, { c: '#fffd' }); tx(c, d.date || '', W - 60, H - 75, 20, { a: 'right', c: '#fffd' });
  });
  add('m_spread', 'Spread', 'Magazine', (cv, img, d) => {
    const H = W * .72, c = setup(cv, W, H, '#f5f1e8'); cover(c, img, 0, 0, W / 2, H);
    tx(c, ttl(d, 'Untitled'), W / 2 + 70, 250, 100, { f: SERIF, c: '#1a1a1a' }); c.fillStyle = '#1a1a1a'; c.fillRect(W / 2 + 70, 300, 120, 6);
    tx(c, sub(d), W / 2 + 70, 380, 26, { c: '#555' }); tx(c, line(d), W / 2 + 70, 430, 24, { c: '#777' }); tx(c, (d.author ? 'Words & photos — ' + d.author : ''), W / 2 + 70, H - 120, 24, { f: SERIF, c: '#444' }); tx(c, d.date || '', W - 70, H - 70, 22, { a: 'right', c: '#999' }); lg(c, d, false, W / 2 + 70, H - 220, 50, 'left');
  });
  add('m_issue', 'Issue 01', 'Magazine', (cv, img, d, o) => {
    const p = 70 * o.pad, H = W * 1.3, c = setup(cv, W, H, o.bg || '#efe9dc'); cover(c, img, p + 50, p, W - p * 2 - 50, H - p * 2);
    c.save(); c.translate(p + 14, H - p); c.rotate(-Math.PI / 2); tx(c, 'ISSUE 01  —  ' + (d.date || '2026') + '  —  ' + cam(d).toUpperCase(), 0, 0, 20, { c: '#222', w: 700, s: 5 }); c.restore();
    grad(c, H - 520, H - p, '#0000', '#000b'); tx(c, ttl(d, 'Issue'), p + 110, H - p - 90, 120, { f: SERIF, c: '#fff', w: 400 }); tx(c, line(d), p + 112, H - p - 40, 24, { c: '#fffd' });
  });
  add('m_bw', 'Black & White', 'Magazine', (cv, img, d) => {
    const H = W * 1.25, c = setup(cv, W, H, '#000'); c.filter = 'grayscale(1) contrast(1.15)'; cover(c, img, 0, 0, W, H); c.filter = 'none'; grad(c, H - 560, H, '#0000', '#000d');
    tx(c, ttl(d, 'NOIR').toUpperCase(), 60, H - 150, 330, { f: COND, c: '#fff', s: -4 }); tx(c, sub(d).toUpperCase(), 64, H - 80, 22, { c: '#fff', w: 700, s: 5 }); tx(c, line(d), W - 60, H - 80, 22, { a: 'right', c: '#fffc' });
  });
  add('m_pulse', 'Style Pulse', 'Magazine', (cv, img, d, o) => {
    const pal = palette(img, 3), H = W * 1.35, c = setup(cv, W, H, o.bg || pal[0]); c.fillStyle = '#0003'; c.fillRect(0, 0, W, H);
    tx(c, ttl(d, 'Style Pulse'), W / 2, 200, 140, { a: 'center', c: '#fff', w: 700 }); tx(c, (d.date || 'SEASON 2026') + '', W / 2, 260, 24, { a: 'center', c: '#fffc', s: 4 });
    c.save(); c.shadowColor = '#0006'; c.shadowBlur = 40; pic(c, img, 100, 330, W - 200, H - 330 - 220, 60 * o.radius); c.restore();
    tx(c, cam(d), W / 2, H - 140, 40, { a: 'center', c: '#fff', w: 700 }); tx(c, line(d), W / 2, H - 85, 24, { a: 'center', c: '#fffd' });
  });
  add('m_explore', 'Explore', 'Magazine', (cv, img, d) => {
    const H = W * 1.3, c = setup(cv, W, H, '#000'); cover(c, img, 0, 0, W, H); grad(c, 0, 400, '#0008', '#0000');
    c.strokeStyle = '#ffd400'; c.lineWidth = 16; c.strokeRect(50, 50, W - 100, H - 100); tx(c, ttl(d, 'EXPLORE').toUpperCase(), 90, 270, 230, { f: COND, c: '#fff' });
    c.fillStyle = '#ffd400'; c.fillRect(0, H - 190, 560, 90); tx(c, cam(d).toUpperCase(), 40, H - 128, 30, { c: '#111', w: 800, s: 3 }); tx(c, line(d), 90, H - 60, 24, { c: '#fff', w: 600 });
  });
  add('m_poster', 'Big Poster', 'Magazine', (cv, img, d) => {
    const H = W * 1.5, c = setup(cv, W, H, '#000'); cover(c, img, 0, 0, W, H); grad(c, H * .45, H, '#0000', '#000e');
    tx(c, ttl(d, 'POSTER').toUpperCase(), 70, H - 230, 300, { f: COND, c: '#fff', s: -3 }); c.fillStyle = '#fff'; c.fillRect(70, H - 190, W - 140, 3); tx(c, sub(d), 70, H - 130, 28, { c: '#fff', w: 600 }); tx(c, line(d), 70, H - 85, 24, { c: '#fffc' }); lg(c, d, true, W - 70, H - 160, 64, 'right');
  });
  add('m_look', 'Lookbook', 'Magazine', (cv, img, d, o) => {
    const p = 150 * o.pad, pw = W - p * 2, ph = dim(img, pw), H = p + 110 + ph + 190, c = setup(cv, W, H, o.bg || '#fff'); tx(c, ttl(d, 'LOOKBOOK').toUpperCase(), W / 2, 100, 30, { a: 'center', w: 700, s: 18 });
    pic(c, img, p, 150, pw, ph, 0); tx(c, 'No. 01', p, 150 + ph + 70, 22, { f: SERIF, c: '#222' }); tx(c, sub(d), W / 2, 150 + ph + 70, 20, { a: 'center', c: '#777', s: 2 }); tx(c, d.date || '', W - p, 150 + ph + 70, 22, { a: 'right', c: '#777' }); tx(c, line(d), W / 2, 150 + ph + 120, 18, { a: 'center', c: '#aaa', s: 3 });
  });
  add('m_news', 'Newspaper', 'Magazine', (cv, img, d, o) => {
    const p = 70 * o.pad, pw = W - p * 2, ph = dim(img, pw), H = 330 + ph + 220, c = setup(cv, W, H, o.bg || '#efeadf'); c.fillStyle = '#111';
    tx(c, ('THE ' + ttl(d, 'FRAME') + ' TIMES').toUpperCase(), W / 2, 150, 100, { a: 'center', f: SERIF, w: 700, c: '#111' }); c.fillRect(p, 190, pw, 4); c.fillRect(p, 202, pw, 1.5); tx(c, (d.date || '2026') + '   ·   VOL. 1   ·   FREE', W / 2, 250, 20, { a: 'center', f: MONO, c: '#333', s: 3 });
    c.save(); c.filter = 'grayscale(.85) contrast(1.05)'; pic(c, img, p, 290, pw, ph, 0); c.restore(); tx(c, 'Fig. 1 — ' + sub(d) + ' ' + line(d), p, 290 + ph + 50, 20, { f: MONO, c: '#444' });
  });
  add('m_duo', 'Duo Tone', 'Magazine', (cv, img, d, o) => {
    const pal = palette(img, 2), H = W * 1.25, c = setup(cv, W, H, o.bg || pal[1]); cover(c, img, 0, 0, W, H * .78);
    tx(c, ttl(d, 'Duo'), 70, H * .78 + 150, 130, { f: SERIF, c: '#fff', w: 400 }); tx(c, sub(d), 74, H * .78 + 205, 26, { c: '#fffd' }); tx(c, line(d), 74, H * .78 + 250, 22, { c: '#fffb' }); lg(c, d, true, W - 70, H * .78 + 90, 70, 'right');
  });
  add('neon', 'Neon Edge', 'Fun', (cv, img, d, o) => {
    const col = palette(img, 1)[0], p = 90 * o.pad, pw = W - p * 2, ph = dim(img, pw), c = setup(cv, W, p + ph + 220, o.bg || '#07070a');
    c.save(); c.shadowColor = col; c.shadowBlur = 50; c.strokeStyle = col; c.lineWidth = 6; rr(c, p - 6, p - 6, pw + 12, ph + 12, 30); c.stroke(); c.stroke(); c.restore(); pic(c, img, p, p, pw, ph, 26);
    tx(c, cam(d).toUpperCase(), W / 2, p + ph + 110, 36, { a: 'center', c: '#fff', w: 700, s: 8 }); tx(c, line(d), W / 2, p + ph + 160, 22, { a: 'center', c: '#fff9', s: 3 });
  });
  add('stamp', 'Stamp Edge', 'Fun', (cv, img, d, o) => {
    const p = 110 * o.pad, pw = W - p * 2, ph = dim(img, pw), H = p * 2 + ph + 80, c = setup(cv, W, H, o.bg || '#e7e1d2'); c.fillStyle = '#fff'; c.fillRect(40, 40, W - 80, H - 80); c.fillStyle = o.bg || '#e7e1d2';
    for (let x = 40; x < W - 40; x += 40) { c.beginPath(); c.arc(x, 40, 13, 0, 7); c.fill(); c.beginPath(); c.arc(x, H - 40, 13, 0, 7); c.fill(); } for (let y = 40; y < H - 40; y += 40) { c.beginPath(); c.arc(40, y, 13, 0, 7); c.fill(); c.beginPath(); c.arc(W - 40, y, 13, 0, 7); c.fill(); }
    pic(c, img, p, p, pw, ph, 0); tx(c, cam(d), p, p + ph + 60, 28, { w: 700, c: '#333' }); tx(c, line(d), W - p, p + ph + 60, 22, { a: 'right', c: '#666' });
  });
  add('letterbox', 'Letterbox', 'Film', (cv, img, d) => {
    const ph = W * 9 / 16, H = ph + 360, c = setup(cv, W, H, '#000'); cover(c, img, 0, 180, W, ph); tx(c, (d.title || cam(d)).toUpperCase(), W / 2, 110, 28, { a: 'center', c: '#fff', s: 12, w: 600 }); tx(c, line(d), W / 2, 180 + ph + 90, 24, { a: 'center', c: '#bbb', s: 3 }); tx(c, [d.author, d.date].filter(Boolean).join('  ·  '), W / 2, 180 + ph + 140, 20, { a: 'center', c: '#777', s: 2 });
  });
  add('story', 'Rounded Story', 'Modern', (cv, img, d, o) => {
    const H = W * 16 / 9, c = setup(cv, W, H, '#222'); blurBg(c, img, W, H, 90, '#0003'); const p = 90 * o.pad, pw = W - p * 2, ph = Math.min(dim(img, pw), H - 700);
    c.save(); c.shadowColor = '#0007'; c.shadowBlur = 60; c.shadowOffsetY = 24; pic(c, img, p, (H - ph) / 2 - 60, pw, ph, 70 * (.3 + o.radius)); c.restore();
    lg(c, d, true, W / 2, (H + ph) / 2 + 10, 60, 'center'); tx(c, cam(d), W / 2, (H + ph) / 2 + 150, 40, { a: 'center', c: '#fff', w: 700 }); tx(c, line(d), W / 2, (H + ph) / 2 + 205, 26, { a: 'center', c: '#fffc' });
  });
  window.CATS = ['All', 'Classic', 'Minimal', 'Modern', 'Magazine', 'Film', 'Swatch', 'Ticket', 'Fun', 'My Frames'];
})();
