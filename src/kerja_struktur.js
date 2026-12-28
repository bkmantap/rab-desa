'use strict';
// Gambar kerja: TPT/plengsengan, jembatan box culvert, dan jembatan cor beton (lihat kerja.js untuk alat gambarnya).
const { KERJA, LEBAR, Lembar, m, detailPipa } = require('./kerja.js');
const ya = v => v === 'Ya';
const beda = (a, b) => Math.abs(a - b) > 0.0005;

// ===== TPT / PLENGSENGAN =====
// penampang: x = 0 di muka belakang dinding (tegak), sisi depan ke kiri (negatif), urugan ke kanan
const GT = d => {
  const q = {
    L: +d.L,
    td: +d.td,
    tp: +d.tp,
    bda: +d.bda,
    bdb: +d.bdb,
    pb: +d.pb,
    pa: +d.pa,
    bp: d.bt === 'Berpondasi',
    gal: +d.gal,
    rk: +d.rk,
    pls: ya(d.pls),
    tl: +d.tl,
    pvc: ya(d.pvc),
    jp: +d.jp,
    jbr: Math.max(1, Math.round(+d.jbr || 1)),
    lur: ya(d.urg) ? +d.lur : 0,
    mat: d.mat === 'Sirtu' ? 'sirtu' : 'timbunan',
  };
  q.top = q.td + q.tp;
  q.tur = +d.tur || q.top;
  q.tumit = q.bp ? Math.max(q.pb - +d.tk - q.bdb, 0) : 0; // bagian pondasi di belakang dinding
  q.xd = -(q.pb - q.tumit); // tepi depan dasar pondasi
  q.xa = q.bp ? q.xd : -q.pa; // tepi depan atas pondasi
  q.kiri = Math.min(q.xd, q.xa, -q.bdb);
  q.yp = Array.from({ length: q.jbr }, (_, i) => q.tp + (q.td * (i + 1)) / (q.jbr + 1));
  q.muka = y => -(q.bdb - ((q.bdb - q.bda) * (y - q.tp)) / q.td); // muka depan dinding pada tinggi y
  q.matNama = q.mat === 'sirtu' ? 'Urugan sirtu dipadatkan' : 'Tanah timbunan dipadatkan';
  return q;
};
KERJA.tpt = {
  judulMemanjang: 'TAMPAK DEPAN',
  melintang(cc, d) {
    const S = new Lembar(cc),
      q = GT(d);
    const x0 = q.kiri - q.rk,
      x1 = Math.max(q.lur, q.tumit + q.rk),
      atas = Math.max(q.top, q.gal, q.lur ? q.tur : 0),
      s = Math.min((LEBAR - 205 - 135) / (x1 - x0), 390 / atas);
    S.sumbu(205 + (LEBAR - 340 - (x1 - x0) * s) / 2 - x0 * s, 70 + (390 + atas * s) / 2, s);
    const X = v => S.X(v),
      Y = v => S.Y(v);
    // galian
    const gd = q.xd - q.rk,
      gb = q.tumit + q.rk;
    S.garis(X(gd), Y(q.gal), X(gd), Y(0), 1, [6, 4]);
    S.garis(X(gd), Y(0), X(gb), Y(0), 1, [6, 4]);
    S.garis(X(gb), Y(0), X(gb), Y(q.gal), 1, [6, 4]);
    S.muka(X(gd), X(gd) - 34, Y(q.gal));
    S.teks(X(gd) - 20, Y(q.gal) - 9, 'M.T.', { size: 10 });
    if (q.lur) {
      S.bidang(
        [
          [0, 0],
          [0, q.tur],
          [q.lur, q.tur],
        ],
        { isi: q.mat, putih: true, w: 0.9 },
      );
    }
    S.bidang(
      [
        [q.xd, 0],
        [q.tumit, 0],
        [q.tumit, q.tp],
        [q.xa, q.tp],
      ],
      { isi: 'batu', putih: true, w: 1.9 },
    );
    S.bidang(
      [
        [-q.bdb, q.tp],
        [0, q.tp],
        [0, q.top],
        [-q.bda, q.top],
      ],
      { isi: 'batu', putih: true, w: 1.9 },
    );
    if (q.pls) {
      const g = S.g,
        o = 4,
        xl = X(q.muka(q.top - q.tl));
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(xl, Y(q.top - q.tl));
      g.lineTo(xl - o, Y(q.top - q.tl));
      g.lineTo(X(-q.bda) - o, Y(q.top) - o);
      g.lineTo(X(0) + o, Y(q.top) - o);
      g.lineTo(X(0) + o, Y(q.top - q.tl));
      g.lineTo(X(0), Y(q.top - q.tl));
      g.stroke();
    }
    if (q.pvc)
      for (const y of q.yp) {
        const xf = q.muka(y) - 0.08,
          xb = 0.12,
          t = 0.028,
          dy = 0.05 * (xb - xf);
        S.bidang(
          [
            [xf, y - dy + t],
            [xb, y + dy + t],
            [xb, y + dy - t],
            [xf, y - dy - t],
          ],
          { putih: true, w: 1.2 },
        );
      }
    // ukuran
    const b0 = Y(0),
      uniq = a => a.filter((v, i) => !i || Math.abs(v - a[i - 1]) > 0.0005);
    S.ukurH(uniq([gd, q.xd, q.tumit, gb]), b0 + 32, b0 + 8);
    const r2 = uniq([q.xd, -q.bdb, 0, q.tumit].sort((a, b) => a - b));
    if (r2.length > 2) S.ukurH(r2, b0 + 58, b0 + 38);
    S.ukurH(q.lur ? [-q.bda, 0, q.lur] : [-q.bda, 0], Y(Math.max(q.top, q.lur ? q.tur : 0)) - 30, Y(q.top) - 8);
    const xr = X(x1) + 34;
    S.ukurV([0, q.gal], xr + 60, xr + 44);
    S.ukurV([0, q.top], xr + 30, xr + 5);
    S.ukurV([0, q.tp, q.top], xr, X(x1) + 6);
    if (!q.bp && beda(q.pa, q.pb)) S.teks(X((q.kiri + 0) / 2), b0 + 82, '(lebar atas pondasi ' + m(q.pa) + ')', { size: 10.5 });
    if (q.lur && beda(q.tur, q.top))
      S.teks(X(q.lur) + 6, Y(q.tur) - 12, 'tinggi urugan ' + m(q.tur), { size: 10.5, align: 'left', latar: true });
    const K = [
      { px: X(q.muka(q.tp + q.td * 0.8) * 0.75), py: Y(q.tp + q.td * 0.8), t: ['Dinding pasangan', 'batu kali 1 : 5'] },
      { px: X(q.xd + q.pb * 0.15), py: Y(q.tp * 0.45), t: ['Pondasi pasangan', 'batu kali 1 : 5'] },
    ];
    if (q.pls) K.push({ px: X(-q.bda) - 2, py: Y(q.top) - 3, t: 'Plesteran + acian' });
    if (q.pvc)
      K.push({
        px: X(q.muka(q.yp[0]) - 0.05),
        py: Y(q.yp[0] - 0.03),
        t: ['Pipa PVC Ø2"', 'jarak ' + m(q.jp) + (q.jbr > 1 ? ', ' + q.jbr + ' baris' : '')],
      });
    S.deret(K, Math.min(X(gd) - 52, 168), 46, b0 + 20, 'kiri');
    if (q.lur)
      S.tunjuk(
        X(q.lur * 0.45),
        Y(q.tur * 0.72),
        Math.min(X(q.lur * 0.62) + 10, LEBAR - 210),
        Y(q.tur * 0.14),
        q.mat === 'sirtu' ? ['Urugan sirtu', 'dipadatkan'] : ['Tanah timbunan', 'dipadatkan'],
        'kanan',
      );
    S.judul('POTONGAN MELINTANG A-A');
    return S;
  },
  memanjang(cc, d) {
    const S = new Lembar(cc),
      q = GT(d);
    const x0 = 160,
      x1 = LEBAR - 110,
      s = Math.min(320 / Math.max(q.top, q.gal), (x1 - x0) / 3),
      Lg = (x1 - x0) / s;
    S.sumbu(x0, 90 + (320 + q.top * s) / 2, s);
    const Y = v => S.Y(v);
    S.kotak(0, q.tp, Lg, q.td, { isi: 'batu', w: 1.8 });
    S.kotak(0, 0, Lg, q.tp, { isi: 'batu', w: 1.8 });
    if (q.pls) {
      S.kotak(0, q.top - q.tl, Lg, q.tl, { isi: 'plester', putih: true, w: 1.2 });
      S.garis(x0, Y(q.top) - 4, x1, Y(q.top) - 4, 1);
    }
    const mulai = Math.min(0.4, q.jp / 2),
      P = [];
    if (q.pvc) {
      for (let x = mulai; x < Lg - 0.05; x += q.jp) P.push(x);
      const g = S.g;
      for (const y of q.yp)
        P.forEach(x => {
          g.beginPath();
          g.arc(S.X(x), Y(y), Math.max(3.5, 0.03 * s), 0, 6.3);
          g.fillStyle = '#fff';
          g.fill();
          g.fillStyle = '#000';
          g.lineWidth = 1.4;
          g.stroke();
        });
      if (P.length > 1) S.ukurH(P.slice(0, 3), Y(q.top) - 28, Y(q.top) - 9);
    }
    S.garis(x0 - 22, Y(q.gal), x1 + 14, Y(q.gal), 1, [8, 4]);
    S.teks(x1 + 2, Y(q.gal) - 7, 'M.T.', { size: 10, align: 'left', latar: true });
    S.potong(x0 + (x1 - x0) * 0.7, Y(q.top) - 4, Y(0));
    S.ukurV([0, q.gal], x1 + 72, x1 + 50);
    S.ukurV([0, q.tp, q.top], x1 + 42, x1 + 6);
    S.ukurTotal(x0, x1, Y(0) + 38, Y(0) + 8, 'panjang TPT ' + m(q.L) + ' (digambar sebagian)');
    const K = [
      { px: x0 + 20, py: Y(q.tp + q.td * 0.72), t: ['Dinding pasangan', 'batu kali 1 : 5'] },
      { px: x0 + 28, py: Y(q.tp * 0.45), t: ['Pondasi (di bawah', 'muka tanah)'] },
    ];
    if (q.pls) K.push({ px: x0 + 10, py: Y(q.top - q.tl / 2), t: 'Plesteran + acian' });
    if (q.pvc) K.push({ px: S.X(mulai), py: Y(q.yp[0]), t: 'Pipa PVC Ø2"' });
    S.deret(K, 134, 50, Y(0) + 30, 'kiri');
    S.judul('TAMPAK DEPAN');
    return S;
  },
  denah(cc, d) {
    const S = new Lembar(cc),
      q = GT(d);
    const x0 = 160,
      x1 = LEBAR - 92,
      yA = Math.max(q.lur, q.tumit), // belakang di atas
      s = Math.min(330 / (yA - q.kiri), 190),
      Lg = (x1 - x0) / s;
    S.sumbu(x0, 85 + (330 + (yA + q.kiri) * s) / 2, s);
    const Y = v => S.Y(v);
    if (q.lur) S.kotak(0, 0, Lg, q.lur, { isi: q.mat, w: 1 });
    S.kotak(0, q.xd, Lg, q.pb, { w: 1, dash: [6, 4] });
    S.kotak(0, -q.bdb, Lg, q.bdb - q.bda, { putih: true, w: 1 });
    S.kotak(0, -q.bda, Lg, q.bda, { isi: q.pls ? 'plester' : 'batu', putih: true, w: 2 });
    const mulai = Math.min(0.4, q.jp / 2),
      P = [];
    if (q.pvc) {
      const g = S.g;
      for (let x = mulai; x < Lg - 0.05; x += q.jp) P.push(x);
      g.lineWidth = 0.8;
      g.setLineDash([3, 2]);
      P.forEach(x => g.strokeRect(S.X(x) - 3, Y(0.12), 6, (0.2 - q.muka(q.yp[0])) * s));
      g.setLineDash([]);
      if (P.length > 1) S.ukurH(P.slice(0, 3), Y(yA) - 26, Y(yA) - 6);
    }
    S.potong(x0 + (x1 - x0) * 0.7, Y(yA), Y(q.kiri));
    S.tandaA(x0 + (x1 - x0) * 0.87, Y(yA), Y(q.kiri));
    const ys = [q.kiri, -q.bdb, -q.bda, 0, ...(q.tumit ? [q.tumit] : []), ...(q.lur ? [q.lur] : [])]
      .sort((a, b) => a - b)
      .filter((v, i, a) => !i || v - a[i - 1] > 0.0005);
    S.ukurV([ys[0], ys[ys.length - 1]], x1 + 78, x1 + 46);
    S.ukurV(ys, x1 + 40, x1 + 6);
    S.ukurTotal(x0, x1, Y(q.kiri) + 52, Y(q.kiri) + 8, 'panjang TPT ' + m(q.L) + ' (digambar sebagian)');
    const xm = x0 + (x1 - x0) * 0.4;
    S.teks(xm, Y(q.kiri) + 16, 'sisi depan', { size: 10.5 });
    const K = [
      { px: x0 + 12, py: Y(-q.bda / 2), t: q.pls ? ['Puncak dinding', '(plesteran + acian)'] : ['Puncak dinding', 'pasangan batu kali'] },
    ];
    if (q.bdb > q.bda) K.push({ px: x0 + 22, py: Y(-(q.bda + q.bdb) / 2), t: 'Muka miring dinding' });
    K.push({ px: x0 + 30, py: Y(q.kiri), t: ['Tepi pondasi', '(di dalam tanah)'] });
    if (q.lur)
      K.push({ px: x0 + 10, py: Y(q.lur * 0.6), t: q.mat === 'sirtu' ? ['Urugan sirtu', 'dipadatkan'] : ['Tanah timbunan', 'dipadatkan'] });
    if (q.pvc) K.push({ px: S.X(mulai), py: Y(0.09), t: ['Pipa PVC Ø2"', 'menembus dinding'] });
    S.deret(K, 128, 50, Y(q.kiri) + 24, 'kiri');
    S.judul('DENAH (TAMPAK ATAS)');
    return S;
  },
  detail(cc, d) {
    const S = new Lembar(cc),
      q = GT(d);
    const pipa = c => detailPipa(S, c.x, c.w, 20, q, 'sisi depan');
    const topi = c => {
      const s = Math.min(150 / q.bda, 700),
        y0 = c.y + 150,
        y1 = c.y + 370,
        bw = q.bda * s,
        a = c.x + c.w / 2 + 30 - bw / 2,
        o = 13,
        tl = Math.max(26, Math.min(q.tl * s, 110)),
        mir = Math.min(60, ((q.bdb - q.bda) / q.td) * (y1 - y0)),
        kx = y => a - (mir * (y - y0)) / (y1 - y0);
      S.bidangPx(
        [
          [a, y0],
          [a + bw, y0],
          [a + bw, y1],
          [a - mir, y1],
        ],
        { isi: 'batu' },
      );
      S.bidangPx(
        [
          [a, y0],
          [kx(y0 + tl), y0 + tl],
          [kx(y0 + tl) - o, y0 + tl],
          [a - o, y0 - o],
          [a + bw + o, y0 - o],
          [a + bw + o, y0 + tl],
          [a + bw, y0 + tl],
          [a + bw, y0],
        ],
        { isi: 'plester', putih: true, w: 1.6 },
      );
      S.potong2(a - mir - 8, a + bw + 8, y1);
      S.sumbu(a, y0, s);
      S.ukurH([0, q.bda], y0 - o - 30, y0 - o - 4);
      const xv = a + bw + o + 26;
      S.garis(xv, y0 - 6, xv, y0 + tl + 6, 0.7);
      for (const y of [y0, y0 + tl]) {
        S.garis(a + bw + o + 4, y, xv + 6, y, 0.45);
        S.tik(xv, y);
      }
      S.teks(xv + 9, y0 + tl / 2, m(q.tl), { align: 'left' });
      S.tunjuk(a - o / 2, y0 + tl * 0.6, c.x + 112, y0 + 50, ['Plesteran 1PC:3Ps', 't = 0,015 + acian']);
      S.tunjuk(a + bw * 0.2, y0 + 150, c.x + 104, y0 + 104, ['Pasangan batu', '1PC:5Ps']);
      S.teks(a - mir - 30, y1 + 26, 'sisi depan', { size: 10.5 });
      S.teks(a + bw + 24, y1 + 26, 'sisi tanah', { size: 10.5 });
      return 'PLESTERAN TOPI TPT';
    };
    const L = [];
    if (q.pvc) L.push(pipa);
    if (q.pls) L.push(topi);
    if (L.length) S.petak(L);
    else S.teks(LEBAR / 2, 260, 'Tidak ada detail khusus: tanpa pipa drain dan plesteran.', { size: 12 });
    S.judul('GAMBAR DETAIL');
    return S;
  },
};

