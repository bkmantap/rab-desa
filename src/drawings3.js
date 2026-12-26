'use strict';
const R = require('./drawings2.js');
const { mk, tt, C, Scene, fmt } = require('./drawings.js');
const cap = (S, x, y, d, lb, key = 'L') =>
  S.text(x, y, lb ? 'Panjang box L' : 'Panjang box L = ' + fmt(d[key]) + ' m (digambar sebagian)', { size: 11 });
const bx = d => {
  const m = String(d.uk).match(/(\d+)x(\d+)/);
  const B = m ? +m[1] / 100 : 1,
    H = m ? +m[2] / 100 : 1,
    tw = +d.tw;
  const nbe = d.sus === 'Berjajar searah jalan' ? +d.nb : 1;
  return { B, H, tw, Bo: B + 2 * tw, Ho: H + 2 * tw, nbe, tlk: +d.tlk, tps: +d.tps, ls: +d.ls, cov: +d.cov };
};
R.box = {
  melintang(cc, d, N, lb) {
    const { yes } = mk(cc, d, N, lb);
    const g = bx(d);
    const { B, H, tw, Bo, Ho, nbe, tlk, tps, ls, cov } = g;
    const W = nbe * Bo,
      hb = W / 2,
      yb = tlk + tps,
      ybox = yb + Ho,
      ytop = ybox + cov;
    const ys = yes('str') ? +d.sp : 0;
    const S = new Scene(
      cc,
      900,
      620,
      tt('POTONGAN MELINTANG A-A', lb) + (nbe > 1 ? ' - ' + nbe + ' box berjajar' : ''),
      { x0: -hb - ls - 1.2, x1: hb + ls + 2.0, y0: -ys - 0.4, y1: ytop + (yes('rail') ? 0.9 : 0.5) },
      1,
    );
    S.rect(-hb - ls - 1.2, -ys - 0.2, W + 2 * ls + 2.4, ys + 0.2 + ytop, { fill: C.tanah, stroke: false });
    S.rect(-hb - ls, 0, W + 2 * ls, ytop, { fill: '#fff', stroke: false });
    S.line(-hb - ls - 1.2, ytop, hb + ls + 1.2, ytop, { color: '#8B6B3D', dash: [5, 4] });
    for (const s of [-1, 1]) S.rect(Math.min(s * hb, s * (hb + ls)), 0, ls, ytop, { fill: C.sirtu, hatch: '.', stroke: '#8B8560' });
    if (cov > 0) S.rect(-hb, ybox, W, cov, { fill: C.sirtu, hatch: '.', stroke: '#8B8560' });
    S.rect(-hb - 0.12, 0, W + 0.24, tps, { fill: C.pasir });
    S.rect(-hb - 0.12, tps, W + 0.24, tlk, { fill: C.lk, hatch: 'x' });
    for (let i = 0; i < nbe; i++) {
      const x0 = -hb + i * Bo;
      S.rect(x0, yb, Bo, Ho, { fill: '#C8C8C8', hatch: '/' });
      S.rect(x0 + tw, yb + tw, B, H, { fill: '#fff', stroke: '#333' });
    }
    if (yes('str'))
      for (const x of [-hb * 0.6, hb * 0.6]) {
        S.rect(x - +d.sd / 2, -ys, +d.sd, ys, { fill: '#9E9E9E', hatch: '|', stroke: '#333' });
      }
    if (yes('rail')) {
      S.line(-hb, ytop, -hb, ytop + 0.5, { color: C.merah, lw: 4 });
      S.line(hb, ytop, hb, ytop + 0.5, { color: C.merah, lw: 4 });
      S.line(-hb, ytop + 0.5, hb, ytop + 0.5, { color: C.merah, lw: 3 });
      S.text(0, ytop + 0.62, 'railing', { color: C.merah, size: 10 });
    }
    S.dimH(-hb + tw, -hb + tw + B, yb + tw + 0.05, lb ? 'B' : fmt(B) + ' m');
    S.dimV(hb + ls + 0.3, yb + tw, yb + tw + H, lb ? 'H' : fmt(H) + ' m');
    S.dimV(hb + ls + 0.8, 0, ytop, lb ? 'Dg' : fmt(ytop) + ' m (galian)');
    S.dimH(hb, hb + ls, -0.12, lb ? 'Bs' : fmt(ls) + ' m');
    if (cov > 0) S.dimV(hb + ls + 1.3, ybox, ytop, lb ? 'Tt' : fmt(cov) + ' m');
    return S;
  },
  memanjang(cc, d, N, lb) {
    const { yes } = mk(cc, d, N, lb);
    const { H, tw, Ho, tlk, tps, cov } = bx(d);
    const yb = tlk + tps,
      n = 6,
      Lsh = n,
      ytop = yb + Ho + cov;
    const S = new Scene(cc, 900, 480, tt('POTONGAN MEMANJANG', lb), { x0: -1.5, x1: Lsh + 1.5, y0: -0.5, y1: ytop + 0.9 }, 1);
    S.rect(-1, -0.15, Lsh + 2, 0.15, { fill: C.tanah, stroke: false });
    S.rect(0, 0, Lsh, tps, { fill: C.pasir });
    S.rect(0, tps, Lsh, tlk, { fill: C.lk, hatch: 'x' });
    if (cov > 0) S.rect(0, yb + Ho, Lsh, cov, { fill: C.sirtu, hatch: '.', stroke: '#8B8560' });
    for (let i = 0; i < n; i++) {
      // potongan lewat tengah lubang: pelat atas dan bawah terpotong, dinding di belakangnya terlihat polos
      S.rect(i, yb, 1, Ho, { fill: '#C8C8C8', hatch: '/' });
      S.rect(i, yb + tw, 1, H, { fill: '#F4F4F4', stroke: '#777', lw: 0.6 });
      if (i) S.line(i, yb, i, yb + Ho, { color: C.hijau, lw: 3 });
    }
    S.text(1, yb + Ho + cov + 0.12, 'sealant antar segmen', { color: C.hijau, size: 10, align: 'left', base: 'bottom' });
    if (yes('hw')) for (const x of [-d.hwt, Lsh]) S.rect(x, 0, +d.hwt, ytop, { fill: C.batu, hatch: 'o' });
    S.line(-1, ytop, Lsh + 1, ytop, { color: '#8B6B3D', dash: [5, 4] });
    S.dimH(0, 1, ytop + 0.3, 'segmen 1,00 m', { size: 10 });
    cap(S, Lsh / 2, -0.35, d, lb);
    return S;
  },
  denah(cc, d, N, lb) {
    const { yes } = mk(cc, d, N, lb);
    const g = bx(d);
    const { Bo, nbe, ls } = g;
    const W = nbe * Bo,
      hb = W / 2,
      Lsh = 6;
    const S = new Scene(cc, 900, 480, tt('TAMPAK ATAS (DENAH)', lb), { x0: -3.2, x1: Lsh + 3.2, y0: -hb - ls - 2, y1: hb + ls + 2 }, 1);
    S.rect(0, -hb - ls, Lsh, W + 2 * ls, { fill: C.sirtu, hatch: '.', stroke: '#8B8560' });
    for (let j = 0; j < nbe; j++)
      for (let i = 0; i < Lsh; i++) {
        S.rect(i, -hb + j * Bo, 1, Bo, { fill: '#C8C8C8', hatch: '/' });
        S.rect(i, -hb + j * Bo + g.tw, 1, g.B, { fill: '#D6E4F0', stroke: '#777', lw: 0.6 });
      }
    if (yes('hw')) for (const x of [-d.hwt, Lsh]) S.rect(x, -hb - ls, +d.hwt, W + 2 * ls, { fill: C.batu, hatch: 'o' });
    if (yes('ww'))
      for (const [sx, ex] of [
        [-d.hwt, -1],
        [Lsh + +d.hwt, 1],
      ])
        for (const sy of [-1, 1]) {
          const wl = +d.wwl;
          S.poly(
            [
              [sx, sy * (hb + ls)],
              [sx + ex * wl * 0.8, sy * (hb + ls + wl * 0.6)],
              [sx + ex * wl * 0.8, sy * (hb + ls + wl * 0.6 + 0.3)],
              [sx, sy * (hb + ls + 0.3)],
            ],
            { fill: C.batu, hatch: 'o' },
          );
        }
    S.arah(0.3, Lsh - 0.15, 0, C.hijau);
    S.text(Lsh / 2, 0.15, 'arah aliran', { color: C.hijau, size: 11 });
    cap(S, Lsh / 2, -hb - ls - 1.3, d, lb);
    return S;
  },
  detail(cc, d) {
    const { tlk, tps } = bx(d);
    const S = new Scene(cc, 900, 520, 'DETAIL SAMBUNGAN BOX CULVERT PRACETAK', { x0: -0.5, x1: 5.2, y0: -0.3, y1: 1.9 }, 1);
    for (const x of [0, 1.65]) {
      S.rect(x, 0.3, 1.6, 1.0, { fill: '#C8C8C8', hatch: '/' });
      S.rect(x, 0.5, 1.6, 0.6, { fill: '#F4F4F4', stroke: '#777' });
    }
    S.rect(1.6, 0.3, 0.05, 1.0, { fill: C.hijau, stroke: false });
    S.text(1.62, 1.55, 'sealant antar segmen\n(sambungan 1,00 m)', { color: C.hijau, size: 11 });
    S.rect(-0.2, 0.2, 3.7, 0.1, { fill: C.lk, hatch: 'x' });
    S.rect(-0.2, -0.05, 3.7, 0.25, { fill: C.pasir });
    S.text(0.8, 0.8, 'lubang box\n(dinding di belakang)', { size: 11 });
    S.text(3.55, 1.2, 'pelat atas box', { align: 'left', size: 11 });
    S.text(3.55, 0.4, 'pelat bawah box', { align: 'left', size: 11 });
    S.text(3.55, 0.25, 'lantai kerja ' + fmt(tlk) + ' m', { align: 'left', size: 11 });
    S.text(3.55, 0.07, 'bedding pasir ' + fmt(tps) + ' m', { align: 'left', size: 11 });
    return S;
  },
};
// ===== JEMBATAN COR BETON =====
const jb = d => ({
  Lb: +d.Lb,
  Bj: +d.Bj,
  tpl: +d.tpl,
  tmp: +d.tmp,
  gel: d.gel === 'Ya',
  dia: d.dia === 'Ya',
  ng: +d.ng,
  bw: +d.bw,
  hg: +d.hg,
  tb: +d.tb,
  la: +d.la,
  lb: +d.lb,
  tpn: +d.tpn,
  pa: +d.pa,
  pb: +d.pb,
  ww: d.ww === 'Ya',
  wwl: +d.wwl,
  rail: d.rail === 'Ya',
  str: d.str === 'Ya',
  sp: +d.sp,
  sd: +d.sd,
});
R.jembatan = {
  memanjang(cc, d, N, lb) {
    const g = jb(d);
    const { Lb, tpl, tmp, tb, la, lb: lb2, tpn, pb } = g;
    const hg = g.gel ? g.hg : 0;
    const yd = tpn + tb,
      ytop = yd + hg + tpl;
    const S = new Scene(
      cc,
      900,
      560,
      tt('POTONGAN MEMANJANG (ARAH BENTANG)', lb),
      { x0: -pb - 2, x1: Lb + pb + 2.4, y0: -0.7 - (g.str ? g.sp : 0), y1: ytop + 1.3 },
      1,
    );
    S.rect(-pb - 1.8, -0.4, Lb + 2 * pb + 3.6, 0.4, { fill: C.tanah, stroke: false });
    for (const [x0, s] of [
      [0, -1],
      [Lb, 1],
    ]) {
      S.poly(
        [
          [x0, tpn],
          [x0 + s * lb2, tpn],
          [x0 + s * la, tpn + tb],
          [x0, tpn + tb],
        ],
        { fill: C.batu, hatch: 'o' },
      );
      S.rect(s > 0 ? x0 : x0 - pb, 0, pb, tpn, { fill: C.pond, hatch: 'o' });
      if (g.str)
        for (const dx of [0.3, pb - 0.3])
          S.rect((s > 0 ? x0 : x0 - pb) + dx - g.sd / 2, -g.sp, g.sd, g.sp, { fill: '#9E9E9E', hatch: '|' });
    }
    S.rect(-tmp, yd, Lb + 2 * tmp, tpl, { fill: C.beton, hatch: '/' });
    if (g.gel) {
      S.rect(-tmp, yd - hg, Lb + 2 * tmp, hg, { fill: C.lk, hatch: '\\' });
      S.text(Lb / 2, yd - hg / 2, 'gelagar T', { size: 11 });
    }
    const ysg = Math.min(+d.gal, yd - hg - 0.3); // galian dihitung dari dasar sungai sampai dasar pondasi
    S.line(0, ysg, Lb, ysg, { color: C.biru, lw: 2 });
    S.text(Lb / 2, ysg + 0.15, 'dasar sungai', { color: C.biru, size: 10 });
    if (g.rail) {
      for (const x of [-tmp + 0.1, Lb / 2, Lb + tmp - 0.1]) S.line(x, yd + tpl, x, yd + tpl + 0.9, { color: C.merah, lw: 3 });
      S.line(-tmp + 0.1, yd + tpl + 0.9, Lb + tmp - 0.1, yd + tpl + 0.9, { color: C.merah, lw: 2 });
      S.text(Lb / 2, yd + tpl + 1.05, 'sandaran', { color: C.merah, size: 10 });
    }
    S.dimH(0, Lb, yd - hg - 0.4, lb ? 'Lb' : 'bentang bersih ' + fmt(Lb) + ' m');
    S.dimV(Lb + lb2 + 0.5, tpn, tpn + tb, lb ? 'Tb' : fmt(tb) + ' m');
    S.dimV(Lb + lb2 + 0.5, 0, tpn, lb ? 'Tp' : fmt(tpn) + ' m');
    S.dimV(Lb + lb2 + 1.0, yd, yd + tpl, lb ? 'Tpl' : fmt(tpl) + ' m');
    S.dimH(Lb, Lb + lb2, -0.15, lb ? 'Lb2' : fmt(lb2) + ' m');
    return S;
  },
  melintang(cc, d, N, lb) {
    const g = jb(d);
    const { Bj, tpl, ng, bw, hg } = g;
    const h = Bj / 2;
    const S = new Scene(
      cc,
      900,
      480,
      tt('POTONGAN MELINTANG (STRUKTUR ATAS)', lb),
      { x0: -h - 0.8, x1: h + 1.0, y0: -(g.gel ? hg : 0) - 1.0, y1: tpl + 1.4 },
      1,
    );
    S.rect(-h, 0, Bj, tpl, { fill: C.beton, hatch: '/' });
    if (g.gel) {
      const xs = Array.from({ length: ng }, (_, i) => -h + bw / 2 + 0.1 + (i * (Bj - bw - 0.2)) / Math.max(ng - 1, 1));
      xs.forEach(x => S.rect(x - bw / 2, -hg, bw, hg, { fill: C.lk, hatch: '\\' }));
      if (g.dia) {
        S.rect(xs[0] + bw / 2, -+d.hd, xs[ng - 1] - xs[0] - bw, +d.bd * 0.8, { fill: '#8E8E8E' });
        S.text(0, -+d.hd - 0.15, 'diafragma', { size: 10 });
      }
    }
    if (g.rail) {
      for (const s of [-1, 1]) S.line(s * (h - 0.05), tpl, s * (h - 0.05), tpl + 0.9, { color: C.merah, lw: 3 });
      S.line(-h + 0.05, tpl + 0.9, h - 0.05, tpl + 0.9, { color: C.merah, lw: 2 });
      S.text(0, tpl + 1.05, 'sandaran', { color: C.merah, size: 10 });
    }
    S.dimH(-h, h, -(g.gel ? hg : 0) - 0.3, lb ? 'Bj' : fmt(Bj) + ' m');
    S.dimV(h + 0.2, 0, tpl, lb ? 'Tpl' : fmt(tpl) + ' m');
    if (g.gel) {
      S.dimV(h + 0.2, -hg, 0, lb ? 'Hg' : fmt(hg) + ' m');
      S.text(-h + 0.1, -hg - 0.6, lb ? 'Ng = jumlah gelagar' : ng + ' gelagar, lebar badan ' + fmt(bw) + ' m', { align: 'left', size: 11 });
    }
    return S;
  },
  denah(cc, d, N, lb) {
    const g = jb(d);
    const { Lb, Bj, tmp, lb: lb2, wwl } = g;
    const h = Bj / 2;
    const S = new Scene(cc, 900, 480, tt('TAMPAK ATAS (DENAH)', lb), { x0: -lb2 - 2.2, x1: Lb + lb2 + 3, y0: -h - 2.2, y1: h + 2 }, 1);
    S.rect(-tmp, -h, Lb + 2 * tmp, Bj, { fill: C.beton, stroke: '#333', lw: 1.4 });
    for (const x0 of [-lb2, Lb]) S.rect(x0, -h, lb2, Bj, { fill: 'rgba(0,0,0,0)', stroke: '#8B6B3D', dash: [6, 4] });
    if (g.ww)
      for (const [sx, ex] of [
        [0, -1],
        [Lb, 1],
      ])
        for (const sy of [-1, 1])
          S.poly(
            [
              [sx + ex * lb2 * 0.3, sy * h],
              [sx + ex * (lb2 * 0.3 + wwl * 0.8), sy * (h + wwl * 0.6)],
              [sx + ex * (lb2 * 0.3 + wwl * 0.8), sy * (h + wwl * 0.6 + 0.3)],
              [sx + ex * lb2 * 0.3, sy * (h + 0.3)],
            ],
            { fill: C.batu, hatch: 'o' },
          );
    if (g.rail) for (const s of [-1, 1]) S.line(-tmp, s * (h - 0.05), Lb + tmp, s * (h - 0.05), { color: C.merah, lw: 2 });
    S.arah(0.2, Lb - 0.15, 0, C.hijau);
    S.text(Lb / 2, 0.15, 'arah jalan / bentang', { color: C.hijau, size: 11 });
    S.dimV(-tmp - 0.9, -h, h, lb ? 'Bj' : fmt(Bj) + ' m', { left: true });
    S.dimH(0, Lb, -h - 0.6, lb ? 'Lb' : fmt(Lb) + ' m');
    S.text(Lb / 2, -h - 1.5, 'garis putus = abutment di bawah dek' + (g.rail ? '; merah = sandaran' : ''), { size: 10 });
    return S;
  },
  detail(cc, d) {
    const mono = d.per === 'Monolit';
    const S = new Scene(
      cc,
      900,
      520,
      mono ? 'DETAIL TUMPUAN PELAT MONOLIT PADA ABUTMENT' : 'DETAIL PERLETAKAN ELASTOMER PADA ABUTMENT',
      { x0: -0.4, x1: 4.0, y0: -0.2, y1: 2.4 },
      1,
    );
    S.poly(
      [
        [0, 0],
        [1.3, 0],
        [1.0, 1.5],
        [0, 1.5],
      ],
      { fill: C.batu, hatch: 'o' },
    );
    if (mono) S.text(1.15, 1.35, 'pelat menyatu dengan abutment', { align: 'left', size: 11 });
    else {
      S.rect(0.2, 1.5, 0.8, 0.06, { fill: '#8D6E63', stroke: '#5D4037' });
      S.rect(0.3, 1.56, 0.5, 0.1, { fill: '#37474F', stroke: '#111' });
      S.text(1.1, 1.58, 'perletakan elastomer', { align: 'left', size: 11 });
    }
    S.rect(0.15, mono ? 1.5 : 1.66, 3.2, 0.4, { fill: C.beton, hatch: '/' });
    S.text(1.9, mono ? 1.7 : 1.86, 'pelat / gelagar', { size: 11 });
    S.text(0.3, 0.7, 'abutment', { size: 11 });
    return S;
  },
};
module.exports = R;
