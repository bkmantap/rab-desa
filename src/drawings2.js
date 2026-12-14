'use strict';
const { R, mk, tt, C, Scene, fmt } = require('./drawings.js');
const cap = (S, x, y, d, lb) =>
  S.text(x, y, lb ? 'Panjang total L' : 'Panjang total L = ' + fmt(d.L) + ' m (digambar sebagian)', { size: 11 });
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
      tpr = 0.096,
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
      S.rect(s > 0 ? h - topi : -h, yp, topi, tp, { fill: '#A86A4B', hatch: 'x' });
      if (ku) S.rect(s > 0 ? h : -h - k.b, ytop - k.h, k.b, k.h, { fill: C.lk, hatch: '/' });
      if (yes('bahu')) {
        const x0 = s * (h + (ku ? k.b : 0)),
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
    S.text(0, ytop + 0.27, 'paving block (pasir perata & topi uskup dalam AHSP); kanstin sejajar permukaan; strip gelap = topi uskup', {
      size: 10,
      color: '#5A3A2A',
    });
    return S;
  },
  memanjang(cc, d, N, lb) {
    const { n, L, yes } = mk(cc, d, N, lb);
    const tp = parseInt(d.tebal) / 100,
      tpr = 0.096,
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
      if (ku) S.rect(0, s > 0 ? h : -h - k.b, Lsh, k.b, { fill: C.lk, hatch: '/' });
      if (yes('bahu'))
        S.rect(0, s > 0 ? h + (ku ? k.b : 0) : -h - (ku ? k.b : 0) - bh, Lsh, bh, { fill: C.sirtu, hatch: '.', stroke: '#8B8560' });
    }
    S.dimV(-0.3, -h, h, L('Bj'), { left: true });
    S.text(Lsh / 2, h + k.b + bh + 0.3, 'blok cokelat tua di tepi = pengunci topi uskup (saling mengunci); abu-abu = kanstin', {
      size: 10,
    });
    cap(S, Lsh / 2, -h - k.b - bh - 0.5, d, lb);
    return S;
  },
  detail(cc, d) {
    const k = kdim(d);
    const S = new Scene(cc, 900, 520, 'DETAIL KANSTIN DAN TOPI USKUP', { x0: -1.4, x1: 1.4, y0: -0.1, y1: 1.35 }, 1);
    S.rect(-1.2, 0, 1.2, 0.35, { fill: C.sirtu, hatch: '.', stroke: '#8B8560' });
    S.text(-0.6, 0.17, 'urugan sirtu', { size: 11 });
    S.rect(-1.2, 0.35, 1.2, 0.25, { fill: C.pasir });
    S.text(-0.6, 0.47, 'pasir perata', { size: 11 });
    S.rect(-1.2, 0.6, 1.2, 0.3, { fill: C.paving, hatch: '+' });
    S.text(-0.6, 0.75, 'paving block', { size: 11 });
    S.rect(-0.45, 0.6, 0.2, 0.3, { fill: '#A86A4B', hatch: 'x' });
    S.text(-0.35, 1.0, 'pengunci topi uskup', { size: 10, color: '#5A3A2A' });
    S.rect(0.05, 0.3, 0.6, 0.6, { fill: C.lk, hatch: '/' });
    S.text(0.35, 0.62, 'kanstin\n' + (d.kst === 'Cor setempat' ? 'cor setempat' : d.kst), { size: 11 });
    S.rect(0, 0.26, 0.7, 0.05, { fill: '#8D6E63', stroke: '#5D4037' });
    S.text(0.35, 0.12, 'spesi pasang\n(semen + pasir)', { size: 10, color: '#5D4037' });
    S.rect(0.65, 0.35, 0.35, 0.3, { fill: C.sirtu, hatch: '.', stroke: '#8B8560' });
    S.text(0.83, 0.5, 'bahu', { size: 10 });
    S.line(-1.2, 0.9, 1.0, 0.9, { color: '#8B6B3D', dash: [3, 3] });
    S.text(0.0, 1.15, 'puncak kanstin sejajar permukaan paving', { size: 11, color: '#555' });
    S.dimH(0.05, 0.65, 1.02, fmt(k.b * 100) + ' cm');
    S.dimV(0.8, 0.3, 0.9, fmt(k.h * 100) + ' cm');
    return S;
  },
};
// ===== JALAN COR =====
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
      S.text(0, ys + 0.035, 'dudukan wiremesh', { color: C.biru, size: 10, base: 'bottom' });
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
        if (yes('tat')) {
          S.rect(x - 0.1, ys + 0.02, 0.2, tbl * 0.2, { fill: 'rgba(0,0,0,0)', stroke: '#E65100', lw: 1.5 });
        }
      }
    S.text(jd, ys + tbl + 0.1, 'dowel Ø' + d.dd + ' mm (' + (d.dj === 'Besi ulir' ? 'ulir' : 'polos') + ') + tatakan', {
      color: '#E65100',
      size: 10,
      base: 'bottom',
    });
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
        const k = Math.floor(Bj / n('djd')) + 1;
        for (let j = 0; j < k; j++) {
          const y = -h + 0.15 + (j * (Bj - 0.3)) / Math.max(k - 1, 1);
          S.line(i * jd - n('dp') / 2, y, i * jd + n('dp') / 2, y, { color: '#E65100', lw: 3 });
        }
        if (yes('tat'))
          for (const y of [-h + 0.25, h - 0.25])
            S.rect(i * jd - 0.12, y - 0.05, 0.24, 0.1, { fill: 'rgba(0,0,0,0)', stroke: '#E65100', lw: 1.3 });
      }
    if (yes('dws') && yes('wm'))
      for (let i = 0; i < 3; i++)
        for (const f of [0.2, 0.5, 0.8])
          for (const g of [-0.3, 0, 0.3]) S.rect(i * jd + f * jd - 0.04, g * Bj - 0.04, 0.08, 0.08, { fill: C.biru, stroke: C.biru });
    S.line(0.2, 0, Lsh, 0, { color: C.hijau, lw: 2 });
    S.dimH(0, jd, h + bh + 0.35, lb ? 'Jd' : 'jarak dilatasi ' + fmt(jd) + ' m');
    S.dimV(-0.3, -h, h, L('Bj'), { left: true });
    S.text(Lsh / 2, -h - bh - 0.6, 'oranye = dowel dan tatakan; biru = dudukan wiremesh (9 per segmen)', { size: 10 });
    cap(S, Lsh / 2, -h - bh - 0.9, d, lb);
    return S;
  },
  detail(cc, d) {
    const S = new Scene(cc, 900, 600, 'DETAIL PEMBESIAN JALAN COR', { x0: -0.2, x1: 7.0, y0: -0.3, y1: 3.6 }, 1);
    S.text(1.5, 3.4, '1. WIREMESH ' + d.wt + '-150 (lembar 2,1 x 5,4 m)', { bold: true, size: 11 });
    for (let i = 0; i <= 7; i++) {
      S.line(i * 0.3, 2.2, i * 0.3, 3.2, { color: C.merah });
    }
    for (let j = 0; j <= 3; j++) S.line(0, 2.2 + j * 0.333, 2.1, 2.2 + j * 0.333, { color: C.merah });
    S.text(1.05, 2.05, 'jarak kawat 150 mm dua arah', { size: 10 });
    S.text(5.2, 3.4, '2. DUDUKAN WIREMESH (9 per segmen)', { bold: true, size: 11 });
    S.rect(3.9, 2.2, 2.6, 0.9, { fill: C.beton, hatch: '/' });
    S.line(4.0, 2.8, 6.4, 2.8, { color: C.merah, lw: 3 });
    for (const x of [4.3, 5.2, 6.1])
      S.poly(
        [
          [x - 0.1, 2.2],
          [x + 0.1, 2.2],
          [x, 2.8],
        ],
        { fill: C.biru, stroke: C.biru },
      );
    S.text(5.2, 2.05, 'tinggi 6-7 cm, wiremesh di 1/3 atas', { size: 10 });
    S.text(1.5, 1.7, '3. DOWEL Ø' + d.dd + ' x ' + fmt(d.dp * 100) + ' cm (' + (d.dj === 'Besi ulir' ? 'ulir' : 'polos') + ')', {
      bold: true,
      size: 11,
    });
    S.rect(0, 0.6, 1.4, 0.9, { fill: C.beton, hatch: '/' });
    S.rect(1.4, 0.6, 0.06, 0.9, { fill: C.hijau, stroke: false });
    S.rect(1.46, 0.6, 1.4, 0.9, { fill: C.beton, hatch: '/' });
    S.line(0.7, 1.05, 2.2, 1.05, { color: '#E65100', lw: 5 });
    S.text(1.43, 0.45, 'sealant pada sambungan', { size: 10, color: C.hijau });
    S.text(5.2, 1.7, '4. DUDUKAN DOWEL (TATAKAN)', { bold: true, size: 11 });
    S.rect(3.9, 0.7, 2.6, 0.7, { fill: 'rgba(0,0,0,0)', stroke: '#E65100', lw: 2 });
    for (let i = 0; i <= 8; i++) S.line(3.9 + i * 0.325, 0.7, 3.9 + i * 0.325, 1.4, { color: '#E65100' });
    S.line(4.0, 1.05, 6.4, 1.05, { color: '#E65100', lw: 3 });
    S.text(5.2, 0.45, '4 besi utama Ø8 + beugel Ø8-300', { size: 10 });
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
      { x0: -pb - 1.0, x1: lur + 2.2, y0: -0.5, y1: Math.max(h1, tur) + 0.6 },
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
    S.dimH(-pb, 0, -0.14, L('pb'));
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
    S.dimH(0, jp, tp + td / 2 + 0.25, L('jp'));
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
    S.rect(0, -pb, Lsh, pb, { fill: 'rgba(0,0,0,0)', stroke: '#8B6B3D' });
    S.rect(0, -bda, Lsh, bda, { fill: C.batu, hatch: 'o' });
    if (yes('pls')) S.line(0, -bda, Lsh, -bda, { color: C.merah, lw: 3 });
    if (yes('pvc')) for (let i = 0; i <= 6; i++) S.rect(i * jp - 0.04, -bda / 2 - 0.04, 0.08, 0.08, { fill: '#fff', stroke: C.biru });
    S.dimH(0, jp, -pb - 0.3, L('jp'));
    S.text(Lsh / 2, lur + 0.2, 'tanah / urugan (belakang)', { size: 10, color: '#555' });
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