// tampak samping wingwall: trapesium dengan ukuran, di dalam kotak detail
const detailSayap = (S, c, w, isi) => {
  const H = Math.max(w.a, w.b),
    s = Math.min((c.w - 190) / w.l, (c.h - 95) / H);
  S.sumbu(c.x + (c.w - w.l * s) / 2 - 5, c.y + 35 + (c.h - 95 + H * s) / 2, s);
  S.bidang(
    [
      [0, 0],
      [w.l, 0],
      [w.l, w.b],
      [0, w.a],
    ],
    { isi, w: 1.8 },
  );
  S.ukurH([0, w.l], S.Y(0) + 30, S.Y(0) + 6);
  S.ukurV([0, w.a], S.X(0) - 24, S.X(0) - 5);
  S.ukurV([0, w.b], S.X(w.l) + 28, S.X(w.l) + 5);
  S.teks(c.x + c.w / 2, c.y + 12, 'tebal rata-rata ' + m(w.t) + ', 4 buah', { size: 10.5 });
  return 'TAMPAK SAMPING WINGWALL';
};
// sayap pada denah: pangkal (x, y) piksel-meter, arah keluar ex (searah aliran) dan sy (ke samping)
const sayapDenah = (S, x, y, ex, sy, l, t, isi) => {
  const u = [ex * 0.8, sy * 0.6],
    n = [-ex * 0.6 * t, sy * 0.8 * t]; // tegak lurus, ke arah luar
  S.bidang(
    [
      [x, y],
      [x + u[0] * l, y + u[1] * l],
      [x + u[0] * l + n[0], y + u[1] * l + n[1]],
      [x + n[0], y + n[1]],
    ],
    { isi, putih: true, w: 1.6 },
  );
};
const stros = (S, x, sd, sp) => {
  // tiang digambar sebagian bila panjang
  S.kotak(x - sd / 2, -sp, sd, sp, { isi: 'beton', putih: true, w: 1.4 });
};

