'use strict';
const { R, mk, tt, C, Scene, fmt } = require('./drawings.js');
const cap = (S, x, y, d, lb) =>
  S.text(x, y, lb ? 'Panjang total L' : 'Panjang total L = ' + fmt(d.L) + ' m (digambar sebagian)', { size: 11 });
// sisi tempat kanstin dipasang: 1 = kanan (atas pada denah), -1 = kiri
const sisiK = d => (d.sisi === 'Tidak ada' ? [] : d.sisi === 'Satu sisi' ? [1] : [-1, 1]);
const kdim = d => {
  if (d.kst === 'Cor setempat') {
    const m = String(d.kcs).match(/(\d+)x(\d+)/);
    return { b: +m[1] / 100, h: +m[2] / 100 };
  }
  const m = String(d.kst).match(/(\d+)x(\d+)x(\d+)/);
  return { b: +m[1] / 100, h: +m[2] / 100, p: +m[3] / 100 };
};
// ===== PAVING =====
R.paving = {
  melintang(cc, d, N, lb) {
    const { n, L, yes } = mk(cc, d, N, lb);
    const Bj = n('Bj'),
      tp = parseInt(d.tebal) / 100,
      tpr = parseInt(d.tebal) > 7 ? 0.096 : 0.06, // tebal pasir perata = koefisien AHSP 7.1.1
      tur = yes('urg') ? n('tur') : 0,
      bh = n('bh'),
      th = n('th');
    const k = kdim(d);
    const h = Bj / 2;
    const ys = tur,
      yp = ys + tpr,
      ytop = yp + tp;
    const lur = yes('urg') ? +d.lur || Bj : Bj;
    const ku = d.sisi !== 'Tidak ada';
    const topi = 0.15;
    const S = new Scene(
      cc,
      900,
      560,
      tt('POTONGAN MELINTANG A-A', lb),
      { x0: -h - k.b - bh - 1.4, x1: h + k.b + bh + 1.6, y0: -0.5, y1: ytop + 0.45 },
      3.2,
    );
    S.rect(-h - bh - 2, -0.3, 2 * (h + bh) + 4, 0.3, { fill: C.tanah, stroke: false });
    S.text(0, -0.17, 'tanah dasar', { color: '#8B6B3D', size: 11 });
    if (yes('urg')) S.rect(-lur / 2, 0, lur, tur, { fill: C.sirtu, hatch: '.', stroke: '#8B8560' });
    S.rect(-h, ys, Bj, tpr, { fill: C.pasir });
    S.rect(-h, yp, Bj, tp, { fill: C.paving, hatch: '+' });
    for (const s of [-1, 1]) {
      const ada = sisiK(d).includes(s);
      S.rect(s > 0 ? h - topi : -h, yp, topi, tp, { fill: '#A86A4B', hatch: 'x' });
      if (ada) S.rect(s > 0 ? h : -h - k.b, ytop - k.h, k.b, k.h, { fill: C.lk, hatch: '/' });
      if (yes('bahu')) {
        const x0 = s * (h + (ada ? k.b : 0)),
          x1 = x0 + s * bh;
        S.poly(
          [
            [x0, ys],
            [x1, ys],
            [x1, ys + th - 0.04 * bh],
            [x0, ys + th],
          ],
          { fill: C.sirtu, hatch: '.', stroke: '#8B8560' },
        );
      }
    }
    S.dimH(-h, h, ytop + 0.12, L('Bj'));
    S.dimV(h + k.b + bh + 0.35, yp, ytop, lb ? 'Tp' : fmt(tp) + ' m');
    S.dimV(h + k.b + bh + 0.35, ys, yp, lb ? 'Tr' : fmt(tpr) + ' m');
    if (yes('urg')) S.dimV(h + k.b + bh + 0.35, 0, ys, L('tur'));
    if (yes('bahu')) S.dimH(h + (ku ? k.b : 0), h + (ku ? k.b : 0) + bh, -0.12, L('bh'));
    if (ku) S.dimH(h, h + k.b, ytop + 0.06, lb ? 'Bk' : fmt(k.b) + ' m');
    S.text(
      0,
      ytop + 0.27,
      'paving block (pasir perata & topi uskup dalam AHSP); ' + (ku ? 'kanstin sejajar permukaan; ' : '') + 'strip gelap = topi uskup',
      {
        size: 10,
        color: '#5A3A2A',
      },
    );
    return S;
  },
  memanjang(cc, d, N, lb) {
    const { n, L, yes } = mk(cc, d, N, lb);
    const tp = parseInt(d.tebal) / 100,
      tpr = parseInt(d.tebal) > 7 ? 0.096 : 0.06, // tebal pasir perata = koefisien AHSP 7.1.1
      tur = yes('urg') ? n('tur') : 0,
      ys = tur;
    const S = new Scene(cc, 900, 400, tt('POTONGAN MEMANJANG', lb), { x0: -0.3, x1: 7.4, y0: -0.4, y1: ys + tpr + tp + 0.4 }, 3.2);
    S.rect(0, -0.15, 6, 0.15, { fill: C.tanah, stroke: false });
    if (yes('urg')) S.rect(0, 0, 6, tur, { fill: C.sirtu, hatch: '.', stroke: '#8B8560' });
    S.rect(0, ys, 6, tpr, { fill: C.pasir });
    S.rect(0, ys + tpr, 6, tp, { fill: C.paving, hatch: '+' });
    S.dimV(6.2, ys + tpr, ys + tpr + tp, lb ? 'Tp' : fmt(tp) + ' m');
    cap(S, 3, -0.3, d, lb);
    return S;
  },
  denah(cc, d, N, lb) {
    const { n, L, yes } = mk(cc, d, N, lb);
    const Bj = n('Bj'),
      bh = n('bh');
    const k = kdim(d);
    const h = Bj / 2,
      Lsh = 6;
    const ku = d.sisi !== 'Tidak ada';
    const S = new Scene(
      cc,
      900,
      420,
      tt('TAMPAK ATAS (DENAH)', lb),
      { x0: -1.2, x1: Lsh + 1, y0: -h - k.b - bh - 0.9, y1: h + k.b + bh + 0.5 },
      1,
    );
    S.rect(0, -h, Lsh, Bj, { fill: C.paving });
    for (let i = 0; i < 30; i++)
      for (let j = 0; j < Math.round(Bj / 0.1); j++)
        if ((i + j) % 2 === 0) S.rect(i * 0.2, -h + j * 0.1, 0.2, 0.1, { fill: '#B97B5B', stroke: '#8A5B3B', lw: 0.4 });
    for (const s of [-1, 1]) {
      // topi uskup: blok pengunci tepi yang saling mengunci (selang-seling lebar di luar / lebar di dalam)
      {
        const yo = s > 0 ? h : -h,
          yi = yo - s * 0.15;
        for (let a = 0; a < Lsh - 0.2; a += 0.22) {
          S.poly(
            [
              [a, yo],
              [a + 0.15, yo],
              [a + 0.11, yi],
              [a + 0.04, yi],
            ],
            { fill: '#A86A4B', stroke: '#5A3A2A', lw: 0.8 },
          );
          S.poly(
            [
              [a + 0.15, yo],
              [a + 0.22, yo],
              [a + 0.26, yi],
              [a + 0.11, yi],
            ],
            { fill: '#8E5238', stroke: '#5A3A2A', lw: 0.8 },
          );
        }
      }
      const ada = sisiK(d).includes(s);
      if (ada) S.rect(0, s > 0 ? h : -h - k.b, Lsh, k.b, { fill: C.lk, hatch: '/' });
      if (yes('bahu'))
        S.rect(0, s > 0 ? h + (ada ? k.b : 0) : -h - (ada ? k.b : 0) - bh, Lsh, bh, { fill: C.sirtu, hatch: '.', stroke: '#8B8560' });
    }
    S.dimV(-0.3, -h, h, L('Bj'), { left: true });
    S.text(
      Lsh / 2,
      h + k.b + bh + 0.3,
      'blok cokelat tua di tepi = pengunci topi uskup (saling mengunci)' + (ku ? '; abu-abu = kanstin' : ''),
      {
        size: 10,
      },
    );
    cap(S, Lsh / 2, -h - k.b - bh - 0.5, d, lb);
    return S;
  },
  detail(cc, d) {
    const k = kdim(d);
    const ku = d.sisi !== 'Tidak ada',
      cor = d.kst === 'Cor setempat';
    const S = new Scene(
      cc,
      900,
      520,
      ku ? 'DETAIL KANSTIN DAN TOPI USKUP' : 'DETAIL TEPI PAVING DAN TOPI USKUP',
      { x0: -1.4, x1: 1.4, y0: -0.1, y1: 1.35 },
      1,
    );
    if (d.urg !== 'Tidak') {
      S.rect(-1.2, 0, 1.2, 0.35, { fill: C.sirtu, hatch: '.', stroke: '#8B8560' });
      S.text(-0.6, 0.17, 'urugan sirtu', { size: 11 });
    } else S.text(-0.6, 0.25, 'tanah dasar dipadatkan', { size: 11 });
    S.rect(-1.2, 0.35, 1.2, 0.25, { fill: C.pasir });
    S.text(-0.6, 0.47, 'pasir perata', { size: 11 });
    S.rect(-1.2, 0.6, 1.2, 0.3, { fill: C.paving, hatch: '+' });
    S.text(-0.6, 0.75, 'paving block', { size: 11 });
    S.rect(-0.45, 0.6, 0.2, 0.3, { fill: '#A86A4B', hatch: 'x' });
    S.text(-0.35, 1.0, 'pengunci topi uskup', { size: 10, color: '#5A3A2A' });
    const xb = ku ? 0.65 : 0;
    if (d.bahu !== 'Tidak') {
      S.rect(xb, 0.35, 0.35, 0.3, { fill: C.sirtu, hatch: '.', stroke: '#8B8560' });
      S.text(xb + 0.18, 0.5, 'bahu', { size: 10 });
    }
    if (ku) {
      S.rect(0.05, 0.3, 0.6, 0.6, { fill: C.lk, hatch: '/' });
      S.text(0.35, 0.62, 'kanstin\n' + (cor ? 'cor setempat' : d.kst), { size: 11 });
      if (!cor) {
        S.rect(0, 0.26, 0.7, 0.05, { fill: '#8D6E63', stroke: '#5D4037' });
        S.text(0.35, 0.12, 'spesi pasang\n(semen + pasir)', { size: 10, color: '#5D4037' });
      }
      S.line(-1.2, 0.9, 1.2, 0.9, { color: '#8B6B3D', dash: [3, 3] });
      S.text(0.0, 1.15, 'puncak kanstin sejajar permukaan paving', { size: 11, color: '#555' });
      S.dimH(0.05, 0.65, 1.02, fmt(k.b) + ' m');
      S.dimV(1.1, 0.3, 0.9, fmt(k.h) + ' m');
    }
    return S;
  },
};
// ===== JALAN COR =====
const tOff = d => {
  const m = Math.max(1, Math.round(+d.tn || 2));
  return Array.from({ length: m }, (_, i) => (i - (m - 1) / 2) * 0.3);
};
R.cor = {
  melintang(cc, d, N, lb) {
    const { n, L, yes } = mk(cc, d, N, lb);
    const Bj = n('Bj'),
      tbl = n('tbl'),
      tur = yes('urg') ? n('tur') : 0,
      bh = n('bh'),
      th = n('th');
    const h = Bj / 2,
      ys = tur,
      ytop = ys + tbl;
    const lur = yes('urg') ? +d.lur || Bj : Bj;
    const S = new Scene(
      cc,
      900,
      540,
      tt('POTONGAN MELINTANG A-A', lb),
      { x0: -h - bh - 1.4, x1: h + bh + 1.6, y0: -0.5, y1: ytop + 0.45 },
      3.2,
    );
    S.rect(-h - bh - 2, -0.3, 2 * (h + bh) + 4, 0.3, { fill: C.tanah, stroke: false });
    S.text(0, -0.17, 'tanah dasar', { color: '#8B6B3D', size: 11 });
    if (yes('urg')) S.rect(-lur / 2, 0, lur, tur, { fill: C.sirtu, hatch: '.', stroke: '#8B8560' });
    S.rect(-h, ys, Bj, tbl, { fill: C.beton, hatch: '/' });
    if (yes('wm')) {
      const yw = ytop - tbl / 3;
      S.line(-h + 0.05, yw, h - 0.05, yw, { color: C.merah, lw: 3 });
      if (yes('dws'))
        for (const x of [-h + 0.3, 0, h - 0.3])
          S.poly(
            [
              [x - 0.05, ys],
              [x + 0.05, ys],
              [x, yw],
            ],
            { fill: C.biru, stroke: C.biru },
          );
      S.text(h - 0.05, yw + 0.04, 'wiremesh (1/3 atas)', { align: 'right', color: C.merah, size: 10, base: 'bottom' });
      if (yes('dws')) S.text(0, ys + 0.035, 'dudukan wiremesh', { color: C.biru, size: 10, base: 'bottom' });
    }
    if (yes('bahu'))
      for (const s of [-1, 1])
        S.poly(
          [
            [s * h, ys],
            [s * (h + bh), ys],
            [s * (h + bh), ys + th - 0.04 * bh],
            [s * h, ys + th],
          ],
          { fill: C.sirtu, hatch: '.', stroke: '#8B8560' },
        );
    S.dimH(-h, h, ytop + 0.1, L('Bj'));
    S.dimV(h + bh + 0.35, ys, ytop, L('tbl'));
    if (yes('urg')) {
      S.dimV(h + bh + 0.35, 0, ys, L('tur'));
      S.dimH(-lur / 2, lur / 2, -0.12, L('lur'));
    }
    if (yes('bahu')) S.dimH(h, h + bh, -0.12, L('bh'));
    return S;
  },
  memanjang(cc, d, N, lb) {
    const { n, L, yes } = mk(cc, d, N, lb);
    const tbl = n('tbl'),
      tur = yes('urg') ? n('tur') : 0,
      jd = n('jdl'),
      ys = tur;
    const Lsh = 3 * jd;
    const S = new Scene(cc, 900, 420, tt('POTONGAN MEMANJANG', lb), { x0: -0.5, x1: Lsh + 1.3, y0: -0.5, y1: ys + tbl + 0.6 }, 3.5);
    S.rect(0, -0.12, Lsh, 0.12, { fill: C.tanah, stroke: false });
    if (yes('urg')) S.rect(0, 0, Lsh, tur, { fill: C.sirtu, hatch: '.', stroke: '#8B8560' });
    for (let i = 0; i < 3; i++) S.rect(i * jd + 0.01, ys, jd - 0.02, tbl, { fill: C.beton, hatch: '/' });
    if (yes('wm')) S.line(0.1, ys + (tbl * 2) / 3, Lsh - 0.1, ys + (tbl * 2) / 3, { color: C.merah, lw: 3 });
    if (yes('dws') && yes('wm'))
      for (let i = 0; i < 3; i++)
        for (const f of [0.15, 0.5, 0.85]) {
          const x = i * jd + f * jd;
          S.poly(
            [
              [x - 0.04, ys],
              [x + 0.04, ys],
              [x, ys + (tbl * 2) / 3],
            ],
            { fill: C.biru, stroke: C.biru },
          );
        }
    if (yes('dow'))
      for (let i = 1; i < 3; i++) {
        const x = i * jd;
        S.line(x - n('dp') / 2, ys + tbl / 2, x + n('dp') / 2, ys + tbl / 2, { color: '#E65100', lw: 4 });
        if (yes('tat'))
          for (const o of tOff(d)) {
            // potongan rangka tatakan (melebar jalan): beugel + 4 besi utama, dowel bertumpu di atasnya
            const sq = Math.min(0.11, tbl * 0.5);
            S.rect(x + o - sq / 2, ys + 0.015, sq, sq, { fill: 'rgba(0,0,0,0)', stroke: '#2E7D32', lw: 1.8 });
            for (const [ax, ay] of [
              [-0.4, 0.2],
              [0.4, 0.2],
              [-0.4, 0.8],
              [0.4, 0.8],
            ])
              S.rect(x + o + ax * sq - 0.006, ys + 0.015 + ay * sq - 0.006, 0.012, 0.012, { fill: '#2E7D32', stroke: false });
          }
      }
    if (yes('dow'))
      S.text(
        jd,
        ys + tbl + 0.1,
        'dowel Ø' +
          d.dd +
          ' mm (' +
          (d.dj === 'Besi ulir' ? 'ulir' : 'polos') +
          ')' +
          (yes('tat') ? ' + tatakan (rangka selebar jalan)' : ''),
        {
          color: '#E65100',
          size: 10,
          base: 'bottom',
        },
      );
    S.dimH(0, jd, ys + tbl + 0.3, lb ? 'Jd' : 'jarak dilatasi ' + fmt(jd) + ' m');
    S.dimV(Lsh + 0.3, ys, ys + tbl, L('tbl'));
    cap(S, Lsh / 2, -0.32, d, lb);
    return S;
  },
  denah(cc, d, N, lb) {
    const { n, L, yes } = mk(cc, d, N, lb);
    const Bj = n('Bj'),
      bh = n('bh'),
      jd = n('jdl'),
      h = Bj / 2,
      Lsh = 3 * jd;
    const S = new Scene(cc, 900, 440, tt('TAMPAK ATAS (DENAH)', lb), { x0: -1.5, x1: Lsh + 1.2, y0: -h - bh - 1.0, y1: h + bh + 0.8 }, 1);
    for (const s of [-1, 1]) if (yes('bahu')) S.rect(0, s > 0 ? h : -h - bh, Lsh, bh, { fill: C.sirtu, hatch: '.', stroke: '#8B8560' });
    for (let i = 0; i < 3; i++) S.rect(i * jd + 0.01, -h, jd - 0.02, Bj, { fill: C.beton });
    if (yes('dow'))
      for (let i = 1; i < 3; i++) {
        const k = Math.max(1, Math.round(n('dn'))); // sama dengan jumlah dowel di Backup Volume
        for (let j = 0; j < k; j++) {
          const y = -h + 0.15 + (j * (Bj - 0.3)) / Math.max(k - 1, 1);
          S.line(i * jd - n('dp') / 2, y, i * jd + n('dp') / 2, y, { color: '#E65100', lw: 3 });
        }
        if (yes('tat'))
          for (const o of tOff(d))
            S.rect(i * jd + o - 0.05, -h + 0.03, 0.1, Bj - 0.06, { fill: 'rgba(0,0,0,0)', stroke: '#2E7D32', lw: 1.8 }); // rangka tatakan selebar jalan
      }
    if (yes('dws') && yes('wm'))
      for (let i = 0; i < 3; i++)
        for (const f of [0.2, 0.5, 0.8])
          for (const g of [-0.3, 0, 0.3]) S.rect(i * jd + f * jd - 0.04, g * Bj - 0.04, 0.08, 0.08, { fill: C.biru, stroke: C.biru });
    S.dimH(0, jd, h + bh + 0.35, lb ? 'Jd' : 'jarak dilatasi ' + fmt(jd) + ' m');
    S.dimV(-0.3, -h, h, L('Bj'), { left: true });
    const ket = [];
    if (yes('dow')) ket.push('oranye = dowel (' + Math.round(n('dn')) + ' per sambungan)');
    if (yes('dow') && yes('tat')) ket.push('hijau = tatakan dowel (rangka selebar jalan, ' + (d.tn || 2) + ' per sambungan)');
    if (yes('dws') && yes('wm')) ket.push('biru = dudukan wiremesh (' + fmt(d.dwn) + ' per segmen)');
    S.text(Lsh / 2, -h - bh - 0.6, ket.join('; '), { size: 10 });
    cap(S, Lsh / 2, -h - bh - 0.9, d, lb);
    return S;
  },
  detail(cc, d) {
    // Detail sambungan melintang (potongan, diperbesar) dan tata letak pembesian (denah, tanpa skala)
    const tb = Math.round((+d.tbl || 0.2) * 100),
      tu = (d.urg === 'Tidak' ? 0 : Math.round((+d.tur || 0.15) * 100)) || 10,
      pd = Math.round((+d.dp || 0.45) * 100),
      dd = d.dd || 19,
      djd = Math.round((+d.djd || 0.3) * 100),
      jd = Math.round((+d.jdl || 4) * 100),
      bj = Math.round((+d.Bj || 3) * 100);
    const OR = '#E65100',
      GR = '#2E7D32';
    const adaU = d.urg !== 'Tidak',
      wm = d.wm !== 'Tidak',
      dws = wm && d.dws !== 'Tidak',
      dow = d.dow !== 'Tidak',
      tat = dow && d.tat !== 'Tidak';
    const Y1 = 160 + bj * 0.3 + 45 + 135;
    const S = new Scene(
      cc,
      1000,
      Math.round(((Y1 + 32) * 1000) / 480),
      'DETAIL SAMBUNGAN DAN PEMBESIAN JALAN COR',
      { x0: -150, x1: 330, y0: -32, y1: Y1 },
      1,
    );
    // ---------- A. POTONGAN SAMBUNGAN (skala gambar k kali) ----------
    const k = 2.2;
    const T = {
      rect: (x, y, w, h, o) => S.rect(x * k, y * k, w * k, h * k, o),
      line: (x1, y1, x2, y2, o) => S.line(x1 * k, y1 * k, x2 * k, y2 * k, o),
      poly: (pts, o) =>
        S.poly(
          pts.map(([x, y]) => [x * k, y * k]),
          o,
        ),
      dimV: (x, y1, y2, t, o) => S.dimV(x * k, y1 * k, y2 * k, t, o),
      dimH: (x1, x2, y, t, o) => S.dimH(x1 * k, x2 * k, y * k, t, o),
    };
    const jx = 0,
      x0 = -52,
      x1 = 52,
      y0 = tu,
      yt = tu + tb;
    S.text(0, 128, 'B. POTONGAN SAMBUNGAN MELINTANG' + (dow ? ' (DOWEL)' : ''), { bold: true, size: 13 });
    T.rect(x0 - 8, -12, x1 - x0 + 16, 12, { fill: C.tanah, stroke: false });
    S.text(0, -6 * k, 'tanah dasar', { size: 10, color: '#8B6B3D' });
    if (adaU) T.rect(x0 - 8, 0, x1 - x0 + 16, tu, { fill: C.sirtu, hatch: '.', stroke: '#8B8560' });
    else T.rect(x0 - 8, 0, x1 - x0 + 16, tu, { fill: C.tanah, stroke: false });
    T.line(x0 - 8, y0, x1 + 8, y0, { color: '#222', lw: 2.5 }); // plastik polythene
    T.rect(x0, y0, jx - 0.5 - x0, tb, { fill: C.beton, hatch: '/' });
    T.rect(jx + 0.5, y0, x1 - jx - 0.5, tb, { fill: C.beton, hatch: '/' });
    T.rect(jx - 0.5, y0, 1, tb, { fill: '#555', stroke: false });
    T.rect(jx - 1.5, yt - tb / 4, 3, tb / 4, { fill: '#111', stroke: false }); // asphalt sealant 1/4 tebal
    const yw = y0 + (tb * 2) / 3;
    if (wm) {
      T.line(x0 + 1, yw, jx - 4, yw, { color: C.merah, lw: 3.5 });
      T.line(jx + 4, yw, x1 - 1, yw, { color: C.merah, lw: 3.5 });
    }
    if (dws)
      for (const x of [x0 + 10, x0 + 34, x1 - 34, x1 - 10])
        T.poly(
          [
            [x - 2, y0],
            [x + 2, y0],
            [x, yw],
          ],
          { fill: C.biru, stroke: C.biru },
        );
    const yd = y0 + tb / 2,
      dw = Math.max(1.6, dd / 10);
    if (dow) {
      T.rect(jx - pd / 2, yd - dw / 2, pd, dw, { fill: OR, stroke: '#7A2F00', lw: 1 });
      T.rect(jx + 1, yd - dw / 2 - 0.5, pd / 2 - 1, dw + 1, { fill: 'rgba(40,40,40,0.35)', stroke: '#222', lw: 1 }); // bungkus plastik
      T.rect(jx - pd / 2 - 0.5, yd - dw / 2 - 1.2, 6, dw + 2.4, { fill: '#fff', stroke: C.biru, lw: 1.5 }); // tutup PVC 1 1/2"
    }
    const th = Math.max(4, Math.min(Math.round((+d.tbp || 0.45) * 25), yd - dw / 2 - y0 - 2.5)),
      ty = y0 + 2,
      tw = th,
      tos = tOff(d).map(o => o * 100);
    if (tat)
      for (const o of tos) {
        T.rect(jx + o - th / 2, ty, th, th, { fill: 'rgba(0,0,0,0)', stroke: GR, lw: 1.8 });
        for (const [ax, ay] of [
          [-0.32, 0.22],
          [0.32, 0.22],
          [-0.32, 0.78],
          [0.32, 0.78],
        ])
          T.rect(jx + o + ax * th - 0.7, ty + ay * th - 0.7, 1.4, 1.4, { fill: GR, stroke: false });
      }
    const m2 = cm => fmt(cm / 100) + ' m';
    T.dimV(x0 - 6, y0, yt, m2(tb));
    if (adaU) T.dimV(x0 - 6, 0, y0, m2(tu));
    if (dow) T.dimH(jx - pd / 2, jx + pd / 2, yt + 6, m2(pd));
    // keterangan: ditumpuk rapi di kanan (urut dari atas), garis penunjuk ke objek
    const kt = (px, py, ly, t, col, left) => {
      const X = px * k,
        Y = py * k,
        lx = left ? x0 * k - 16 * k : x1 * k + 12 * k;
      S.line(X, Y, lx + (left ? 2 : -2), ly, { color: '#555', lw: 1 });
      S.rect(X - 1.5, Y - 1.5, 3, 3, { fill: '#444', stroke: false });
      S.text(lx, ly, t, { align: left ? 'right' : 'left', size: 11, color: col || '#111' });
    };
    const ly0 = (yt + 6) * k + 14 - 0,
      st = 11;
    kt(jx, yt - 1, ly0 + st * 0, 'ASPHALT SEALANT 1/4 tebal (celah 0,006-0,010 m)');
    kt(x1 - 6, yt - 3, ly0 + st * -1 + 0, "BETON f'c " + (d.mutu || 25) + ' MPa');
    if (wm) kt(x1 - 20, yw, ly0 - st * 2, 'WIREMESH ' + d.wt + '-150 (1/3 atas)', C.merah);
    if (dws) kt(x1 - 10, y0 + (yw - y0) / 2, ly0 - st * 3, 'DUDUKAN WIREMESH (kaki ayam)', C.biru);
    if (dow)
      kt(
        jx + pd / 4,
        yd + dw / 2,
        ly0 - st * 4,
        'DOWEL Ø' + dd + ' mm - jarak ' + m2(djd) + ' (' + (d.dj === 'Besi ulir' ? 'ulir' : 'polos') + ')',
        OR,
      );
    if (dow) kt(jx + pd / 2 - 2, yd, ly0 - st * 5, 'DOWEL setengah panjang dibungkus PLASTIK', OR);
    if (dow) kt(jx - pd / 2 + 2, yd, ly0 - st * 6, 'Ujung dowel ditutup PIPA PVC Ø1 1/2" (ruang muai)', C.biru);
    if (tat)
      kt(
        jx + (tos[tos.length - 1] || 0) + tw / 2 - 1,
        ty + 1,
        ly0 - st * 7,
        'TULANGAN MELINTANG ' + (d.tun || 4) + ' Ø' + (d.tdd || 8) + ' + beugel (dudukan dowel)',
        GR,
      );
    kt(x1 - 2, y0, ly0 - st * 8, 'PLASTIK POLYTHENE 125 mikron' + (adaU ? ' (di atas sirtu)' : ''), '#111');
    if (adaU) kt(x1 - 2, tu / 2, ly0 - st * 9, 'SIRTU padat t = ' + m2(tu), '#111');
    // ---------- B. DENAH PEMBESIAN ----------
    const f = 0.3,
      ox = -110,
      oy = 160,
      W = Math.min(2 * jd, 800) * f,
      Hh = bj * f;
    S.text(40, oy + Hh + 22, 'A. DENAH PEMBESIAN (tanpa skala)', { bold: true, size: 13 });
    S.rect(ox, oy, W, Hh, { fill: '#EEEEEE', stroke: '#222', lw: 1.5 });
    const wb = Math.min(Math.round((+d.wb || 2.1) * 100) * f, Hh),
      wl = Math.round((+d.wl || 5.4) * 100) * f;
    const nl = Math.max(1, Math.ceil(bj / ((+d.wb || 2.1) * 100)));
    if (wm)
      for (let g = 0; g < nl; g++) {
        const yy = oy + (nl > 1 ? (g * (Hh - wb)) / (nl - 1) : 0);
        const xe = Math.min(wl, W - 4);
        for (let q = 0; q * 15 * f <= wb; q++)
          S.line(ox + 2, yy + q * 15 * f, ox + 2 + xe, yy + q * 15 * f, { color: 'rgba(229,57,53,0.3)' });
        for (let q = 0; q * 15 * f <= xe; q++)
          S.line(ox + 2 + q * 15 * f, yy, ox + 2 + q * 15 * f, yy + wb, { color: 'rgba(229,57,53,0.3)' });
        S.rect(ox + 2, yy, xe, wb, { fill: 'rgba(0,0,0,0)', stroke: C.merah, lw: 1.5 });
      }
    if (wm && nl > 1)
      S.text(ox + 6, oy + Hh / 2, 'tumpang tindih lembar min. 0,15-0,20 m', { size: 10, color: C.merah, align: 'left', base: 'bottom' });
    const nj = Math.floor((W - 1) / (jd * f));
    for (let j = 1; j <= nj; j++) {
      const xj = ox + j * jd * f;
      S.line(xj, oy, xj, oy + Hh, { color: '#111', lw: 2.5 });
      const nd = dow ? Math.max(1, Math.round(+d.dn || Math.ceil(bj / djd) + 1)) : 0; // sama dengan Backup Volume
      for (let q = 0; q < nd; q++) {
        const yy = oy + (5 + (q * (bj - 10)) / Math.max(nd - 1, 1)) * f;
        S.line(xj - (pd / 2) * f, yy, xj + (pd / 2) * f, yy, { color: OR, lw: 3 });
      }
      if (tat) for (const o of tos) S.rect(xj + o - 3 * f, oy + 3 * f, 6 * f, Hh - 6 * f, { fill: 'rgba(0,0,0,0)', stroke: GR, lw: 1.5 });
    }
    if (dws)
      for (let g = 0; g < 2; g++)
        for (const a of [0.2, 0.5, 0.8])
          for (const b of [0.2, 0.5, 0.8])
            S.rect(ox + (g * jd + a * jd) * f - 1.3, oy + b * Hh - 1.3, 2.6, 2.6, { fill: C.biru, stroke: false });
    S.dimH(ox, ox + jd * f, oy - 6, 'jarak dilatasi ' + m2(jd));
    S.dimV(ox - 6, oy, oy + Hh, m2(bj), { left: true });
    const lx = ox + W + 8;
    if (dow) {
      S.line(lx, oy + Hh - 8, lx + 12, oy + Hh - 8, { color: OR, lw: 3 });
      S.text(lx + 15, oy + Hh - 8, 'dowel Ø' + dd + ' mm tiap ' + m2(djd), { align: 'left', size: 10.5 });
    }
    if (tat) {
      S.rect(lx, oy + Hh - 22, 12, 6, { fill: 'rgba(0,0,0,0)', stroke: GR, lw: 1.5 });
      S.text(lx + 15, oy + Hh - 19, 'tatakan dowel (' + (d.tn || 2) + ' rangka melebar jalan per sambungan)', {
        align: 'left',
        size: 10.5,
      });
    }
    if (dws) {
      S.rect(lx + 4, oy + Hh - 35, 4, 4, { fill: C.biru, stroke: false });
      S.text(lx + 15, oy + Hh - 33, 'dudukan wiremesh (' + fmt(d.dwn || 9) + ' per segmen)', { align: 'left', size: 10.5 });
    }
    if (wm) {
      S.rect(lx, oy + Hh - 50, 12, 8, { fill: 'rgba(0,0,0,0)', stroke: C.merah, lw: 1.5 });
      S.text(lx + 15, oy + Hh - 46, 'lembar wiremesh ' + d.wt + '-150', { align: 'left', size: 10.5 });
    }
    // ---------- C. TATAKAN DOWEL (rangka melebar jalan, seperti sloof) ----------
    const cy = oy + Hh + 50,
      fc = 0.5,
      cw = Math.min(bj, 360) * fc,
      cx = -135,
      sq = Math.round((+d.tbp || 0.45) * 25), // sisi beugel (cm)
      bd = Math.max(1.2, (+d.tdd || 8) / 4);
    if (tat) {
      S.text(cx + 100, cy + 38, 'C. TATAKAN DOWEL (melebar jalan)', { bold: true, size: 12 });
      S.rect(cx, cy, cw, sq * fc, { fill: 'rgba(0,0,0,0)', stroke: '#aaa', lw: 0.5 });
      for (const yy of [cy, cy + sq * fc]) S.line(cx, yy, cx + cw, yy, { color: GR, lw: 2.2 });
      const nb = Math.floor(cw / fc / Math.max(+d.tbj * 100 || 30, 5));
      for (let q = 0; q <= nb; q++)
        S.line(cx + q * (+d.tbj * 100 || 30) * fc, cy, cx + q * (+d.tbj * 100 || 30) * fc, cy + sq * fc, { color: GR, lw: 1.2 });
      for (let q = 0; q * djd + 5 < cw / fc; q++) {
        const px = cx + (5 + q * djd) * fc;
        S.rect(px - 1.2, cy + sq * fc + 0.5, 2.4, 2.4, { fill: OR, stroke: false });
      }
      S.dimH(cx, cx + (+d.tbj * 100 || 30) * fc, cy - 15, 'beugel Ø' + (d.tdd || 8) + ' mm - jarak ' + m2(+d.tbj * 100 || 30), {
        rata: 'left',
      });
      S.text(cx + cw + 5, cy + (sq * fc) / 2, (d.tun || 4) + ' Ø' + (d.tdd || 8) + ' mm besi utama', {
        align: 'left',
        size: 10,
        color: GR,
      });
      S.text(cx + cw + 5, cy + sq * fc + 3, 'titik oranye = dowel', { align: 'left', size: 10, color: OR });
      // potongan rangka
      const qx = cx + cw + 60,
        qk = 3;
      S.rect(qx, cy - 2, sq * qk * 0.5, sq * qk * 0.5, { fill: 'rgba(0,0,0,0)', stroke: GR, lw: 1.8 });
      for (const [ax, ay] of [
        [0.12, 0.12],
        [0.88, 0.12],
        [0.12, 0.88],
        [0.88, 0.88],
      ])
        S.rect(qx + ax * sq * qk * 0.5 - bd / 2, cy - 2 + ay * sq * qk * 0.5 - bd / 2, bd, bd, { fill: GR, stroke: false });
      S.rect(qx + sq * qk * 0.25 - 1.5, cy - 2 + sq * qk * 0.5 + 1, 3, 3, { fill: OR, stroke: false });
      S.text(qx + sq * qk * 0.25, cy - 7, 'potongan rangka ' + m2(sq) + ' x ' + m2(sq), { size: 10 });
    }
    // ---------- D. TATAKAN WIREMESH (kaki ayam) ----------
    const dy0 = cy + 60,
      dx = 20,
      kh = 7,
      ks = 2.2; // tinggi kaki ayam 7 cm
    if (dws) {
      S.text(
        dx + 60,
        dy0 + kh * ks + 24,
        'D. TATAKAN WIREMESH (kaki ayam Ø' + (d.dwd || 8) + ' mm, panjang ' + fmt(d.dwl || 0.35) + ' m)',
        { bold: true, size: 12 },
      );
      S.line(dx - 25, dy0 - 1, dx + 125, dy0 - 1, { color: '#222', lw: 2 });
      const tl = 12,
        lg = ((+d.dwl || 0.35) * 100 - tl) / 2,
        lgx = Math.sqrt(Math.max(lg * lg - kh * kh, 1));
      const cxm = dx + 50;
      const bar = (x1, y1, x2, y2) => S.line(x1, y1, x2, y2, { color: C.biru, lw: 3 });
      bar(cxm - (tl / 2) * ks, dy0 + kh * ks, cxm + (tl / 2) * ks, dy0 + kh * ks);
      bar(cxm - (tl / 2) * ks, dy0 + kh * ks, cxm - (tl / 2 + lgx) * ks, dy0);
      bar(cxm + (tl / 2) * ks, dy0 + kh * ks, cxm + (tl / 2 + lgx) * ks, dy0);
      S.line(cxm - 55, dy0 + kh * ks + 1.6, cxm + 55, dy0 + kh * ks + 1.6, { color: C.merah, lw: 3 });
      S.text(cxm + 58, dy0 + kh * ks + 1.6, 'wiremesh ' + d.wt + '-150 diikat kawat', { align: 'left', size: 10, color: C.merah });
      S.text(cxm + 58, dy0 + (kh * ks) / 2, 'tinggi dudukan ' + m2(kh), { align: 'left', size: 10, color: C.biru });
      S.text(cxm + 58, dy0 - 5, 'di atas plastik polythene, ' + (d.dwn || 9) + ' buah per segmen', { align: 'left', size: 10 });
    }
    return S;
  },
};
// ===== TPT =====
R.tpt = {
  melintang(cc, d, N, lb) {
    const { n, L, yes } = mk(cc, d, N, lb);
    const td = n('td'),
      tp = n('tp'),
      bda = n('bda'),
      bdb = n('bdb'),
      pa = n('pa'),
      pb = n('pb'),
      gal = n('gal'),
      lur = n('lur');
    const h1 = td + tp,
      tur = +d.tur || h1;
    const S = new Scene(
      cc,
      900,
      620,
      tt('POTONGAN MELINTANG A-A', lb) + ' - sisi miring di depan',
      { x0: -pb - 1.0, x1: lur + 2.2, y0: d.bt === 'Berpondasi' ? -0.85 : -0.5, y1: Math.max(h1, tur) + 0.6 },
      1,
    );
    S.rect(-pb - 1.0, -0.3, pb + lur + 3.2, 0.3 + gal, { fill: C.tanah, stroke: false });
    S.line(-pb - 1.0, gal, -0.05, gal, { color: '#8B6B3D', dash: [5, 4] });
    S.text(-pb - 0.95, gal + 0.12, 'muka tanah depan', { align: 'left', size: 10, color: '#8B6B3D' });
    if (yes('urg'))
      S.poly(
        [
          [0, 0],
          [0, tur],
          [lur, tur],
        ],
        { fill: C.sirtu, hatch: '.', stroke: '#8B8560' },
      );
    const bp = d.bt === 'Berpondasi',
      tk = n('tk'),
      hl = Math.max(pb - tk - bdb, 0); // tumit belakang
    const sx = bp ? hl : 0; // sisi belakang dinding (x) pada gambar
    if (bp) {
      S.rect(-(pb - hl), 0, pb, tp, { fill: C.pond, hatch: 'o' });
      S.poly(
        [
          [-bdb, tp],
          [0, tp],
          [0, h1],
          [-bda, h1],
        ],
        { fill: C.batu, hatch: 'o' },
      );
    } else {
      S.poly(
        [
          [-pb, 0],
          [0, 0],
          [0, tp],
          [-pa, tp],
        ],
        { fill: C.pond, hatch: 'o' },
      );
      S.poly(
        [
          [-bdb, tp],
          [0, tp],
          [0, h1],
          [-bda, h1],
        ],
        { fill: C.batu, hatch: 'o' },
      );
    }
    if (bp) {
      S.dimH(0, hl, -0.14 - 0.3, 'tumit ' + fmt(hl) + ' m');
      S.dimH(-(tk + bdb), -bdb, -0.14 - 0.3, L('tk'));
    }
    if (yes('pls')) {
      const tl = n('tl');
      S.line(-bda, h1, 0, h1, { color: C.merah, lw: 3 });
      S.line(-bda, h1 - tl, -bda, h1, { color: C.merah, lw: 3 });
      S.line(0, h1 - tl, 0, h1, { color: C.merah, lw: 3 });
    }
    if (yes('pvc')) {
      const yp = tp + td / 2,
        xf = -(bdb - ((bdb - bda) * (yp - tp)) / td) - 0.1, // muka depan dinding di tinggi pipa
        xb = 0.15,
        dy = 0.1 * (xb - xf); // miring 1:10, lebih rendah di sisi depan agar air tanah keluar
      S.pipa(xb, yp + dy / 2, xf, yp - dy / 2, 0.0508);
      S.text(-bdb - 0.1, yp, 'pipa PVC 2" miring ke depan (1:10)', { align: 'right', size: 10, color: C.biru });
    }
    S.dimH(-bda, 0, h1 + 0.12, L('bda'));
    S.dimH(bp ? -(pb - hl) : -pb, bp ? hl : 0, -0.14, L('pb'));
    if (bdb > bda + 0.01) S.dimH(-bdb, 0, tp + 0.14, L('bdb'));
    S.dimV(lur + 0.3, tp, h1, L('td'));
    S.dimV(lur + 0.3, 0, tp, L('tp'));
    S.dimV(lur + 0.8, 0, gal, L('gal'));
    if (yes('urg')) {
      S.dimH(0, lur, tur + 0.12, L('lur'));
      S.dimV(lur + 1.3, 0, tur, L('tur'));
      S.text(lur * 0.35, tur * 0.2, 'urugan belakang\n(segitiga siku terbalik)', { size: 10, color: '#555' });
    }
    return S;
  },
  memanjang(cc, d, N, lb) {
    const { n, L, yes } = mk(cc, d, N, lb);
    const td = n('td'),
      tp = n('tp'),
      jp = n('jp'),
      gal = n('gal');
    const Lsh = 6 * jp,
      h1 = td + tp;
    const S = new Scene(cc, 900, 440, tt('POTONGAN MEMANJANG / TAMPAK DEPAN', lb), { x0: -0.6, x1: Lsh + 1.6, y0: -0.6, y1: h1 + 0.6 }, 1);
    S.rect(0, 0, Lsh, tp, { fill: C.pond, hatch: 'o' });
    S.rect(0, tp, Lsh, td, { fill: C.batu, hatch: 'o' });
    S.line(-0.4, gal, Lsh + 0.4, gal, { color: '#8B6B3D', dash: [5, 4] });
    if (yes('pvc'))
      for (let i = 0; i <= 6; i++) S.rect(i * jp - 0.05, tp + td / 2 - 0.05, 0.1, 0.1, { fill: '#fff', stroke: C.biru, lw: 2 });
    if (yes('pvc')) S.dimH(0, jp, tp + td / 2 + 0.25, L('jp'));
    S.dimV(Lsh + 0.2, tp, h1, L('td'));
    S.dimV(Lsh + 0.2, 0, tp, L('tp'));
    cap(S, Lsh / 2, -0.3, d, lb);
    return S;
  },
  denah(cc, d, N, lb) {
    const { n, L, yes } = mk(cc, d, N, lb);
    const bda = n('bda'),
      bdb = n('bdb'),
      pb = n('pb'),
      lur = n('lur'),
      jp = n('jp');
    const Lsh = 6 * jp;
    const S = new Scene(cc, 900, 400, tt('TAMPAK ATAS (DENAH)', lb), { x0: -0.8, x1: Lsh + 1, y0: -pb - 1.1, y1: lur + 0.6 }, 1);
    if (yes('urg')) S.rect(0, 0, Lsh, lur, { fill: C.sirtu, hatch: '.', stroke: '#8B8560' });
    const tumit = d.bt === 'Berpondasi' ? Math.max(pb - n('tk') - bdb, 0) : 0; // tumit pondasi berada di belakang dinding
    S.rect(0, tumit - pb, Lsh, pb, { fill: 'rgba(0,0,0,0)', stroke: '#8B6B3D', dash: [6, 4] });
    S.rect(0, -bda, Lsh, bda, { fill: C.batu, hatch: 'o' });
    if (yes('pls')) S.line(0, -bda, Lsh, -bda, { color: C.merah, lw: 3 });
    if (yes('pvc')) for (let i = 0; i <= 6; i++) S.rect(i * jp - 0.04, -bda / 2 - 0.04, 0.08, 0.08, { fill: '#fff', stroke: C.biru });
    if (yes('pvc')) S.dimH(0, jp, -pb - 0.3, L('jp'));
    S.text(Lsh / 2, lur + 0.2, 'tanah / urugan (belakang); garis putus = pondasi', { size: 10, color: '#555' });
    cap(S, Lsh / 2, -pb - 0.75, d, lb);
    return S;
  },
  detail(cc) {
    const S = new Scene(cc, 900, 560, 'DETAIL PIPA DRAIN TPT DAN FILTER BELAKANG', { x0: -0.8, x1: 2.0, y0: -0.2, y1: 2.4 }, 1);
    S.poly(
      [
        [0, 0],
        [1.2, 0],
        [1.2, 2.0],
        [0.5, 2.0],
      ],
      { fill: C.batu, hatch: 'o' },
    );
    S.rect(1.2, 0, 0.5, 2.0, { fill: '#E0E0E0', hatch: '.' });
    S.rect(1.2, 0, 0.04, 2.0, { fill: C.hijau, stroke: false });
    S.rect(0.28, 0.95, 0.95, 0.12, { fill: '#fff', stroke: C.biru, lw: 2 });
    S.text(1.45, 1.05, 'filter\nijuk + kerikil\n+ geotekstil', { size: 10 });
    S.text(0.25, 1.2, 'pipa PVC Ø2"\ndi tengah tinggi', { align: 'right', color: C.biru, size: 11 });
    S.text(0.6, 2.15, 'pasangan batu 1:5', { size: 11 });
    return S;
  },
};
module.exports = R;
