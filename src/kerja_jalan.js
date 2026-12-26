'use strict';
// Gambar kerja: drainase U-ditch, jalan paving, dan jalan cor beton (lihat kerja.js untuk alat gambarnya).
const { KERJA, LEBAR, Lembar, m, persen } = require('./kerja.js');
const ya = v => v === 'Ya';
const JALAN = 'Tidak berskala (NTS), arah tegak diperbesar. Semua ukuran dalam meter.';

// ===== U-DITCH =====
const GU = d => {
  const [, a, b] = String(d.uk).match(/(\d+)x(\d+)/) || [0, 40, 40];
  const q = { B: a / 100, H: b / 100, tw: +d.tw, tlk: +d.tlk, tps: +d.tps, ul: ya(d.urg) ? +d.ul : 0, tutup: ya(d.tutup), L: +d.L };
  q.hb = q.B / 2 + q.tw;
  q.Ho = q.H + q.tw;
  q.yb = q.tlk + q.tps;
  q.top = q.yb + q.Ho; // = kedalaman galian
  q.W = q.hb + q.ul;
  q.tu = Math.min(+d.tu || q.Ho, q.top);
  q.dasar = 0; // sirtu mengisi galian sampai dasar
  q.leb = Math.min(0.05, q.ul); // lantai kerja sedikit lebih lebar dari U-ditch
  q.uk = m(q.B) + ' x ' + m(q.H) + ' x 1,20';
  q.tt = 0.07; // tebal tutup hanya lambang
  q.mutu = String(d.mutu).replace('.', ',');
  q.tipe = d.tipe;
  q.i = +d.slope;
  return q;
};
const profilU = q => [
  [-q.hb, q.yb],
  [q.hb, q.yb],
  [q.hb, q.top],
  [q.hb - q.tw, q.top],
  [q.hb - q.tw, q.yb + q.tw],
  [-q.hb + q.tw, q.yb + q.tw],
  [-q.hb + q.tw, q.top],
  [-q.hb, q.top],
];
KERJA.uditch = {
  melintang(cc, d) {
    const S = new Lembar(cc),
      q = GU(d);
    const s = Math.min((LEBAR - 200 - 110) / (2 * q.W), 370 / (q.top + 0.1));
    S.sumbu(200 + (LEBAR - 310) / 2, 80 + (370 + q.top * s) / 2, s);
    const X = v => S.X(v),
      Y = v => S.Y(v);
    for (const a of [-1, 1]) {
      const e = X(a * q.W);
      S.garis(e, Y(q.top), e, Y(0), 1, [6, 4]);
      S.muka(e, e + a * 24, Y(q.top));
      if (q.ul) S.kotak(a > 0 ? q.hb : -q.W, q.dasar, q.ul, q.top - q.dasar - (q.tu < q.Ho ? q.Ho - q.tu : 0), { isi: 'sirtu', w: 0.8 });
    }
    S.garis(X(-q.W), Y(0), X(q.W), Y(0), 1, [6, 4]);
    S.kotak(-q.hb - q.leb, 0, 2 * (q.hb + q.leb), q.tps, { isi: 'pasir', putih: true, w: 1 });
    S.kotak(-q.hb - q.leb, q.tps, 2 * (q.hb + q.leb), q.tlk, { isi: 'beton', putih: true, w: 1.2 });
    S.bidang(profilU(q), { isi: 'pracetak', putih: true, w: 2 });
    if (q.tutup) S.kotak(-q.hb - 0.02, q.top, 2 * q.hb + 0.04, q.tt, { isi: 'pracetak', putih: true, w: 1.8 });
    S.garis(X(0), Y(q.top + q.tt) - 14, X(0), Y(q.yb + q.tw), 0.6, [14, 3, 2, 3]);
    S.teks(X(-q.W) - 13, Y(q.top) - 9, 'M.T.', { size: 10 });
    const b0 = Y(0),
      bw = q.ul ? [-q.W, -q.hb, q.hb, q.W] : [-q.hb, q.hb];
    S.ukurH(bw, b0 + 34, b0 + 8);
    if (q.ul) S.ukurH([-q.W, q.W], b0 + 58, b0 + 40);
    S.ukurH([-q.hb, -q.hb + q.tw, q.hb - q.tw, q.hb], Y(q.top + q.tt) - 28, Y(q.top + q.tt) - 6);
    const xr = X(q.W) + 40;
    S.ukurV([0, q.top], xr + 44, X(q.W) + 28);
    S.ukurV([0, q.tps, q.yb, q.yb + q.tw, q.top], xr, X(q.W) + 6);
    const K = [
      { px: X(-q.hb + q.tw / 2), py: Y(q.yb + q.Ho * 0.6), t: ['U-ditch pracetak', q.uk] },
      { px: X(-q.hb + 0.03), py: Y(q.tps + q.tlk / 2), t: ['Lantai kerja ' + q.mutu, 't = ' + m(q.tlk)] },
      { px: X(-q.hb + 0.06), py: Y(q.tps / 2), t: 'Pasir urug t = ' + m(q.tps) },
    ];
    if (q.tutup) K.push({ px: X(-q.hb + 0.05), py: Y(q.top + q.tt / 2), t: 'Tutup U-ditch tipe ' + q.tipe });
    if (q.ul) K.push({ px: X(-q.W + q.ul * 0.35), py: Y(q.yb + Math.min(q.tu, q.Ho) * 0.7), t: 'Urugan sirtu dipadatkan' });
    S.deret(K, 166, 50, b0 + 40, 'kiri');
    S.judul('POTONGAN MELINTANG A-A');
    return S;
  },
  memanjang(cc, d) {
    const S = new Lembar(cc),
      q = GU(d);
    const x0 = 165,
      x1 = LEBAR - 100,
      s = Math.min(300 / (q.top + q.tt), (x1 - x0) / 3.3),
      sy = Math.min(300 / (q.top + q.tt), s * 2.5),
      Lg = (x1 - x0) / s;
    S.sumbu(x0, 95 + (300 + q.top * sy) / 2, s, sy);
    const Y = v => S.Y(v);
    S.kotak(0, 0, Lg, q.tps, { isi: 'pasir', w: 1 });
    S.kotak(0, q.tps, Lg, q.tlk, { isi: 'beton', w: 1.2 });
    S.kotak(0, q.yb + q.tw, Lg, q.H, { w: 1 }); // muka dalam dinding (terlihat)
    S.kotak(0, q.yb, Lg, q.tw, { isi: 'pracetak', w: 1.8 });
    const sb = [];
    for (let x = 0.5; x < Lg; x += 1.2) sb.push(x);
    sb.forEach(x => S.garis(S.X(x), Y(q.yb), S.X(x), Y(q.top), 2.2));
    if (q.tutup) {
      S.kotak(0, q.top, Lg, q.tt, { isi: 'pracetak', putih: true, w: 1.6 });
      for (let x = 0.5; x < Lg; x += 0.6) S.garis(S.X(x), Y(q.top), S.X(x), Y(q.top + q.tt), 1.2);
    }
    S.potong(S.X((sb[1] + sb[2]) / 2), Y(q.top + q.tt), Y(0));
    S.ukurH(sb.slice(0, 2), Y(q.top + q.tt) - 28, Y(q.top + q.tt) - 6);
    S.ukurV([0, q.top], x1 + 72, x1 + 52);
    S.ukurV([0, q.tps, q.yb, q.yb + q.tw, q.top], x1 + 30, x1 + 6);
    const yb = Y(0) + 34;
    S.ukurTotal(x0, x1, yb, Y(0) + 8, 'panjang total ' + m(q.L) + ' (digambar sebagian)');
    const xm = (x0 + x1) / 2;
    S.panah(xm - 60, yb + 24, xm + 60, yb + 24);
    S.teks(xm, yb + 38, 'arah aliran, kemiringan dasar ' + persen(q.i) + (q.i < 0.003 ? '' : ' (minimal 0,3%)'));
    const K = [
      { px: x0 + 16, py: Y(q.yb + q.tw + q.H * 0.6), t: ['Dinding U-ditch', '(muka dalam)'] },
      { px: S.X(sb[0]), py: Y(q.yb + q.tw + q.H * 0.25), t: ['Sambungan U-ditch', 'diisi spesi'] },
      { px: x0 + 22, py: Y(q.yb + q.tw / 2), t: 'Pelat dasar U-ditch' },
      { px: x0 + 30, py: Y(q.tps + q.tlk / 2), t: 'Lantai kerja t = ' + m(q.tlk) },
      { px: x0 + 38, py: Y(q.tps / 2), t: 'Pasir urug t = ' + m(q.tps) },
    ];
    if (q.tutup) K.push({ px: x0 + 12, py: Y(q.top + q.tt / 2), t: 'Tutup U-ditch' });
    S.deret(K, 138, 60, Y(0) + 60, 'kiri');
    S.judul('POTONGAN MEMANJANG B-B', sy > s * 1.05 ? JALAN : undefined);
    return S;
  },
  denah(cc, d) {
    const S = new Lembar(cc),
      q = GU(d);
    const x0 = 165,
      x1 = LEBAR - 92,
      s = Math.min(310 / (2 * q.W), (x1 - x0) / 4),
      Lg = (x1 - x0) / s;
    S.sumbu(x0, 245, s);
    const Y = v => S.Y(v);
    if (q.ul) for (const y of [-q.W, q.hb]) S.kotak(0, y, Lg, q.ul, { isi: 'sirtu', w: 1 });
    S.kotak(0, -q.hb, Lg, 2 * q.hb, { putih: true, w: 1.8 });
    for (const y of [-1, 1]) {
      S.kotak(0, y > 0 ? q.hb - q.tw : -q.hb, Lg, q.tw, { isi: 'pracetak', w: 1.2 });
    }
    const sb = [];
    for (let x = 0.5; x < Lg; x += 1.2) sb.push(x);
    sb.forEach(x => S.garis(S.X(x), Y(q.hb), S.X(x), Y(-q.hb), 1.8));
    const xt = sb[1] || Lg * 0.4;
    if (q.tutup) {
      S.kotak(0, -q.hb - 0.02, xt, 2 * q.hb + 0.04, { putih: true, isi: 'pracetak', w: 1.8 });
      for (let x = 0.5; x < xt; x += 0.6) S.garis(S.X(x), Y(q.hb + 0.02), S.X(x), Y(-q.hb - 0.02), 1.4);
    }
    S.tandaB(x0, x1, Y(0));
    const xc = S.X(xt) + 14;
    S.panah(xc, Y(0) - Math.min(16, q.B * s * 0.25), xc + 70, Y(0) - Math.min(16, q.B * s * 0.25), 1.6);
    S.teks(xc + 38, Y(0) + Math.min(14, q.B * s * 0.25), 'arah aliran', { latar: true, size: 10.5 });
    S.potong(x0 + (x1 - x0) * 0.72, Y(q.W), Y(-q.W));
    S.tandaA(x0 + (x1 - x0) * 0.87, Y(q.W), Y(-q.W));
    const ys = [-q.hb, -q.hb + q.tw, q.hb - q.tw, q.hb];
    if (q.ul) {
      ys.unshift(-q.W);
      ys.push(q.W);
    }
    S.ukurV([ys[0], ys[ys.length - 1]], x1 + 78, x1 + 46);
    S.ukurV(ys, x1 + 40, x1 + 6);
    S.ukurH(sb.slice(0, 2), Y(q.W) - 28, Y(q.W) - 6);
    S.ukurTotal(x0, x1, Y(-q.W) + 50, Y(-q.W) + 8, 'panjang total ' + m(q.L) + ' (digambar sebagian)');
    const K = [
      { px: S.X(sb[1] + 0.25), py: Y(-q.hb + q.tw / 2), t: ['Dinding U-ditch', 't = ' + m(q.tw)] },
      { px: S.X(sb[0]), py: Y(-q.hb * 0.5), t: ['Sambungan', 'tiap 1,20'] },
    ];
    if (q.tutup) K.push({ px: x0 + 14, py: Y(q.hb * 0.55), t: ['Tutup U-ditch', '(sebagian dibuka', 'pada gambar)'] });
    if (q.ul) K.push({ px: x0 + 8, py: Y(q.hb + q.ul / 2), t: 'Urugan sirtu' });
    S.deret(K, 128, 50, Y(-q.W) + 10, 'kiri');
    S.judul('DENAH (TAMPAK ATAS)');
    return S;
  },
  detail(cc, d) {
    const S = new Lembar(cc),
      q = GU(d);
    const sambung = c => {
      // potongan memanjang di sekitar sambungan
      const s = Math.min(230 / (q.yb + q.tw + 0.25), 620),
        xm = c.x + c.w / 2 + 40,
        h = Math.min(q.H, 0.25);
      S.sumbu(xm, c.y + 330, s);
      const w = 105 / s,
        Y = v => S.Y(v),
        X = v => S.X(v);
      S.kotak(-w, 0, 2 * w, q.tps, { isi: 'pasir', w: 1 });
      S.kotak(-w, q.tps, 2 * w, q.tlk, { isi: 'beton', w: 1.2 });
      for (const a of [-1, 1]) {
        const x = a > 0 ? 6 / s : -w;
        S.kotak(x, q.yb + q.tw, w - 6 / s, h, { w: 1 });
        S.kotak(x, q.yb, w - 6 / s, q.tw, { isi: 'pracetak', w: 1.8 });
      }
      S.bidangPx(
        [
          [X(0) - 6, Y(q.yb)],
          [X(0) + 6, Y(q.yb)],
          [X(0) + 6, Y(q.yb + q.tw + h)],
          [X(0) - 6, Y(q.yb + q.tw + h)],
        ],
        { isi: 'spesi', putih: true, w: 1.2 },
      );
      S.potong2(X(-w), X(w), Y(q.yb + q.tw + h));
      S.ukurV([0, q.tps, q.yb, q.yb + q.tw], X(w) + 34, X(w) + 6);
      S.deret(
        [
          { px: X(0), py: Y(q.yb + q.tw + h * 0.65), t: ['Spesi', 'sambungan'] },
          { px: X(-w * 0.7), py: Y(q.yb + q.tw + h * 0.3), t: ['Dinding', 'U-ditch'] },
          { px: X(-w * 0.8), py: Y(q.yb + q.tw / 2), t: 'Pelat dasar' },
          { px: X(-w * 0.86), py: Y(q.tps + q.tlk / 2), t: 'Lantai kerja' },
          { px: X(-w * 0.92), py: Y(q.tps / 2), t: 'Pasir urug' },
        ],
        c.x + 92,
        c.y + 60,
        c.y + 390,
      );
      return 'SAMBUNGAN ANTAR U-DITCH (MEMANJANG)';
    };
    const tutup = c => {
      const s = Math.min(205 / (2 * q.hb), 200 / (q.Ho + 0.1));
      S.sumbu(c.x + c.w / 2 + 18, c.y + 330 + q.yb * s, s);
      const Y = v => S.Y(v),
        X = v => S.X(v);
      S.bidang(profilU(q), { isi: 'pracetak', w: 2 });
      if (q.tutup) S.kotak(-q.hb - 0.02, q.top, 2 * q.hb + 0.04, q.tt, { isi: 'pracetak', putih: true, w: 1.8 });
      const at = q.top + (q.tutup ? q.tt : 0);
      S.ukurH([-q.hb, -q.hb + q.tw, q.hb - q.tw, q.hb], Y(at) - 28, Y(at) - 6);
      S.ukurH([-q.hb, q.hb], Y(q.yb) + 30, Y(q.yb) + 6);
      S.ukurV([q.yb, q.yb + q.tw, q.top], X(q.hb) + 32, X(q.hb) + 6);
      const K = [{ px: X(-q.hb + q.tw / 2), py: Y(q.yb + q.Ho * 0.45), t: ['U-ditch', 'pracetak'] }];
      if (q.tutup) K.push({ px: X(-q.hb + q.tw), py: Y(q.top + q.tt / 2), t: ['Tutup tipe ' + q.tipe] });
      S.deret(K, c.x + 86, c.y + 60, c.y + 390);
      S.teks(c.x + c.w / 2, c.y + 440, 'panjang tiap U-ditch 1,20' + (q.tutup ? '; tebal tutup sesuai pabrik' : ''), { size: 10.5 });
      return 'UKURAN U-DITCH ' + q.uk;
    };
    S.petak([sambung, tutup]);
    S.judul('GAMBAR DETAIL');
    return S;
  },
};
// ===== lapisan jalan (paving dan cor) =====
const bahuPx = (S, a, x0, bh, y0, th) =>
  S.bidang(
    [
      [a * x0, y0],
      [a * (x0 + bh), y0],
      [a * (x0 + bh), y0 + th - 0.04 * bh],
      [a * x0, y0 + th],
    ],
    { isi: 'sirtu', putih: true, w: 0.9 },
  );