// ===== JEMBATAN BOX CULVERT =====
const GB = d => {
  const [, a, b] = String(d.uk).match(/(\d+)x(\d+)/) || [0, 100, 100];
  const q = {
    B: a / 100,
    H: b / 100,
    tw: +d.tw,
    n: d.sus === 'Berjajar searah jalan' ? Math.max(1, Math.round(+d.nb)) : 1,
    tlk: +d.tlk,
    tps: +d.tps,
    ls: +d.ls,
    cov: +d.cov || 0,
    L: +d.L,
    hw: ya(d.hw),
    hwt: +d.hwt,
    ww: ya(d.ww),
    wwl: +d.wwl,
    wwa: +d.wwa,
    wwb: +d.wwb,
    wwt: +d.wwt,
    rail: ya(d.rail),
    str: ya(d.str),
    sd: +d.sd,
    sp: +d.sp,
    sj: +d.sj,
    sn: Math.max(1, Math.round(+d.sn)),
    mutu: String(d.mutu).replace('.', ','),
  };
  q.Bo = q.B + 2 * q.tw;
  q.Ho = q.H + 2 * q.tw;
  q.hb = (q.n * q.Bo) / 2;
  q.W = q.hb + q.ls;
  q.yb = q.tlk + q.tps;
  q.ybox = q.yb + q.Ho;
  q.top = q.ybox + q.cov;
  q.hwl = +d.hwl || 2 * q.W;
  q.hwh = +d.hwh || q.Ho + q.cov;
  q.uk = m(q.B) + ' x ' + m(q.H) + ' x 1,00';
  q.leb = Math.min(0.05, q.ls);
  return q;
};
const lubangBox = (S, q, y0) => {
  for (let i = 0; i < q.n; i++) {
    const x = -q.hb + i * q.Bo;
    S.kotak(x, y0, q.Bo, q.Ho, { isi: 'pracetak', putih: true, w: 2 });
    S.kotak(x + q.tw, y0 + q.tw, q.B, q.H, { putih: true, lubang: true, w: 1.8 });
  }
};
KERJA.box = {
  melintang(cc, d) {
    const S = new Lembar(cc),
      q = GB(d),
      ys = q.str ? Math.min(q.sp, q.top * 0.7) : 0,
      rl = q.rail ? 1.2 : 0,
      T = q.top + ys + rl;
    const s = Math.min((LEBAR - 200 - 110) / (2 * q.W), 385 / T);
    S.sumbu(200 + (LEBAR - 310) / 2, 75 + (385 + T * s) / 2 - ys * s, s);
    const X = v => S.X(v),
      Y = v => S.Y(v);
    for (const a of [-1, 1]) {
      const e = X(a * q.W);
      S.garis(e, Y(q.top), e, Y(0), 1, [6, 4]);
      S.muka(e, e + a * 24, Y(q.top));
      S.kotak(a > 0 ? q.hb : -q.W, 0, q.ls, q.top, { isi: 'sirtu', w: 0.8 });
    }
    if (q.cov) S.kotak(-q.hb, q.ybox, 2 * q.hb, q.cov, { isi: 'sirtu', w: 0.8 });
    S.garis(X(-q.W), Y(0), X(q.W), Y(0), 1, [6, 4]);
    if (q.str) {
      for (let i = 0; i < q.sn; i++) {
        const x = q.sn === 1 ? 0 : -q.hb * 0.75 + (i * 1.5 * q.hb) / (q.sn - 1);
        stros(S, x, q.sd, ys);
        if (ys < q.sp) S.potong2(X(x - q.sd / 2) - 4, X(x + q.sd / 2) + 4, Y(-ys));
      }
    }
    S.kotak(-q.hb - q.leb, 0, 2 * (q.hb + q.leb), q.tps, { isi: 'pasir', putih: true, w: 1 });
    S.kotak(-q.hb - q.leb, q.tps, 2 * (q.hb + q.leb), q.tlk, { isi: 'beton', putih: true, w: 1.2 });
    lubangBox(S, q, q.yb);
    if (q.rail) {
      for (const a of [-1, 1]) S.garis(X(a * (q.hb - 0.05)), Y(q.top), X(a * (q.hb - 0.05)), Y(q.top + 1.2), 2.6);
      for (const h of [0.6, 1.2]) S.garis(X(-q.hb + 0.05), Y(q.top + h), X(q.hb - 0.05), Y(q.top + h), h > 1 ? 2.6 : 1.2);
    }
    S.teks(X(-q.W) - 13, Y(q.top) - 9, 'M.T.', { size: 10 });
    const b0 = Y(-ys),
      xs = [-q.W, ...Array.from({ length: q.n + 1 }, (_, i) => -q.hb + i * q.Bo), q.W];
    S.ukurH(xs, b0 + 34, Y(0) + 8);
    S.ukurH([-q.W, q.W], b0 + 58, b0 + 40);
    const dl = [];
    for (let i = 0; i < q.n; i++) {
      const x = -q.hb + i * q.Bo;
      if (!i) dl.push(x);
      dl.push(x + q.tw, x + q.tw + q.B, x + q.Bo);
    }
    S.ukurH(dl, Y(q.top + rl) - 30, Y(q.top) - 6);
    const xr = X(q.W) + 40;
    S.ukurV([0, q.top], xr + 46, X(q.W) + 28);
    const yv = [0, q.tps, q.yb, q.yb + q.tw, q.yb + q.tw + q.H, q.ybox];
    if (q.cov) yv.push(q.top);
    S.ukurV(yv, xr, X(q.W) + 6);
    const K = [
      { px: X(-q.hb + q.tw / 2), py: Y(q.yb + q.Ho * 0.55), t: ['Box culvert pracetak', q.uk] },
      { px: X(-q.hb + 0.04), py: Y(q.tps + q.tlk / 2), t: ['Lantai kerja ' + q.mutu, 't = ' + m(q.tlk)] },
      { px: X(-q.hb + 0.1), py: Y(q.tps / 2), t: 'Pasir urug t = ' + m(q.tps) },
      { px: X(-q.W + q.ls * 0.35), py: Y(q.ybox - q.Ho * 0.2), t: 'Urugan sirtu dipadatkan' },
    ];
    if (q.rail) K.push({ px: X(-q.hb + 0.05), py: Y(q.top + 0.9), t: ['Railing besi', 'tinggi 1,20'] });
    if (q.str)
      K.push({ px: X((q.sn === 1 ? 0 : -q.hb * 0.75) - q.sd * 0.25), py: Y(-ys * 0.6), t: ['Stros Ø' + m(q.sd), 'panjang ' + m(q.sp)] });
    S.deret(K, 166, 46, b0 + 40, 'kiri');
    S.judul('POTONGAN MELINTANG A-A');
    return S;
  },
  memanjang(cc, d) {
    const S = new Lembar(cc),
      q = GB(d);
    const penuh = q.L <= 4.001,
      Lg = penuh ? q.L : 4,
      px = q.ww ? q.wwl * 0.8 : 0.2,
      rl = q.rail ? 1.2 : 0,
      x0 = 165,
      x1 = LEBAR - 105,
      s = Math.min((x1 - x0) / (Lg + 2 * px), 330 / (q.top + rl));
    const xa = x0 + (x1 - x0 - Lg * s) / 2;
    const sy = Math.min(s * 1.8, 330 / (q.top + rl));
    S.sumbu(xa, 95 + (330 + (q.top + rl) * sy) / 2 - 0, s, sy);
    const X = v => S.X(v),
      Y = v => S.Y(v);
    // sayap terlihat di belakang ujung box
    if (q.ww)
      for (const [x, a] of [
        [0, -1],
        [Lg, 1],
      ])
        S.bidang(
          [
            [x, q.yb],
            [x + a * px, q.yb],
            [x + a * px, q.yb + q.wwb],
            [x, q.yb + q.wwa],
          ],
          { isi: 'batu', w: 1.2 },
        );
    S.kotak(0, 0, Lg, q.tps, { isi: 'pasir', putih: true, w: 1 });
    S.kotak(0, q.tps, Lg, q.tlk, { isi: 'beton', putih: true, w: 1.2 });
    if (q.cov) S.kotak(0, q.ybox, Lg, q.cov, { isi: 'sirtu', w: 1 });
    S.kotak(0, q.yb + q.tw, Lg, q.H, { putih: true, w: 1 });
    S.kotak(0, q.yb, Lg, q.tw, { isi: 'pracetak', putih: true, w: 1.8 });
    S.kotak(0, q.ybox - q.tw, Lg, q.tw, { isi: 'pracetak', putih: true, w: 1.8 });
    const sb = [];
    for (let x = 1; x < Lg - 0.01; x += 1) sb.push(x);
    sb.forEach(x => S.garis(X(x), Y(q.yb), X(x), Y(q.ybox), 2.4));
    // headwall di atas box (tepi luar rata dengan ujung box)
    const hAtas = q.yb + q.hwh - q.ybox;
    if (q.hw && hAtas > 0.01) for (const x of [0, Lg - q.hwt]) S.kotak(x, q.ybox, q.hwt, hAtas, { isi: 'batu', putih: true, w: 1.8 });
    if (q.rail) for (const x of [0.1, Lg - 0.1]) S.garis(X(x), Y(q.top), X(x), Y(q.top + 1.2), 3);
    S.garis(X(-px) - 10, Y(q.top), X(0), Y(q.top), 0.8, [8, 4]);
    S.garis(X(Lg), Y(q.top), X(Lg + px) + 10, Y(q.top), 0.8, [8, 4]);
    S.muka(X(-px) - 10, X(Lg + px) + 10, Y(0));
    if (!penuh) S.potong(X(2.5), Y(q.top), Y(0));
    if (Lg >= 1) S.ukurH(sb.length ? [0, sb[0]] : [0, Lg], Y(q.top + rl) - 28, Y(q.top + rl) - 6);
    const xr = X(Lg + px) + 40;
    S.ukurV([0, q.top], xr + 42, X(Lg + px) + 24);
    const yv = [0, q.tps, q.yb, q.yb + q.tw, q.ybox - q.tw, q.ybox];
    if (q.cov) yv.push(q.top);
    S.ukurV(yv, xr, X(Lg + px) + 6);
    S.ukurTotal(X(0), X(Lg), Y(0) + 42, Y(0) + 12, 'panjang box ' + m(q.L) + (penuh ? '' : ' (digambar sebagian)'));
    S.panah((X(0) + X(Lg)) / 2 - 60, Y(q.yb + q.Ho / 2), (X(0) + X(Lg)) / 2 - 5, Y(q.yb + q.Ho / 2), 1.4);
    S.teks((X(0) + X(Lg)) / 2 - 32, Y(q.yb + q.Ho / 2) + 14, 'arah aliran', { latar: true, size: 10.5 });
    const K = [
      { px: X(0) + 14, py: Y(q.ybox - q.tw / 2), t: 'Pelat atas box' },
      { px: X(sb[0] || Lg * 0.4), py: Y(q.yb + q.Ho * 0.6), t: ['Sambungan segmen', 'diberi sealant'] },
      { px: X(0) + 20, py: Y(q.yb + q.tw / 2), t: 'Pelat bawah box' },
      { px: X(0) + 28, py: Y(q.tps + q.tlk / 2), t: 'Lantai kerja t = ' + m(q.tlk) },
      { px: X(0) + 36, py: Y(q.tps / 2), t: 'Pasir urug t = ' + m(q.tps) },
    ];
    if (q.ww) K.push({ px: X(-px * 0.6), py: Y(q.yb + (q.wwa + q.wwb) * 0.32), t: ['Wingwall', 'pasangan batu'] });
    if (q.hw && hAtas > 0.01) K.push({ px: X(q.hwt * 0.4), py: Y(q.ybox + hAtas * 0.6), t: 'Headwall' });
    if (q.rail) K.push({ px: X(0.1), py: Y(q.top + 0.8), t: ['Railing besi', 'tinggi 1,20'] });
    S.deret(K, 134, 46, Y(0) + 50, 'kiri');
    if (q.str)
      S.teks(
        LEBAR / 2,
        Y(0) + 74,
        'stros di bawah bedding: Ø' + m(q.sd) + ', panjang ' + m(q.sp) + ', jarak ' + m(q.sj) + ' (lihat Potongan A-A)',
        { size: 10.5 },
      );
    S.judul('POTONGAN MEMANJANG B-B', sy > s * 1.05 ? 'Tidak berskala (NTS), arah tegak diperbesar. Semua ukuran dalam meter.' : undefined);
    return S;
  },
  denah(cc, d) {
    const S = new Lembar(cc),
      q = GB(d);
    const penuh = q.L <= 5.001,
      Lg = penuh ? q.L : 5,
      hy = Math.max(q.hw ? q.hwl / 2 : 0, q.W),
      wy = q.ww ? q.wwl * 0.6 + q.wwt * 0.8 : 0,
      wx = q.ww ? q.wwl * 0.8 + 0.02 : 0,
      x0 = 160,
      x1 = LEBAR - 100,
      s = Math.min((x1 - x0) / (Lg + 2 * wx), 360 / (2 * (hy + wy)));
    S.sumbu(x0 + (x1 - x0 - Lg * s) / 2, 262, s);
    const X = v => S.X(v),
      Y = v => S.Y(v);
    for (const a of [-1, 1]) S.kotak(0, a > 0 ? q.hb : -q.W, Lg, q.ls, { isi: 'sirtu', w: 1 });
    for (let j = 0; j < q.n; j++) {
      const y = -q.hb + j * q.Bo;
      S.kotak(0, y, Lg, q.Bo, { putih: true, isi: 'pracetak', w: 1.8 });
      for (const yy of [y + q.tw, y + q.tw + q.B]) S.garis(X(0), Y(yy), X(Lg), Y(yy), 0.9, [6, 4]);
    }
    const sb = [];
    for (let x = 1; x < Lg - 0.01; x += 1) sb.push(x);
    sb.forEach(x => S.garis(X(x), Y(q.hb), X(x), Y(-q.hb), 2.2));
    if (q.hw)
      for (const x of [0, Lg - q.hwt])
        for (const a of [-1, 1])
          S.kotak(x, a > 0 ? q.hb : -q.hwl / 2, q.hwt, Math.max(q.hwl / 2 - q.hb, 0), { isi: 'batu', putih: true, w: 1.8 });
    if (q.ww)
      for (const [x, ex] of [
        [0, -1],
        [Lg, 1],
      ])
        for (const sy of [-1, 1]) sayapDenah(S, x, sy * (hy - 0.0), ex, sy, q.wwl, q.wwt, 'batu');
    if (q.rail) for (const x of [0.1, Lg - 0.1]) S.garis(X(x), Y(q.hb), X(x), Y(-q.hb), 3.4);
    const xb = [X(0) - 26, X(Lg) + 26];
    S.garis(xb[0], Y(0), xb[1], Y(0), 0.6, [14, 3, 2, 3]);
    S.tandaPotong(xb[0] - 8, Y(0), 'B', 0, -1);
    S.tandaPotong(xb[1] + 8, Y(0), 'B', 0, -1);
    const xm = (X(0) + X(Lg)) / 2;
    S.panah(xm - 100, Y(0) - 14, xm - 30, Y(0) - 14, 1.6);
    S.teks(xm - 65, Y(0) + 12, 'arah aliran', { latar: true, size: 10.5 });
    if (!penuh) S.potong(X(3.5), Y(q.W), Y(-q.W));
    S.tandaA(X(penuh ? Lg * 0.72 : 4.2), Y(q.W), Y(-q.W));
    const ys = [-q.W, -q.hb, q.hb, q.W],
      xr = X(Lg + wx) + 34;
    S.ukurV([-q.W, q.W], xr + 36, xr + 8);
    S.ukurV(ys, xr, X(Lg) + 44);
    if (sb.length > 1) S.ukurH([sb[0], sb[1]], Y(q.W) - 30, Y(q.W) - 6);
    S.ukurTotal(X(0), X(Lg), Y(-q.W) + 52, Y(-q.W) + 8, 'panjang box ' + m(q.L) + (penuh ? '' : ' (sebagian)'));
    const K = [
      { px: X(0.62), py: Y(q.hb - q.tw / 2), t: ['Box culvert pracetak', q.n > 1 ? q.n + ' box berjajar' : q.uk] },
      { px: X(0.7), py: Y(-q.hb - q.ls * 0.5), t: ['Urugan sirtu', 'dipadatkan'] },
    ];
    if (q.hw && q.hwl / 2 > q.hb + 0.01) K.push({ px: X(q.hwt * 0.4), py: Y((q.hb + q.hwl / 2) / 2), t: ['Headwall', 't = ' + m(q.hwt)] });
    if (q.ww) K.push({ px: X(-q.wwl * 0.55), py: Y(hy + q.wwl * 0.41 + q.wwt * 0.3), t: ['Wingwall p = ' + m(q.wwl), 't = ' + m(q.wwt)] });
    if (q.rail) K.push({ px: X(0.1), py: Y(-q.hb * 0.4), t: 'Railing besi' });
    S.deret(K, Math.min(X(-wx) - 14, 140), 60, Y(-hy - wy) + 10, 'kiri');
    S.judul('DENAH (TAMPAK ATAS)');
    return S;
  },
  detail(cc, d) {
    const S = new Lembar(cc),
      q = GB(d);
    const sambungan = c => {
      const besar = c.h > 300,
        yb = q.yb + q.tw + 0.14,
        s = (besar ? 260 : 150) / yb,
        w = 160 / s;
      S.sumbu(c.x + c.w / 2, c.y + (besar ? 330 : 195), s);
      const X = v => S.X(v),
        Y = v => S.Y(v);
      S.kotak(-w, 0, 2 * w, q.tps, { isi: 'pasir', w: 1 });
      S.kotak(-w, q.tps, 2 * w, q.tlk, { isi: 'beton', w: 1.2 });
      for (const a of [-1, 1]) {
        const x = a > 0 ? 5 / s : -w;
        S.kotak(x, q.yb + q.tw, w - 5 / s, 0.14, { w: 1 });
        S.kotak(x, q.yb, w - 5 / s, q.tw, { isi: 'pracetak', w: 1.8 });
      }
      S.g.fillRect(X(0) - 5, Y(yb), 10, (yb - q.yb) * s);
      S.potong2(X(-w), X(w), Y(yb));
      S.ukurV([0, q.tps, q.yb, q.yb + q.tw], X(w) + 34, X(w) + 6);
      S.deret(
        [
          { px: X(-w * 0.6), py: Y(yb - 0.05), t: 'Dinding box (muka dalam)' },
          { px: X(-w * 0.7), py: Y(q.yb + q.tw / 2), t: 'Pelat bawah box' },
          { px: X(-w * 0.8), py: Y(q.tps + q.tlk / 2), t: 'Lantai kerja ' + q.mutu },
          { px: X(-w * 0.9), py: Y(q.tps / 2), t: 'Pasir urug (bedding)' },
        ],
        X(-w) - 30,
        c.y + 20,
        Y(0) + 12,
      );
      S.tunjuk(X(0) + 3, Y(q.yb + q.tw * 0.75), X(w) + 62, Y(yb) - 2, ['Sealant sekeliling lubang,', 'tiap sambungan 1,00'], 'kanan');
      return 'SAMBUNGAN ANTAR SEGMEN BOX (MEMANJANG)';
    };
    const headwall = c => {
      const H = Math.max(q.hwh, q.Ho),
        s = Math.min((c.w - 130) / q.hwl, (c.h - 105) / H);
      S.sumbu(c.x + c.w / 2 - 15, c.y + 38 + (c.h - 105 + H * s) / 2, s);
      const X = v => S.X(v),
        Y = v => S.Y(v);
      S.kotak(-q.hwl / 2, 0, q.hwl, q.hwh, { isi: 'batu', w: 1.8 });
      lubangBox(S, q, 0);
      const h2 = Math.min(q.hb, q.hwl / 2);
      S.ukurH(
        [-q.hwl / 2, -h2, h2, q.hwl / 2].filter((v, i, a) => !i || v - a[i - 1] > 0.0005),
        Y(0) + 26,
        Y(0) + 6,
      );
      S.ukurH([-q.hwl / 2, q.hwl / 2], Y(0) + 48, Y(0) + 32);
      S.ukurV([0, q.hwh], X(q.hwl / 2) + 30, X(q.hwl / 2) + 5);
      S.teks(X(0), Y(H) - 12, 'tebal ' + m(q.hwt) + ', di hulu dan hilir', { size: 10.5 });
      return 'TAMPAK DEPAN HEADWALL';
    };
    const L = [sambungan];
    if (q.hw) L.push(headwall);
    if (q.ww) L.push(c => detailSayap(S, c, { l: q.wwl, a: q.wwa, b: q.wwb, t: q.wwt }, 'batu'));
    S.petak(L, true);
    S.judul('GAMBAR DETAIL');
    return S;
  },
};

