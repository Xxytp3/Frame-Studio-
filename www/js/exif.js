/* tiny JPEG EXIF reader */
window.readExif = async function (file) {
  const out = {};
  try {
    const buf = await file.slice(0, 262144).arrayBuffer();
    const v = new DataView(buf);
    if (v.getUint16(0) !== 0xffd8) return out;
    let p = 2;
    while (p < v.byteLength - 4) {
      const m = v.getUint16(p), len = v.getUint16(p + 2);
      if (m === 0xffe1 && v.getUint32(p + 4) === 0x45786966) { parse(v, p + 10, out); break; }
      if ((m & 0xff00) !== 0xff00) break;
      p += 2 + len;
    }
  } catch (e) {}
  return out;
};
function parse(v, t, o) {
  const le = v.getUint16(t) === 0x4949;
  const u16 = (x) => v.getUint16(x, le), u32 = (x) => v.getUint32(x, le);
  const str = (x, n) => { let s = ''; for (let i = 0; i < n; i++) { const c = v.getUint8(x + i); if (!c) break; s += String.fromCharCode(c); } return s.trim(); };
  const val = (e) => {
    const type = u16(e + 2), n = u32(e + 4);
    const size = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 }[type] || 1;
    const at = size * n > 4 ? t + u32(e + 8) : e + 8;
    if (type === 2) return str(at, n);
    if (type === 3) return u16(at);
    if (type === 4) return u32(at);
    if (type === 5) return u32(at) / (u32(at + 4) || 1);
    return null;
  };
  const ifd = (off, fn) => { const n = u16(t + off); for (let i = 0; i < n; i++) fn(u16(t + off + 2 + i * 12), t + off + 2 + i * 12); };
  let exifOff = 0;
  ifd(u32(t + 4), (tag, e) => {
    if (tag === 0x010f) o.make = val(e);
    if (tag === 0x0110) o.model = val(e);
    if (tag === 0x0132) o.date = val(e);
    if (tag === 0x8769) exifOff = val(e);
  });
  if (exifOff) ifd(exifOff, (tag, e) => {
    if (tag === 0x829a) { const s = val(e); o.shutter = s >= 1 ? String(Math.round(s * 10) / 10) : '1/' + Math.round(1 / s); }
    if (tag === 0x829d) o.f = Math.round(val(e) * 10) / 10;
    if (tag === 0x8827) o.iso = val(e);
    if (tag === 0x9003) o.date = val(e);
    if (tag === 0x920a) o.focal = Math.round(val(e));
    if (tag === 0xa405) o.focal35 = val(e);
    if (tag === 0xa434) o.lens = val(e);
  });
  if (o.date) { const m = o.date.match(/(\d{4}):(\d\d):(\d\d)/); if (m) o.date = `${m[1]}.${m[2]}.${m[3]}`; }
}