// ===== JALAN PAVING =====
const GP = d => {
  const tp = parseInt(d.tebal) / 100,
    cor = d.kst === 'Cor setempat',
    k = String(cor ? d.kcs : d.kst)
      .split('x')
      .map(v => +v / 100);
  const sisi = d.sisi === 'Tidak ada' ? [] : d.sisi === 'Satu sisi' ? [-1] : [-1, 1];
  const q = {
    B: +d.Bj,
    h: +d.Bj / 2,
    tp,
    tr: tp > 0.07 ? 0.096 : 0.06, // pasir perata sesuai koefisien AHSP 7.1.1
    tur: ya(d.urg) ? +d.tur : 0,
    lur: +d.lur || +d.Bj,
    bh: ya(d.bahu) ? +d.bh : 0,
    th: +d.th,
    cor,
    kb: k[0],
    kh: k[1],
    kp: cor ? 0 : k[2],
    sisi,
    L: +d.L,
    mutu: String(d.mutu).replace(' MPa', ''),
    topi: 0.15, // lebar lambang topi uskup
  };
  q.yp = q.tur + q.tr;
  q.top = q.yp + tp;
  q.tk = a => (sisi.includes(a) ? q.kb : 0);
  q.x = a => q.h + q.tk(a) + q.bh;
  q.ukK = cor ? m(q.kb) + ' x ' + m(q.kh) : m(q.kb) + ' x ' + m(q.kh) + ' x ' + m(q.kp);
  return q;
};
// batas melintang dari kiri ke kanan
const batasJalan = q => {
  const xs = [];
  if (q.bh) xs.push(-q.x(-1));
  if (q.tk(-1)) xs.push(-q.h - q.kb);
  xs.push(-q.h, q.h);
  if (q.tk(1)) xs.push(q.h + q.kb);
  if (q.bh) xs.push(q.x(1));
  return xs;
};
KERJA.paving = {
  melintang(cc, d) {
    const S = new Lembar(cc),
      q = GP(d);
    S.nama = { pasir: 'Pasir perata' };
    const lb = q.x(-1) + q.x(1),
      s = (LEBAR - 175 - 100) / Math.max(lb, q.lur),
      sy = Math.min(s * 6, 215 / q.top);
    S.sumbu(175 + q.x(-1) * s + Math.max(0, (LEBAR - 275 - lb * s) / 2), 130 + (215 + q.top * sy) / 2, s, sy);
    const X = v => S.X(v),
      Y = v => S.Y(v);
    if (q.tur) S.kotak(-q.lur / 2, 0, q.lur, q.tur, { isi: 'sirtu', w: 1 });
    S.kotak(-q.h, q.tur, q.B, q.tr, { isi: 'pasir', putih: true, w: 1 });
    S.kotak(-q.h, q.yp, q.B, q.tp, { isi: 'paving', putih: true, w: 1.6 });
    for (const a of [-1, 1]) {
      S.kotak(a > 0 ? q.h - q.topi : -q.h, q.yp, q.topi, q.tp, { putih: true, w: 1.6 });
      if (q.tk(a)) S.kotak(a > 0 ? q.h : -q.h - q.kb, q.top - q.kh, q.kb, q.kh, { isi: q.cor ? 'beton' : 'pracetak', putih: true, w: 1.8 });
      if (q.bh) bahuPx(S, a, q.h + q.tk(a), q.bh, q.tur, q.th);
    }
    const b0 = Math.max(Y(0), Y(q.top - (q.sisi.length ? q.kh : 0)));
    S.muka(X(-Math.max(q.x(-1), q.lur / 2)) - 14, X(Math.max(q.x(1), q.lur / 2)) + 14, Y(0));
    S.garis(X(0), Y(q.top) - 16, X(0), Y(0), 0.6, [14, 3, 2, 3]);
    const xs = batasJalan(q);
    S.ukurH(xs, b0 + 40, b0 + 12);
    if (xs.length > 2) S.ukurH([xs[0], xs[xs.length - 1]], b0 + 64, b0 + 46);
    const xr = X(q.x(1)) + 34;
    if (q.sisi.length) S.ukurV([q.top - q.kh, q.top], xr + 40, xr + 8);
    S.ukurV(q.tur ? [0, q.tur, q.yp, q.top] : [q.tur, q.yp, q.top], xr, X(q.x(1)) + 6);
    const L0 = -q.h,
      K = [
        { px: X(L0 + q.topi / 2), py: Y(q.yp + q.tp * 0.7), t: 'Pengunci topi uskup' },
        { px: X(L0 + q.topi + 0.18), py: Y(q.yp + q.tp * 0.35), t: ['Paving block t = ' + m(q.tp), "f'c " + q.mutu + ' MPa'] },
        { px: X(L0 + 0.45), py: Y(q.tur + q.tr / 2), t: 'Pasir perata t = ' + m(q.tr) },
      ];
    if (q.tur) K.push({ px: X(L0 + 0.55), py: Y(q.tur * 0.4), t: ['Urugan sirtu dipadatkan', 't = ' + m(q.tur)] });
    if (q.tk(-1))
      K.push({ px: X(L0 - q.kb / 2), py: Y(q.top - q.kh * 0.12), t: [q.cor ? 'Kanstin cor setempat' : 'Kanstin pracetak', q.ukK] });
    if (q.bh) K.push({ px: X(-q.x(-1) + q.bh * 0.3), py: Y(q.tur + q.th * 0.45), t: ['Bahu jalan sirtu', 't = ' + m(q.th)] });
    S.deret(K, 148, 60, b0 + 50, 'kiri');
    if (Math.abs(q.lur - q.B) > 0.0005 && q.tur) S.teks(X(0), b0 + 88, '(lebar urugan sirtu ' + m(q.lur) + ')', { size: 10.5 });
    S.judul('POTONGAN MELINTANG A-A', JALAN);
    return S;
  },
  memanjang(cc, d) {
    const S = new Lembar(cc),
      q = GP(d);
    S.nama = { pasir: 'Pasir perata' };
    const x0 = 170,
      x1 = LEBAR - 90,
      s = 120,
      Lg = (x1 - x0) / s,
      sy = Math.min(600, 215 / q.top);
    S.sumbu(x0, 130 + (215 + q.top * sy) / 2, s, sy);
    const Y = v => S.Y(v);
    if (q.tur) S.kotak(0, 0, Lg, q.tur, { isi: 'sirtu', w: 1 });
    S.kotak(0, q.tur, Lg, q.tr, { isi: 'pasir', w: 1 });
    S.kotak(0, q.yp, Lg, q.tp, { isi: 'paving', w: 1.6 });
    for (let x = 0.2; x < Lg; x += 0.2) S.garis(S.X(x), Y(q.yp), S.X(x), Y(q.top), 1.2);
    S.muka(x0 - 14, x1 + 14, Y(0));
    S.potong(x0 + (x1 - x0) * 0.62, Y(q.top), Y(0));
    S.ukurV(q.tur ? [0, q.tur, q.yp, q.top] : [0, q.yp, q.top], x1 + 34, x1 + 6);
    S.ukurV([0, q.top], x1 + 72, x1 + 52);
    S.ukurTotal(x0, x1, Y(0) + 44, Y(0) + 12, 'panjang jalan ' + m(q.L) + ' (digambar sebagian)');
    const K = [
      { px: x0 + 12, py: Y(q.yp + q.tp / 2), t: ['Paving block t = ' + m(q.tp), "f'c " + q.mutu + ' MPa'] },
      { px: x0 + 24, py: Y(q.tur + q.tr / 2), t: 'Pasir perata t = ' + m(q.tr) },
    ];
    if (q.tur) K.push({ px: x0 + 36, py: Y(q.tur / 2), t: ['Urugan sirtu dipadatkan', 't = ' + m(q.tur)] });
    S.deret(K, 143, 60, Y(0) + 30, 'kiri');
    S.teks((x0 + x1) / 2, Y(0) + 72, 'tanah dasar diratakan dan dipadatkan', { size: 10.5 });
    S.judul('POTONGAN MEMANJANG B-B', JALAN);
    return S;
  },
  denah(cc, d) {
    const S = new Lembar(cc),
      q = GP(d);
    S.nama = { pasir: 'Pasir perata' };
    const x0 = 165,
      x1 = LEBAR - 92,
      lb = q.x(-1) + q.x(1),
      s = Math.min(340 / lb, 110),
      Lg = (x1 - x0) / s;
    // sisi kiri potongan melintang = sisi atas denah
    S.sumbu(x0, 80 + 170 + ((q.x(-1) - q.x(1)) / 2) * s, s);
    const Y = v => S.Y(v),
      at = a => (a < 0 ? 1 : -1); // sisi -1 digambar di atas
    for (const a of [-1, 1]) {
      const z = at(a),
        pita = (y1, y2, o) => S.kotak(0, z > 0 ? y1 : -y2, Lg, y2 - y1, o);
      if (q.bh) pita(q.h + q.tk(a), q.x(a), { isi: 'sirtu', w: 1 });
      if (q.tk(a)) {
        pita(q.h, q.h + q.kb, { isi: q.cor ? 'beton' : 'pracetak', w: 1.6 });
        if (q.kp) for (let x = q.kp; x < Lg; x += q.kp) S.garis(S.X(x), Y(z * q.h), S.X(x), Y(z * (q.h + q.kb)), 1.2);
      }
    }
    // paving: susunan bata, tepi dikunci topi uskup
    const g = S.g,
      yi = q.h - q.topi,
      nb = Math.max(1, Math.round((2 * yi) / 0.1)),
      t = (2 * yi) / nb;
    g.save();
    S.jalur([
      [x0, Y(yi)],
      [x1, Y(yi)],
      [x1, Y(-yi)],
      [x0, Y(-yi)],
    ]);
    g.clip();
    for (let j = 0; j < nb; j++) {
      const y = yi - j * t;
      S.garis(x0, Y(y), x1, Y(y), 0.45);
      for (let x = j % 2 ? 0.1 : 0; x < Lg; x += 0.2) S.garis(S.X(x), Y(y), S.X(x), Y(y - t), 0.45);
    }
    g.restore();
    for (const z of [-1, 1]) {
      for (let x = 0, k = 0; x < Lg + 0.1; x += 0.1, k++) {
        const xa = Math.min(S.X(x), x1),
          xb = Math.min(S.X(x + 0.1), x1);
        k % 2 ? S.garis(xa, Y(z * q.h), xb, Y(z * yi), 0.6) : S.garis(xa, Y(z * yi), xb, Y(z * q.h), 0.6);
      }
      S.garis(x0, Y(z * yi), x1, Y(z * yi), 0.9);
      S.garis(x0, Y(z * q.h), x1, Y(z * q.h), 1.6);
    }
    S.kotak(0, -q.h, Lg, q.B, { w: 1.6 });
    const ya_ = Y(q.x(-1)),
      yb = Y(-q.x(1));
    S.tandaB(x0, x1, Y(0));
    S.potong(x0 + (x1 - x0) * 0.62, ya_, yb);
    S.tandaA(x0 + (x1 - x0) * 0.85, ya_, yb);
    const ys = batasJalan(q)
      .map(v => -v)
      .sort((a, b) => a - b);
    if (ys.length > 2) S.ukurV([ys[0], ys[ys.length - 1]], x1 + 78, x1 + 46);
    S.ukurV(ys, x1 + 40, x1 + 6);
    if (q.kp && q.sisi.length) S.ukurH([q.kp, 2 * q.kp], ya_ - 24, ya_ - 4);
    S.ukurTotal(x0, x1, yb + 50, yb + 8, 'panjang jalan ' + m(q.L) + ' (digambar sebagian)');
    const K = [
      { px: x0 + 16, py: Y(q.h - q.topi / 2), t: ['Pengunci', 'topi uskup'] },
      { px: x0 + 26, py: Y(q.h * 0.4), t: ['Paving block', 't = ' + m(q.tp)] },
    ];
    if (q.tk(-1)) K.push({ px: x0 + 10, py: Y(q.h + q.kb / 2), t: [q.cor ? 'Kanstin cor' : 'Kanstin', q.ukK] });
    if (q.bh) K.push({ px: x0 + 10, py: Y(q.x(-1) - q.bh / 2), t: 'Bahu jalan sirtu' });
    S.deret(K, 128, 46, yb, 'kiri');
    S.judul('DENAH (TAMPAK ATAS)');
    return S;
  },
  detail(cc, d) {
    const S = new Lembar(cc),
      q = GP(d),
      ada = q.sisi.length > 0;
    S.nama = { pasir: 'Pasir perata' };
    S.petak([
      c => {
        const lk = 0.62,
          ln = (ada ? q.kb : 0) + (q.bh ? 0.3 : 0.12),
          s = Math.min(370 / (lk + ln), 290 / Math.max(q.top, ada ? q.kh + 0.1 : 0));
        S.sumbu(180 + lk * s + (370 - (lk + ln) * s) / 2, c.y + 60 + (300 + q.top * s) / 2, s);
        const X = v => S.X(v),
          Y = v => S.Y(v);
        if (q.tur) S.kotak(-lk, 0, lk, q.tur, { isi: 'sirtu', w: 1 });
        S.kotak(-lk, q.tur, lk, q.tr, { isi: 'pasir', w: 1 });
        S.kotak(-lk, q.yp, lk, q.tp, { isi: 'paving', w: 1.6 });
        for (let x = -q.topi - 0.2; x > -lk; x -= 0.2) S.garis(X(x), Y(q.yp), X(x), Y(q.top), 1.6);
        S.kotak(-q.topi, q.yp, q.topi, q.tp, { putih: true, w: 1.8 });
        const xk = ada ? q.kb : 0,
          bw = q.top - q.kh;
        if (q.bh) {
          S.kotak(xk, q.tur, 0.3, q.th, { isi: 'sirtu', w: 1 });
        }
        if (ada) {
          if (!q.cor) S.kotak(-0.02, bw - 0.03, q.kb + 0.04, 0.03, { isi: 'spesi', putih: true, w: 1 });
          S.kotak(0, bw, q.kb, q.kh, { isi: q.cor ? 'beton' : 'pracetak', putih: true, w: 2 });
          S.ukurH([0, q.kb], Y(q.top) - 28, Y(q.top) - 6);
          S.ukurV([bw, q.top], X(xk + (q.bh ? 0.3 : 0.1)) + 34, X(q.kb) + 4);
        }
        S.garis(X(-lk) - 10, Y(0), X(0), Y(0), 1.4);
        const K = [
          { px: X(-lk * 0.75), py: Y(q.yp + q.tp * 0.5), t: ['Paving block', 't = ' + m(q.tp)] },
          { px: X(-lk * 0.8), py: Y(q.tur + q.tr / 2), t: ['Pasir perata', 't = ' + m(q.tr)] },
          { px: X(-q.topi * 0.6), py: Y(q.yp + q.tp * 0.8), t: ['Pengunci', 'topi uskup'] },
        ];
        if (q.tur) K.push({ px: X(-lk * 0.85), py: Y(q.tur / 2), t: ['Urugan sirtu dipadatkan', 't = ' + m(q.tur)] });
        S.deret(K, X(-lk) - 30, c.y + 40, Y(0) + 30, 'kiri');
        const R = [];
        const xr = X(xk + (q.bh ? 0.3 : 0.1)) + 74;
        if (ada) R.push({ px: X(q.kb * 0.8), py: Y(q.top - q.kh * 0.1), t: [q.cor ? 'Kanstin cor' : 'Kanstin', q.ukK] });
        if (q.bh) R.push({ px: X(xk + 0.2), py: Y(q.tur + q.th * 0.4), t: 'Bahu sirtu' });
        if (ada && !q.cor) R.push({ px: X(q.kb), py: Y(bw - 0.015), t: 'Spesi pasang' });
        S.deret(R, xr, c.y + 40, Y(Math.min(0, bw)) + 30, 'kanan');
        if (ada) S.teks(c.x + c.w / 2, c.y + 18, 'puncak kanstin sejajar permukaan paving', { size: 10.5 });
        return ada ? 'TEPI JALAN, KANSTIN, DAN PENGUNCI TOPI USKUP' : 'TEPI JALAN DAN PENGUNCI TOPI USKUP';
      },
    ]);
    S.judul('GAMBAR DETAIL');
    return S;
  },
};