// ===== JEMBATAN COR BETON =====
const GJ = d => {
  const q = {
    Lb: +d.Lb,
    B: +d.Bj,
    tmp: +d.tmp,
    tpl: +d.tpl,
    gel: ya(d.gel),
    ng: Math.max(1, Math.round(+d.ng)),
    bw: +d.bw,
    hg: ya(d.gel) ? +d.hg : 0,
    dia: ya(d.gel) && ya(d.dia),
    nd: Math.max(1, Math.round(+d.nd)),
    bd: +d.bd,
    hd: +d.hd,
    ela: d.per === 'Elastomer',
    jbr: +d.jbr,
    rail: ya(d.rail),
    mat: d.mat === 'Beton siklop' ? 'siklop' : 'batu',
    Lab: +d.Lab || +d.Bj,
    tb: +d.tb,
    la: +d.la,
    lb: +d.lb,
    tp: +d.tpn,
    pa: +d.pa,
    pb: +d.pb,
    gal: +d.gal,
    rk: +d.rk,
    ww: ya(d.ww),
    wwl: +d.wwl,
    wwa: +d.wwa,
    wwb: +d.wwb,
    wwt: +d.wwt,
    pvc: ya(d.pvc),
    jp: +d.jp,
    lur: ya(d.urg) ? +d.lur : 0,
    tur: +d.tur || +d.tb,
    str: ya(d.str),
    sd: +d.sd,
    sp: +d.sp,
    sj: +d.sj,
    sn: Math.max(1, Math.round(+d.sn)),
  };
  q.yd = q.tp + q.tb; // dasar pelat
  q.top = q.yd + q.tpl;
  q.bawah = q.yd - q.hg; // dasar gelagar
  q.nama = q.mat === 'batu' ? 'pasangan batu 1 : 4' : 'beton siklop';
  q.ysg = Math.min(q.gal, q.bawah - 0.2); // dasar sungai: galian dihitung dari sini sampai dasar pondasi
  q.yp = Math.max(q.tp + 0.1, Math.min(Math.max(q.tp + Math.min(0.4, q.tb / 3), q.ysg + 0.2), q.bawah - 0.15)); // pipa di atas dasar sungai
  q.x = Array.from({ length: q.ng }, (_, i) => (q.ng === 1 ? 0 : -q.B / 2 + q.bw / 2 + 0.1 + (i * (q.B - q.bw - 0.2)) / (q.ng - 1)));
  return q;
};
KERJA.jembatan = {
  memanjang(cc, d) {
    const S = new Lembar(cc),
      q = GJ(d),
      ys = q.str ? Math.min(q.sp, 1.2) : 0,
      rl = q.rail ? 1.2 : 0,
      lu = Math.max(q.pb + q.rk, q.lur ? q.la + q.lur : 0, q.lb),
      T = q.top + ys + rl;
    const s = Math.min((LEBAR - 155 - 95) / (q.Lb + 2 * lu), 385 / T);
    S.sumbu(155 + (LEBAR - 250 - q.Lb * s) / 2, 72 + (385 + T * s) / 2 - ys * s, s);
    const X = v => S.X(v),
      Y = v => S.Y(v);
    for (const [o, a] of [
      [0, -1],
      [q.Lb, 1],
    ]) {
      const P = p => p.map(([x, y]) => [o + a * x, y]);
      if (q.lur)
        S.bidang(
          P([
            [q.lb, q.yd - q.tur],
            [q.la, q.yd],
            [q.la + q.lur, q.yd],
          ]),
          { isi: 'sirtu', w: 0.9 },
        );
      const g1 = X(o - a * q.rk),
        g2 = X(o + a * (q.pb + q.rk));
      S.garis(g1, Y(0), g2, Y(0), 1, [6, 4]);
      S.garis(g1, Y(0), g1, Y(q.gal), 1, [6, 4]);
      S.garis(g2, Y(0), g2, Y(q.gal), 1, [6, 4]);
      if (q.str) {
        for (let i = 0; i < q.sn; i++) {
          const x = o + a * (q.sn === 1 ? q.pb / 2 : 0.3 + (i * (q.pb - 0.6)) / (q.sn - 1));
          stros(S, x, q.sd, ys);
          if (ys < q.sp) S.potong2(X(x - q.sd / 2) - 4, X(x + q.sd / 2) + 4, Y(-ys));
        }
      }
      S.bidang(
        P([
          [0, 0],
          [q.pb, 0],
          [q.pa, q.tp],
          [0, q.tp],
        ]),
        { isi: q.mat, putih: true, w: 1.8 },
      );
      S.bidang(
        P([
          [0, q.tp],
          [q.lb, q.tp],
          [q.la, q.yd],
          [0, q.yd],
        ]),
        { isi: q.mat, putih: true, w: 1.8 },
      );
      if (q.pvc) {
        const xb = q.lb - ((q.lb - q.la) * (q.yp - q.tp)) / q.tb;
        S.bidang(
          P([
            [-0.08, q.yp - 0.03],
            [xb + 0.1, q.yp + 0.05],
            [xb + 0.1, q.yp + 0.1],
            [-0.08, q.yp + 0.02],
          ]),
          { putih: true, w: 1.1 },
        );
      }
      // tanah di belakang abutment
      S.muka(X(o + a * (q.la + (q.lur || 0.05))), X(o + a * (lu + 0.05)) + a * 12, Y(q.yd));
    }
    if (q.gel) S.kotak(-q.tmp, q.bawah, q.Lb + 2 * q.tmp, q.hg, { isi: 'beton', putih: true, w: 1.6 });
    S.kotak(-q.tmp, q.yd, q.Lb + 2 * q.tmp, q.tpl, { isi: 'beton', putih: true, w: 2 });
    if (q.dia)
      for (let i = 0; i < q.nd; i++) {
        const x = q.nd === 1 ? q.Lb / 2 : -q.tmp + q.bd / 2 + (i * (q.Lb + 2 * q.tmp - q.bd)) / (q.nd - 1);
        S.kotak(x - q.bd / 2, q.yd - q.hd, q.bd, q.hd, { w: 0.9, dash: [4, 3] });
      }
    if (q.ela) for (const x of [-q.tmp / 2, q.Lb + q.tmp / 2]) S.g.fillRect(X(x) - 9, Y(q.bawah), 18, 5);
    if (q.rail) {
      const n = Math.max(1, Math.round((q.Lb + 2 * q.tmp) / 1.5));
      for (let i = 0; i <= n; i++) {
        const x = -q.tmp + 0.06 + (i * (q.Lb + 2 * q.tmp - 0.12)) / n;
        S.garis(X(x), Y(q.top), X(x), Y(q.top + 1.2), 2.4);
      }
      for (const h of [0.6, 1.2]) S.garis(X(-q.tmp + 0.06), Y(q.top + h), X(q.Lb + q.tmp - 0.06), Y(q.top + h), h > 1 ? 2.4 : 1.2);
    }
    const ysg = q.ysg;
    S.muka(X(q.rk > 0 ? q.rk : 0), X(q.Lb - q.rk), Y(ysg));
    S.teks(X(q.Lb / 2), Y(ysg) - 9, 'dasar sungai', { size: 10.5, latar: true });
    if ((q.bawah - ysg) * s > 60)
      S.ukurTotal(X(0), X(q.Lb), Y(ysg + (q.bawah - ysg) * 0.55), Y(ysg + (q.bawah - ysg) * 0.55) - 6, 'bentang bersih ' + m(q.Lb));
    const b0 = Y(-ys);
    S.ukurH([-q.pb, 0, q.Lb, q.Lb + q.pb], b0 + 34, b0 + 8);
    S.ukurH([-q.tmp, 0, q.Lb, q.Lb + q.tmp], Y(q.top + rl) - 26, Y(q.top + rl) - 6);
    const xr = X(q.Lb + lu) + 30;
    S.ukurV([0, ysg], xr + 38, xr + 10);
    S.ukurV([0, q.tp, q.yd, q.top], xr, X(q.Lb + lu) + 6);
    const K = [
      { px: X(-q.tmp) + 8, py: Y(q.yd + q.tpl / 2), t: ['Pelat beton', "f'c 25, t = " + m(q.tpl)] },
      { px: X(-q.la * 0.8), py: Y(q.tp + q.tb * 0.62), t: ['Dinding abutment', q.nama] },
      { px: X(-q.pb * 0.75), py: Y(q.tp * 0.5), t: ['Pondasi', q.nama] },
    ];
    if (q.gel) K.push({ px: X(-q.tmp) + 14, py: Y(q.yd - q.hg / 2), t: ['Gelagar beton', m(q.bw) + ' x ' + m(q.hg)] });
    if (q.ela) K.push({ px: X(-q.tmp / 2), py: Y(q.bawah) + 3, t: 'Elastomer' });
    if (q.rail) K.push({ px: X(-q.tmp + 0.06), py: Y(q.top + 0.85), t: ['Sandaran besi', 'tinggi 1,20'] });
    if (q.pvc) K.push({ px: X(-q.lb * 0.5), py: Y(q.yp + 0.035), t: ['Pipa PVC Ø2"', 'jarak ' + m(q.jp)] });
    if (q.lur) K.push({ px: X(-q.la - q.lur * 0.62), py: Y(q.yd - q.tur * 0.12), t: 'Urugan sirtu' });
    if (q.str) K.push({ px: X(-(q.sn === 1 ? q.pb / 2 : 0.3)), py: Y(-ys * 0.6), t: ['Stros Ø' + m(q.sd), 'panjang ' + m(q.sp)] });
    S.deret(K, 126, 40, b0 + 40, 'kiri');
    S.teks(
      LEBAR / 2,
      b0 + 62,
      'Lebar dinding abutment: atas ' + m(q.la) + ', bawah ' + m(q.lb) + (beda(q.pa, q.pb) ? '; lebar atas pondasi ' + m(q.pa) : ''),
      { size: 10.5 },
    );
    S.judul('POTONGAN MEMANJANG B-B');
    return S;
  },
  melintang(cc, d) {
    const S = new Lembar(cc),
      q = GJ(d),
      rl = q.rail ? 1.2 : 0,
      ys = q.str ? Math.min(q.sp, 1) : 0,
      T = q.top + rl + ys,
      W = Math.max(q.B, q.Lab);
    const s = Math.min((LEBAR - 180 - 110) / W, 390 / T);
    S.sumbu(180 + (LEBAR - 290) / 2, 70 + (390 + T * s) / 2 - ys * s, s);
    const X = v => S.X(v),
      Y = v => S.Y(v),
      h = q.B / 2;
    // muka abutment terlihat di belakang potongan
    if (q.str) {
      const n = Math.ceil(q.Lab / q.sj - 1e-9);
      for (let i = 0; i <= n; i++) {
        const x = -q.Lab / 2 + q.sd / 2 + (i * (q.Lab - q.sd)) / Math.max(n, 1);
        stros(S, x, q.sd, ys);
        if (ys < q.sp) S.potong2(X(x - q.sd / 2) - 4, X(x + q.sd / 2) + 4, Y(-ys));
      }
    }
    S.kotak(-q.Lab / 2, 0, q.Lab, q.tp, { isi: q.mat, putih: true, w: 1.2 });
    S.kotak(-q.Lab / 2, q.tp, q.Lab, q.tb, { isi: q.mat, putih: true, w: 1.2 });
    const P = [];
    if (q.pvc) {
      const n = Math.max(1, Math.ceil(q.Lab / q.jp - 1e-9)),
        g = S.g;
      for (let i = 0; i <= n; i++) P.push(-q.Lab / 2 + 0.15 + (i * (q.Lab - 0.3)) / n);
      P.forEach(x => {
        g.beginPath();
        g.arc(X(x), Y(q.yp), Math.max(3.5, 0.03 * s), 0, 6.3);
        g.fillStyle = '#fff';
        g.fill();
        g.fillStyle = '#000';
        g.lineWidth = 1.3;
        g.stroke();
      });
    }
    if (q.dia) S.kotak(q.x[0], q.yd - q.hd, q.x[q.ng - 1] - q.x[0], q.hd, { isi: 'beton', putih: true, w: 1 });
    if (q.gel) q.x.forEach(x => S.kotak(x - q.bw / 2, q.bawah, q.bw, q.hg, { isi: 'beton', putih: true, w: 2 }));
    S.kotak(-h, q.yd, q.B, q.tpl, { isi: 'beton', putih: true, w: 2 });
    if (q.rail)
      for (const a of [-1, 1]) {
        S.garis(X(a * (h - 0.06)), Y(q.top), X(a * (h - 0.06)), Y(q.top + 1.2), 3);
        for (const k of [0.6, 1.2]) S.titik(X(a * (h - 0.06)), Y(q.top + k), 4);
      }
    const ysg = q.ysg;
    S.garis(X(-q.Lab / 2) - 30, Y(ysg), X(q.Lab / 2) + 14, Y(ysg), 1, [8, 4]);
    S.teks(X(0), Y(ysg) + 10, 'dasar sungai', { size: 10.5, latar: true });
    const b0 = Y(-ys);
    S.ukurH([-q.Lab / 2, q.Lab / 2], b0 + 34, b0 + 8);
    S.ukurH([-h, h], Y(q.top + rl) - 26, Y(q.top + rl) - 6);
    if (q.gel) {
      const c = [];
      q.x.forEach(x => c.push(x - q.bw / 2, x + q.bw / 2));
      const tmp = c.filter((v, i) => !i || v - c[i - 1] > 0.0005);
      const yy = Y(q.bawah) + 26;
      S.ukurH(tmp, yy, Y(q.bawah) + 4);
    }
    const xr = X(W / 2) + 36;
    S.ukurV([0, q.top], xr + 40, xr + 8);
    S.ukurV(q.gel ? [0, q.tp, q.bawah, q.yd, q.top] : [0, q.tp, q.yd, q.top], xr, X(W / 2) + 6);
    const K = [
      { px: X(-h + 0.1), py: Y(q.yd + q.tpl / 2), t: ['Pelat beton', "f'c 25, t = " + m(q.tpl)] },
      { px: X(-q.Lab / 2 + 0.3), py: Y(q.tp + (ysg - q.tp > 0.3 ? (ysg - q.tp) * 0.5 : q.tb * 0.45)), t: ['Muka abutment', q.nama] },
      { px: X(-q.Lab / 2 + 0.2), py: Y(q.tp * 0.5), t: 'Pondasi' },
    ];
    if (q.rail) K.push({ px: X(-h + 0.06), py: Y(q.top + 0.9), t: ['Sandaran besi', 'tinggi 1,20'] });
    if (q.gel) K.push({ px: X(q.x[0]), py: Y(q.yd - q.hg * 0.6), t: [q.ng + ' gelagar', m(q.bw) + ' x ' + m(q.hg)] });
    if (q.dia)
      K.push({
        px: X(q.x[0] + q.bw / 2 + 0.1),
        py: Y(q.yd - q.hd * 0.4),
        t: ['Diafragma', m(q.bd) + ' x ' + m(q.hd) + ', ' + q.nd + ' buah'],
      });
    if (q.pvc) K.push({ px: X(P[0]), py: Y(q.yp), t: 'Pipa PVC Ø2"' });
    if (q.str) K.push({ px: X(-q.Lab / 2 + q.sd / 2), py: Y(-ys * 0.6), t: ['Stros Ø' + m(q.sd), 'jarak ' + m(q.sj)] });
    S.deret(K, 142, 40, b0 + 30, 'kiri');
    S.teks(LEBAR / 2, b0 + 62, 'Penulangan pelat' + (q.gel ? ' dan gelagar' : '') + ' mengikuti hitungan struktur.', {
      size: 10.5,
      bold: true,
    });
    S.judul('POTONGAN MELINTANG A-A');
    return S;
  },
  denah(cc, d) {
    const S = new Lembar(cc),
      q = GJ(d);
    const h = q.B / 2,
      ha = q.Lab / 2,
      wy = q.ww ? q.wwl * 0.6 + q.wwt * 0.8 : 0.2,
      ux = Math.max(q.lb, q.pb, q.ww ? q.la + q.wwl * 0.8 : 0),
      x0 = 150,
      x1 = LEBAR - 95,
      s = Math.min((x1 - x0) / (q.Lb + 2 * ux), 370 / (2 * (Math.max(h, ha) + wy)));
    S.sumbu(x0 + (x1 - x0 - q.Lb * s) / 2, 262, s);
    const X = v => S.X(v),
      Y = v => S.Y(v);
    if (q.ww)
      for (const [x, ex] of [
        [0, -1],
        [q.Lb, 1],
      ])
        for (const sy of [-1, 1]) sayapDenah(S, x + ex * q.la, sy * ha, ex, sy, q.wwl, q.wwt, q.mat);
    for (const [o, a] of [
      [0, -1],
      [q.Lb, 1],
    ]) {
      const k = l => S.kotak(a > 0 ? o : o - l, -ha, l, q.Lab, { w: 1, dash: [6, 4] });
      k(q.pb);
      S.kotak(a > 0 ? o : o - q.la, -ha, q.la, q.Lab, { isi: q.mat, putih: true, w: 1.6 });
    }
    S.kotak(-q.tmp, -h, q.Lb + 2 * q.tmp, q.B, { putih: true, w: 2.2 });
    for (const x of [0, q.Lb]) S.garis(X(x), Y(h), X(x), Y(-h), 1, [6, 4]);
    if (q.gel)
      q.x.forEach(y =>
        [-1, 1].forEach(a => S.garis(X(-q.tmp), Y(y + (a * q.bw) / 2), X(q.Lb + q.tmp), Y(y + (a * q.bw) / 2), 0.9, [6, 4])),
      );
    if (q.ela) {
      const n = q.gel ? q.ng : Math.max(1, Math.ceil(q.B / q.jbr - 1e-9));
      for (let i = 0; i < n; i++) {
        const y = q.gel ? q.x[i] : -h + ((i + 0.5) * q.B) / n;
        for (const x of [-q.tmp / 2, q.Lb + q.tmp / 2]) S.g.strokeRect(X(x) - 5, Y(y) - 7, 10, 14);
      }
    }
    if (q.rail) for (const a of [-1, 1]) S.garis(X(-q.tmp), Y(a * (h - 0.06)), X(q.Lb + q.tmp), Y(a * (h - 0.06)), 3);
    const b = [X(-q.tmp) - 22, X(q.Lb + q.tmp) + 22];
    S.garis(b[0], Y(0), b[1], Y(0), 0.6, [14, 3, 2, 3]);
    S.tandaPotong(b[0] - 8, Y(0), 'B', 0, -1);
    S.tandaPotong(b[1] + 8, Y(0), 'B', 0, -1);
    const xm = X(q.Lb / 2);
    S.panah(xm - 60, Y(0) - 16, xm + 10, Y(0) - 16, 1.6);
    S.teks(xm - 25, Y(0) + 13, 'arah jalan', { latar: true, size: 10.5 });
    S.tandaA(X(q.Lb * 0.72), Y(h), Y(-h));
    const xr = X(q.Lb + ux) + 26;
    S.ukurV([-h, h], xr, X(q.Lb + q.pb) + 8);
    if (beda(h, ha)) S.ukurV([-ha, ha], xr + 34, xr + 8);
    S.ukurH([-q.tmp, 0, q.Lb, q.Lb + q.tmp], Y(-h) + 48, Y(-h) + 8);
    S.ukurH([-q.tmp, q.Lb + q.tmp], Y(-h) + 72, Y(-h) + 54);
    const K = [
      { px: X(-q.tmp) + 12, py: Y(h * 0.6), t: ['Pelat beton', 't = ' + m(q.tpl)] },
      { px: X(-Math.min(q.la, q.pb) + 0.05), py: Y(-ha * 0.45), t: ['Abutment', '(di bawah pelat)'] },
      { px: X(-q.pb), py: Y(-ha * 0.75), t: 'Tepi pondasi' },
    ];
    if (q.ww)
      K.push({ px: X(-q.la - q.wwl * 0.5), py: Y(ha + q.wwl * 0.38 + q.wwt * 0.3), t: ['Wingwall p = ' + m(q.wwl), 't = ' + m(q.wwt)] });
    if (q.rail) K.push({ px: X(-q.tmp) + 6, py: Y(h - 0.06), t: 'Sandaran besi' });
    if (q.ela)
      K.push({
        px: X(-q.tmp / 2),
        py: Y(q.gel ? q.x[q.ng - 1] : h - q.B / Math.max(1, Math.ceil(q.B / q.jbr - 1e-9)) / 2),
        t: 'Elastomer',
      });
    S.deret(K, Math.min(X(-ux) - 12, 124), 50, Y(-Math.max(h, ha) - wy) + 10, 'kiri');
    S.judul('DENAH (TAMPAK ATAS)');
    return S;
  },
  detail(cc, d) {
    const S = new Lembar(cc),
      q = GJ(d);
    const tumpuan = c => {
      const besar = c.h > 300,
        k = besar ? 1.6 : 1,
        a = c.x + 290,
        y = c.y + (besar ? 210 : 105),
        s = (110 * k) / q.la,
        tp = q.gel ? 58 * k : 40 * k,
        w = q.la * s,
        yb = c.y + (besar ? 400 : 200),
        e = q.ela ? 12 : 0,
        xt = a + w - q.tmp * s; // ujung pelat, muka depan abutment di kanan
      S.bidangPx(
        [
          [a, y],
          [a + w, y],
          [a + w, yb],
          [a - 28, yb],
        ],
        { isi: q.mat, w: 1.8 },
      );
      S.potong2(a - 32, a + w + 4, yb);
      S.bidangPx(
        [
          [xt, y - e - tp],
          [a + w + 190, y - e - tp],
          [a + w + 190, y - e],
          [xt, y - e],
        ],
        { isi: 'beton', putih: true, w: 2 },
      );
      if (e) S.g.fillRect(xt + (q.tmp * s) / 2 - 24, y - e, 48, e);
      S.sumbu(a, 0, s);
      S.ukurH(
        [0, q.la - q.tmp, q.la].filter((v, i, z) => !i || v - z[i - 1] > 0.0005),
        y - e - tp - 28,
        y - e - tp - 6,
      );
      S.tunjuk(a + 20, y + 40, a - 60, y + 40, ['Dinding abutment', q.nama]);
      S.tunjuk(a + w + 120, y - e - tp / 2, a + w + 214, y - e - tp / 2 - 12, q.gel ? 'Gelagar beton' : 'Pelat beton', 'kanan');
      if (e)
        S.tunjuk(xt + (q.tmp * s) / 2 + 18, y - e / 2, a + w + 70, y + 32, ['Perletakan elastomer', '(ukuran sesuai pabrik)'], 'kanan');
      else S.tunjuk(xt + (q.tmp * s) / 2, y, a + w + 70, y + 32, ['Pelat dicor menyatu', 'dengan abutment'], 'kanan');
      return e ? 'PERLETAKAN ELASTOMER PADA ABUTMENT' : 'TUMPUAN MONOLIT PADA ABUTMENT';
    };
    const pipa = c => {
      // filter di belakang dinding
      const xm = c.x + c.w / 2 - 10,
        y = c.y + (c.h > 300 ? 220 : 110),
        t = c.y + 24,
        b = y + 84;
      S.bidangPx(
        [
          [xm - 40, t],
          [xm + 40, t],
          [xm + 40, b],
          [xm - 40, b],
        ],
        { isi: q.mat, w: 1.6 },
      );
      const f = (x, l, isi) =>
        S.bidangPx(
          [
            [x, y - 42],
            [x + l, y - 42],
            [x + l, y + 42],
            [x, y + 42],
          ],
          { isi, w: 1, putih: true },
        );
      f(xm - 66, 26, 'kerikil');
      f(xm - 82, 16, 'ijuk');
      S.garis(xm - 66, y - 42, xm - 66, y + 42, 2.4);
      S.bidangPx(
        [
          [xm - 58, y - 12],
          [xm + 52, y - 5],
          [xm + 52, y + 9],
          [xm - 58, y + 2],
        ],
        { putih: true, w: 1.5 },
      );
      S.panah(xm + 58, y + 3, xm + 84, y + 5);
      S.tunjuk(xm - 74, y - 34, xm - 100, y - 50, 'Ijuk');
      S.tunjuk(xm - 66, y - 10, xm - 100, y - 14, 'Geotekstil');
      S.tunjuk(xm - 52, y + 26, xm - 100, y + 26, 'Kerikil');
      S.tunjuk(xm + 46, y - 2, xm + 70, y - 40, ['Pipa PVC Ø2"', 'jarak ' + m(q.jp)], 'kanan');
      return 'PIPA WEEP HOLE DAN FILTER';
    };
    const L = [tumpuan];
    if (q.ww) L.push(c => detailSayap(S, c, { l: q.wwl, a: q.wwa, b: q.wwb, t: q.wwt }, q.mat));
    if (q.pvc) L.push(pipa);
    S.petak(L, true);
    S.judul('GAMBAR DETAIL');
    return S;
  },
};