// ===== JALAN COR BETON =====
const GC = d => {
  const q = {
    B: +d.Bj,
    h: +d.Bj / 2,
    t: +d.tbl,
    tur: ya(d.urg) ? +d.tur : 0,
    lur: +d.lur || +d.Bj,
    bh: ya(d.bahu) ? +d.bh : 0,
    th: +d.th,
    jd: +d.jdl,
    wm: ya(d.wm),
    wt: d.wt,
    dws: ya(d.wm) && ya(d.dws),
    dwn: Math.max(0, Math.round(+d.dwn)),
    dow: ya(d.dow),
    dd: d.dd,
    dj: d.dj === 'Besi ulir' ? 'ulir' : 'polos',
    dp: +d.dp,
    djd: +d.djd,
    dn: Math.max(1, Math.round(+d.dn)),
    tat: ya(d.dow) && ya(d.tat),
    tn: Math.max(1, Math.round(+d.tn || 1)),
    tun: d.tun,
    tdd: d.tdd,
    tbj: +d.tbj,
    tbp: +d.tbp,
    L: +d.L,
  };
  q.top = q.tur + q.t;
  q.sq = Math.min(q.tbp / 4, q.t * 0.45); // sisi rangka tatakan
  q.geser = Array.from({ length: q.tn }, (_, i) => (i - (q.tn - 1) / 2) * Math.min(0.3, (q.dp * 0.7) / Math.max(q.tn - 1, 1)));
  return q;
};
const dudukan = (S, x, y0, y1, lb) => {
  // kaki ayam: dua kaki miring
  S.garis(x - lb, y0, x - lb * 0.45, y1, 1.3);
  S.garis(x - lb * 0.45, y1, x + lb * 0.45, y1, 1.3);
  S.garis(x + lb * 0.45, y1, x + lb, y0, 1.3);
};
KERJA.cor = {
  melintang(cc, d) {
    const S = new Lembar(cc),
      q = GC(d),
      xt = q.h + q.bh,
      s = (LEBAR - 175 - 90) / Math.max(2 * xt, q.lur),
      sy = Math.min(s * 6, 215 / q.top);
    S.sumbu(175 + (LEBAR - 265) / 2, 130 + (215 + q.top * sy) / 2, s, sy);
    const X = v => S.X(v),
      Y = v => S.Y(v);
    if (q.tur) S.kotak(-q.lur / 2, 0, q.lur, q.tur, { isi: 'sirtu', w: 1 });
    S.kotak(-q.h, q.tur, q.B, q.t, { isi: 'beton', putih: true, w: 2 });
    if (q.bh) for (const a of [-1, 1]) bahuPx(S, a, q.h, q.bh, q.tur, q.th);
    const yw = q.top - q.t / 3;
    if (q.wm) {
      S.garis(X(-q.h) + 5, Y(yw), X(q.h) - 5, Y(yw), 2.4);
      for (let x = -q.h + 0.1; x < q.h - 0.03; x += 0.15) S.titik(X(x), Y(yw) - 3, 1.7);
      if (q.dws) {
        const n = Math.max(1, Math.round(Math.sqrt(q.dwn)));
        for (let i = 0; i < n; i++) dudukan(S, X(-q.h + ((i + 0.5) * q.B) / n), Y(q.tur) - 1, Y(yw) + 2, 9);
      }
    }
    S.muka(X(-Math.max(xt, q.lur / 2)) - 14, X(Math.max(xt, q.lur / 2)) + 14, Y(0));
    S.garis(X(0), Y(q.top) - 16, X(0), Y(0), 0.6, [14, 3, 2, 3]);
    const b0 = Y(0),
      xs = q.bh ? [-xt, -q.h, q.h, xt] : [-q.h, q.h];
    S.ukurH(xs, b0 + 40, b0 + 12);
    if (q.bh) S.ukurH([-xt, xt], b0 + 64, b0 + 46);
    const xr = X(xt) + 34;
    S.ukurV([0, q.top], xr + 40, xr + 8);
    S.ukurV(q.tur ? [0, q.tur, q.top] : [0, q.top], xr, X(xt) + 6);
    const K = [{ px: X(-q.h + 0.1), py: Y(q.top - q.t * 0.12), t: ["Beton f'c 25 (Sc 3,5)", 't = ' + m(q.t)] }];
    if (q.wm) K.push({ px: X(-q.h + 0.2), py: Y(yw), t: ['Wiremesh ' + q.wt + '-150', '(1/3 tebal dari atas)'] });
    if (q.dws) {
      const n = Math.max(1, Math.round(Math.sqrt(q.dwn)));
      K.push({ px: X(-q.h + (0.5 * q.B) / n) - 7, py: Y(q.tur + q.t * 0.2), t: 'Dudukan wiremesh' });
    }
    K.push({ px: X(-q.h + 0.35), py: Y(q.tur), t: 'Plastik cor' });
    if (q.tur) K.push({ px: X(-q.h + 0.45), py: Y(q.tur * 0.4), t: ['Urugan sirtu dipadatkan', 't = ' + m(q.tur)] });
    if (q.bh) K.push({ px: X(-xt + q.bh * 0.3), py: Y(q.tur + q.th * 0.45), t: ['Bahu jalan sirtu', 't = ' + m(q.th)] });
    S.deret(K, 148, 60, b0 + 50, 'kiri');
    if (Math.abs(q.lur - q.B) > 0.0005 && q.tur) S.teks(X(0), b0 + 88, '(lebar urugan sirtu ' + m(q.lur) + ')', { size: 10.5 });
    S.judul('POTONGAN MELINTANG A-A', JALAN);
    return S;
  },
  memanjang(cc, d) {
    const S = new Lembar(cc),
      q = GC(d);
    const x0 = 170,
      x1 = LEBAR - 90,
      Lg = 2.5 * q.jd,
      s = (x1 - x0) / Lg,
      sy = Math.min(650, 215 / q.top);
    S.sumbu(x0, 130 + (215 + q.top * sy) / 2, s, sy);
    const X = v => S.X(v),
      Y = v => S.Y(v),
      yw = q.top - q.t / 3,
      sb = [q.jd * 0.25, q.jd * 1.25, q.jd * 2.25];
    if (q.tur) S.kotak(0, 0, Lg, q.tur, { isi: 'sirtu', w: 1 });
    S.kotak(0, q.tur, Lg, q.t, { isi: 'beton', w: 2 });
    if (q.wm) {
      const b = [0, ...sb, Lg];
      for (let i = 1; i < b.length; i++) {
        const xa = X(b[i - 1]) + (i > 1 ? 6 : 0),
          xb = X(b[i]) - (i < b.length - 1 ? 6 : 0);
        S.garis(xa, Y(yw), xb, Y(yw), 2.4);
      }
      if (q.dws) for (const x of sb.slice(0, 2)) for (const f of [0.2, 0.5, 0.8]) dudukan(S, X(x + f * q.jd), Y(q.tur) - 1, Y(yw) + 2, 7);
    }
    for (const x of sb) {
      S.bidangPx(
        [
          [X(x) - 2, Y(q.top)],
          [X(x) + 2, Y(q.top)],
          [X(x) + 2, Y(q.tur)],
          [X(x) - 2, Y(q.tur)],
        ],
        { putih: true, w: 1 },
      );
      if (q.tat)
        for (const o of q.geser) {
          const w = Math.max(q.sq * s, 7),
            h = q.sq * sy;
          S.bidangPx(
            [
              [X(x + o * 1.6) - w / 2, Y(q.tur) - 2],
              [X(x + o * 1.6) + w / 2, Y(q.tur) - 2],
              [X(x + o * 1.6) + w / 2, Y(q.tur) - 2 - h],
              [X(x + o * 1.6) - w / 2, Y(q.tur) - 2 - h],
            ],
            { putih: true, w: 1 },
          );
        }
      if (q.dow) S.garis(X(x - q.dp / 2), Y(q.tur + q.t / 2), X(x + q.dp / 2), Y(q.tur + q.t / 2), 4);
    }
    S.muka(x0 - 14, x1 + 14, Y(0));
    S.ukurH(sb, Y(q.top) - 30, Y(q.top) - 6);
    S.ukurV([0, q.top], x1 + 72, x1 + 52);
    S.ukurV(q.tur ? [0, q.tur, q.top] : [0, q.top], x1 + 34, x1 + 6);
    S.ukurTotal(x0, x1, Y(0) + 44, Y(0) + 12, 'panjang jalan ' + m(q.L) + ' (digambar sebagian)');
    const K = [
      { px: x0 + 12, py: Y(q.top - q.t * 0.13), t: ["Beton f'c 25 (Sc 3,5)", 't = ' + m(q.t)] },
      { px: X(sb[0]), py: Y(q.top - q.t * 0.05), t: ['Sambungan melintang', '(sealant)'] },
    ];
    if (q.wm) K.push({ px: x0 + 22, py: Y(yw), t: 'Wiremesh ' + q.wt + '-150' });
    if (q.dow)
      K.push({ px: X(sb[0] - q.dp * 0.35), py: Y(q.tur + q.t / 2), t: ['Dowel Ø' + q.dd + ' mm (' + q.dj + ')', 'panjang ' + m(q.dp)] });
    if (q.tat) K.push({ px: X(sb[0] + q.geser[0] * 1.6), py: Y(q.tur) - 6, t: 'Tatakan dowel' });
    if (q.tur) K.push({ px: x0 + 14, py: Y(q.tur * 0.45), t: ['Urugan sirtu dipadatkan', 't = ' + m(q.tur)] });
    S.deret(K, 143, 60, Y(0) + 40, 'kiri');
    S.judul('POTONGAN MEMANJANG B-B', JALAN);
    return S;
  },
  denah(cc, d) {
    const S = new Lembar(cc),
      q = GC(d),
      xt = q.h + q.bh,
      x0 = 165,
      x1 = LEBAR - 92,
      Lg = 2.5 * q.jd,
      s = Math.min(330 / (2 * xt), (x1 - x0) / Lg),
      Lx = (x1 - x0) / s;
    S.sumbu(x0, 250, s);
    const X = v => S.X(v),
      Y = v => S.Y(v);
    if (q.bh) for (const y of [-xt, q.h]) S.kotak(0, y, Lx, q.bh, { isi: 'sirtu', w: 1 });
    S.kotak(0, -q.h, Lx, q.B, { w: 2 });
    const sb = [];
    for (let x = q.jd * 0.25; x < Lx; x += q.jd) sb.push(x);
    if (q.wm) {
      // wiremesh digambar pada sebagian segmen saja
      const a = sb[0] + 0.08,
        b = sb[0] + q.jd * 0.55;
      for (let x = a; x <= b + 0.001; x += 0.15) S.garis(X(x), Y(q.h - 0.05), X(x), Y(-q.h + 0.05), 0.45);
      for (let y = -q.h + 0.05; y <= q.h - 0.049; y += 0.15) S.garis(X(a), Y(y), X(b), Y(y), 0.45);
    }
    if (q.dws && sb.length > 1) {
      const n = Math.max(1, Math.round(Math.sqrt(q.dwn)));
      for (let i = 0; i < q.dwn; i++) {
        const kol = i % n,
          brs = Math.floor(i / n),
          nb = Math.ceil(q.dwn / n);
        const px = X(sb[0] + ((kol + 0.5) * q.jd) / n),
          py = Y(-q.h + ((brs + 0.5) * q.B) / nb);
        S.bidangPx(
          [
            [px - 3, py - 3],
            [px + 3, py - 3],
            [px + 3, py + 3],
            [px - 3, py + 3],
          ],
          { putih: true, w: 1.4 },
        );
      }
    }
    for (const x of sb) {
      if (q.tat) for (const o of q.geser) S.kotak(x + o - 0.05, -q.h + 0.04, 0.1, q.B - 0.08, { w: 0.9 });
      if (q.dow)
        for (let j = 0; j < q.dn; j++) {
          const y = q.dn === 1 ? 0 : -q.h + 0.1 + (j * (q.B - 0.2)) / (q.dn - 1);
          S.garis(X(x - q.dp / 2), Y(y), X(x + q.dp / 2), Y(y), 2);
        }
      S.garis(X(x), Y(q.h), X(x), Y(-q.h), 2);
    }
    S.tandaB(x0, x1, Y(0));
    S.tandaA(X(sb[0] + q.jd * 0.72), Y(xt), Y(-xt));
    const ys = q.bh ? [-xt, -q.h, q.h, xt] : [-q.h, q.h];
    if (q.bh) S.ukurV([-xt, xt], x1 + 78, x1 + 46);
    S.ukurV(ys, x1 + 40, x1 + 6);
    S.ukurH(sb.slice(0, 3), Y(xt) - 46, Y(xt) - 6);
    S.ukurTotal(x0, x1, Y(-xt) + 50, Y(-xt) + 8, 'panjang jalan ' + m(q.L) + ' (digambar sebagian)');
    const K = [{ px: X(sb[0]), py: Y(q.h * 0.86), t: ['Sambungan melintang', 'tiap ' + m(q.jd)] }];
    if (q.bh) K.push({ px: x0 + 10, py: Y(xt - q.bh / 2), t: 'Bahu jalan sirtu' });
    if (q.dow)
      K.push({
        px: X(sb[0] - q.dp * 0.4),
        py: Y(q.h - 0.1 - (q.B - 0.2) * (q.dn > 1 ? Math.floor(q.dn * 0.3) / (q.dn - 1) : 0.5)),
        t: ['Dowel Ø' + q.dd + ' mm, ' + q.dn + ' buah', 'jarak ' + m(q.djd)],
      });
    if (q.tat) K.push({ px: X(sb[0] + q.geser[0]), py: Y(-q.h * 0.3), t: ['Tatakan dowel', q.tn + ' rangka/sambungan'] });
    if (q.wm) K.push({ px: X(sb[0] + 0.23), py: Y(-q.h * 0.58), t: ['Wiremesh ' + q.wt + '-150', '(digambar sebagian)'] });
    if (q.dws) {
      const n = Math.max(1, Math.round(Math.sqrt(q.dwn))),
        nb = Math.ceil(q.dwn / n);
      K.push({ px: X(sb[0] + (0.5 * q.jd) / n) - 2, py: Y(-q.h + (0.5 * q.B) / nb), t: ['Dudukan wiremesh', q.dwn + ' buah/segmen'] });
    }
    S.deret(K, 138, 46, Y(-xt) + 30, 'kiri');
    S.judul('DENAH (TAMPAK ATAS)');
    return S;
  },
  detail(cc, d) {
    const S = new Lembar(cc),
      q = GC(d);
    const sambungan = c => {
      const tur = Math.min(q.tur, 0.1),
        H = tur + q.t,
        w = Math.max(q.dp * 0.95, 0.42),
        penuh = c.h > 300,
        s = Math.min((c.w - 350) / (2 * w), (penuh ? 260 : 125) / H);
      S.sumbu(c.x + 145 + (c.w - 145 - 205) / 2, c.y + (penuh ? 330 : 188), s);
      const X = v => S.X(v),
        Y = v => S.Y(v),
        yw = H - q.t / 3,
        ym = tur + q.t / 2;
      if (tur) S.kotak(-w, 0, 2 * w, tur, { isi: 'sirtu', w: 1 });
      S.kotak(-w, tur, 2 * w, q.t, { isi: 'beton', w: 1.8 });
      S.garis(X(-w), Y(tur) - 1.5, X(w), Y(tur) - 1.5, 2.4);
      if (q.wm) for (const a of [-1, 1]) S.garis(X(a * w), Y(yw), X(a * 0.06), Y(yw), 2.6);
      S.bidangPx(
        [
          [X(0) - 3, Y(H)],
          [X(0) + 3, Y(H)],
          [X(0) + 3, Y(tur)],
          [X(0) - 3, Y(tur)],
        ],
        { putih: true, w: 1 },
      );
      S.g.fillRect(X(0) - 3, Y(H), 6, (q.t / 4) * s);
      if (q.tat)
        for (const o of q.geser) {
          S.kotak(o - q.sq / 2, ym - q.sq - 0.012, q.sq, q.sq, { putih: true, w: 1.6 });
          for (const [a, b] of [
            [-1, 0],
            [1, 0],
            [-1, 1],
            [1, 1],
          ])
            S.titik(X(o + a * (q.sq / 2 - 0.01)), Y(ym - q.sq - 0.012 + (b ? q.sq - 0.01 : 0.01)), 2.6);
        }
      if (q.dow) {
        const r = Math.max(((+q.dd / 1000) * s) / 2, 3.5);
        S.bidangPx(
          [
            [X(-q.dp / 2), Y(ym) - r],
            [X(q.dp / 2), Y(ym) - r],
            [X(q.dp / 2), Y(ym) + r],
            [X(-q.dp / 2), Y(ym) + r],
          ],
          { putih: true, w: 1.6 },
        );
        // separuh batang dibungkus plastik
        S.garis(X(0), Y(ym) - r - 2.5, X(q.dp / 2) + 3, Y(ym) - r - 2.5, 1, [4, 2]);
        S.garis(X(0), Y(ym) + r + 2.5, X(q.dp / 2) + 3, Y(ym) + r + 2.5, 1, [4, 2]);
        S.ukurH([-q.dp / 2, 0, q.dp / 2], Y(H) - 24, Y(H) - 5);
      }
      S.ukurV([tur, H], X(w) + 24, X(w) + 5);
      const L = [{ px: X(-w * 0.85), py: Y(tur), t: 'Plastik cor' }];
      if (q.wm) L.push({ px: X(-w * 0.8), py: Y(yw), t: 'Wiremesh ' + q.wt + '-150' });
      if (q.tat) L.push({ px: X(q.geser[0] - q.sq * 0.4), py: Y(ym - q.sq * 0.8), t: 'Tatakan dowel' });
      if (tur) L.push({ px: X(-w * 0.75), py: Y(tur * 0.4), t: 'Urugan sirtu' });
      S.deret(L, X(-w) - 22, c.y + 20, Y(0) + 20, 'kiri');
      const R = [
        { px: X(0) + 2, py: Y(H - q.t / 8), t: ['Joint sealant', '1/4 tebal pelat'] },
        { px: X(w * 0.8), py: Y(tur + q.t * 0.12), t: "Beton f'c 25" },
      ];
      if (q.dow) R.push({ px: X(q.dp * 0.42), py: Y(ym), t: ['Dowel Ø' + q.dd + ' mm (' + q.dj + ')', 'separuh dibungkus plastik'] });
      S.deret(R, X(w) + 48, c.y + 20, Y(0) + 10, 'kanan');
      return q.dow ? 'SAMBUNGAN MELINTANG DENGAN DOWEL' : 'SAMBUNGAN MELINTANG';
    };
    const tatakan = c => {
      const yy = c.y + (c.h > 300 ? 180 : 95),
        x0 = c.x + 40,
        n = 4,
        s = 200 / (n * q.tbj),
        t = 36;
      S.sumbu(x0, yy, s);
      const xb = x0 + n * q.tbj * s;
      for (const y of [yy, yy - t]) S.garis(x0 - 8, y, xb + 8, y, 2.6);
      for (let i = 0; i <= n; i++) S.garis(S.X(i * q.tbj), yy + 1, S.X(i * q.tbj), yy - t - 1, 1.3);
      S.ukurH([0, q.tbj, 2 * q.tbj], yy + 28, yy + 6);
      S.teks((x0 + xb) / 2, yy - t - 28, 'dowel di atas rangka, jarak ' + m(q.djd), { size: 10.5 });
      for (let x = 0.05; x < n * q.tbj; x += q.djd) S.titik(S.X(x), yy - t - 7, 4);
      // penampang rangka
      const k = 44,
        px = c.x + c.w - 95,
        py = yy - 40;
      S.bidangPx(
        [
          [px, py],
          [px + k, py],
          [px + k, py + k],
          [px, py + k],
        ],
        { w: 1.6 },
      );
      for (const a of [6, k - 6]) for (const b of [6, k - 6]) S.titik(px + a, py + b, 3);
      S.teks(px + k / 2, py + k + 14, m(q.tbp / 4) + ' x ' + m(q.tbp / 4), { size: 10.5 });
      S.teks(c.x + c.w / 2, yy + 62, 'besi utama ' + q.tun + ' Ø' + q.tdd + ' mm, beugel Ø' + q.tdd + ' mm panjang ' + m(q.tbp), {
        size: 10.5,
      });
      S.teks(c.x + c.w / 2, yy + 78, q.tn + ' rangka per sambungan, panjang ' + m(+d.tul || q.B - 0.05), { size: 10.5 });
      return 'TATAKAN DOWEL';
    };
    const kaki = c => {
      const yy = c.y + (c.h > 300 ? 230 : 140),
        xm = c.x + c.w / 2 - 20;
      S.garis(xm - 110, yy, xm + 110, yy, 2.4);
      dudukan(S, xm, yy - 2, yy - 62, 58);
      S.garis(xm - 95, yy - 65, xm + 95, yy - 65, 3);
      for (let x = -90; x <= 90; x += 30) S.titik(xm + x, yy - 69, 2.6);
      S.tunjuk(xm + 80, yy - 65, xm + 122, yy - 82, ['Wiremesh', q.wt + '-150'], 'kanan');
      S.tunjuk(xm + 44, yy - 28, xm + 122, yy - 36, ['Dudukan', 'Ø' + d.dwd + ' mm'], 'kanan');
      S.tunjuk(xm + 100, yy, xm + 122, yy + 12, 'Plastik cor', 'kanan');
      S.garis(xm - 130, yy + 6, xm - 130, yy - 71, 0.7);
      for (const y of [yy, yy - 65]) {
        S.garis(xm - 114, y, xm - 136, y, 0.45);
        S.tik(xm - 130, y);
      }
      S.teks(xm - 138, yy - 32, m((q.t * 2) / 3), { putar: true, latar: true });
      S.teks(c.x + c.w / 2, yy + 40, 'panjang besi ' + m(+d.dwl) + ' per dudukan, ' + q.dwn + ' buah per segmen', { size: 10.5 });
      return 'DUDUKAN WIREMESH';
    };
    const L = [sambungan];
    if (q.tat) L.push(tatakan);
    if (q.dws) L.push(kaki);
    S.petak(L, true);
    S.judul('GAMBAR DETAIL');
    return S;
  },
};
