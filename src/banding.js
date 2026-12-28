'use strict';
// GAMBAR PERUBAHAN CCO: gambar kerja semula dan menjadi, dengan ukuran yang berubah ditandai warna,
// ditambah gambar tumpang (garis semula di atas bentuk baru) dan diagram batang perbandingan ukuran.
const { KERJA, LEBAR, Lembar } = require('./kerja.js');
const { lengkapi } = require('./turunan.js');

const MERAH = '#C00000', // semula / berkurang
  HIJAU = '#1E7B34'; // menjadi / bertambah
const HURUF = 'Arial, Helvetica, sans-serif';
const RES = 2;
const PANDANG = [
  ['melintang', 'POTONGAN MELINTANG'],
  ['memanjang', 'POTONGAN MEMANJANG'],
  ['denah', 'DENAH (TAMPAK ATAS)'],
  ['detail', 'GAMBAR DETAIL'],
];
const ANGKA = /^[\d.,\s]+$/;
const angka = v => (+v).toLocaleString('id-ID', { maximumFractionDigits: 4 });

// kanvas kerja langsung dikosongkan setelah dipakai: memori kanvas di HP terbatas
const lepas = (...L) => L.forEach(c => c && (c.width = c.height = 1));

// nilai lengkap satu bagian (isian otomatis yang kosong ikut dihitung)
function nilai(b) {
  const d = {};
  b.spec.inputs.forEach(i => (d[i.k] = b.vals && b.vals[i.k] !== undefined && b.vals[i.k] !== '' ? b.vals[i.k] : i.v));
  return lengkapi(b.spec, d);
}

// Nomor tulisan yang berbeda di antara dua daftar catatan.
// Angka ukuran dicocokkan menurut urutannya (nilai yang sama bisa muncul di tempat lain); tulisan lain menurut isinya.
function bedaTulisan(a, b) {
  const pisah = L => {
    const ang = [],
      kata = [];
    L.forEach((t, i) => (ANGKA.test(t) ? ang : kata).push(i));
    return { ang, kata };
  };
  const A = pisah(a),
    B = pisah(b),
    na = new Set(),
    nb = new Set();
  const isi = (L, x, y, M, hasil) => {
    const sisa = new Map();
    y.forEach(i => sisa.set(M[i], (sisa.get(M[i]) || 0) + 1));
    x.forEach(i => {
      const n = sisa.get(L[i]) || 0;
      n ? sisa.set(L[i], n - 1) : hasil.add(i);
    });
  };
  if (A.ang.length === B.ang.length)
    A.ang.forEach((i, k) => {
      if (a[i] !== b[B.ang[k]]) {
        na.add(i);
        nb.add(B.ang[k]);
      }
    });
  else {
    isi(a, A.ang, B.ang, b, na);
    isi(b, B.ang, A.ang, a, nb);
  }
  isi(a, A.kata, B.kata, b, na);
  isi(b, B.kata, A.kata, a, nb);
  return [na, nb];
}

function gambarBertanda(fn, cc, d, warna, nomor) {
  Lembar.tanda = nomor ? { warna, nomor } : null;
  try {
    return fn(cc, d);
  } finally {
    Lembar.tanda = null;
  }
}

// ---------- kanvas kecil untuk gambar tumpang dan diagram ----------
function kanvas(cc, w, h) {
  const c = cc(w * RES, h * RES),
    g = c.getContext('2d');
  g.scale(RES, RES);
  g.fillStyle = '#fff';
  g.fillRect(0, 0, w, h);
  g.lineJoin = 'round';
  const teks = (x, y, t, o = {}) => {
    g.font = (o.bold ? 'bold ' : '') + (o.size || 12) + 'px ' + HURUF;
    g.textAlign = o.align || 'left';
    g.textBaseline = 'middle';
    g.fillStyle = o.warna || '#222';
    g.fillText(t, x, y);
  };
  return { c, g, teks };
}

// Tumpang potongan melintang: abu-abu = tetap, hijau = bertambah, merah = berkurang, garis merah putus-putus = semula.
function tumpang(cc, Sa, Sb) {
  const semua = [...Sa.bentuk, ...Sb.bentuk].flatMap(k => k.p);
  if (!semua.length) return null;
  const kunci = S => JSON.stringify(S.bentuk.map(k => k.p.map(t => t.map(v => Math.round(v * 1e4)))));
  if (kunci(Sa) === kunci(Sb)) return null;
  const tetap = new Set(Sb.bentuk.map(b => JSON.stringify(b.p)));
  const xs = semua.map(p => p[0]),
    ys = semua.map(p => p[1]),
    x0 = Math.min(...xs),
    x1 = Math.max(...xs),
    y0 = Math.min(...ys),
    y1 = Math.max(...ys);
  // arah tegak diperbesar sama seperti pada gambar kerja (lapisan jalan tipis)
  const rasio = Math.max(1, Math.min(Sa.sy / Sa.s, Sb.sy / Sb.s));
  const s = Math.min((LEBAR - 80) / (x1 - x0), 300 / ((y1 - y0) * rasio)),
    sy = s * rasio,
    tg = (y1 - y0) * sy,
    T = Math.ceil(tg + 92);
  const { c, g, teks } = kanvas(cc, LEBAR, T);
  const X = v => LEBAR / 2 + (v - (x0 + x1) / 2) * s,
    Y = v => 30 + tg - (v - y0) * sy;
  const jalur = (h, p) => {
    h.beginPath();
    p.forEach(([x, y], i) => (i ? h.lineTo(X(x), Y(y)) : h.moveTo(X(x), Y(y))));
    h.closePath();
  };
  // topeng bentuk: seluruh bidang digabung menjadi satu warna pada kanvas terpisah
  const topeng = (S, warna, kurangi) => {
    const k = cc(LEBAR * RES, T * RES),
      h = k.getContext('2d');
    h.scale(RES, RES);
    h.fillStyle = warna;
    S.bentuk.forEach(b => {
      h.globalCompositeOperation = b.lubang ? 'destination-out' : 'source-over';
      jalur(h, b.p);
      h.fill();
    });
    if (kurangi) {
      h.globalCompositeOperation = 'destination-out';
      h.drawImage(kurangi, 0, 0, LEBAR, T);
    }
    return k;
  };
  const ta = topeng(Sa, '#000'),
    tb = topeng(Sb, '#000');
  for (const k of [topeng(Sb, '#E3E3E3'), topeng(Sb, '#8FD19E', ta), topeng(Sa, '#F2A3A3', tb)]) {
    g.drawImage(k, 0, 0, LEBAR, T);
    lepas(k);
  }
  lepas(ta, tb);
  g.strokeStyle = '#222';
  g.lineWidth = 1.3;
  Sb.bentuk.forEach(b => (jalur(g, b.p), g.stroke()));
  g.strokeStyle = MERAH;
  g.lineWidth = 1.4;
  g.setLineDash([6, 4]);
  Sa.bentuk.forEach(b => tetap.has(JSON.stringify(b.p)) || (jalur(g, b.p), g.stroke()));
  g.setLineDash([]);
  const yk = T - 34;
  let x = 60;
  for (const [t, isi, garis, putus] of [
    ['tetap', '#E3E3E3', '#222'],
    ['bertambah', '#8FD19E', '#222'],
    ['berkurang', '#F2A3A3', '#222'],
    ['garis semula', '#fff', MERAH, 1],
  ]) {
    g.fillStyle = isi;
    g.strokeStyle = garis;
    g.lineWidth = 1.2;
    g.setLineDash(putus ? [6, 4] : []);
    g.fillRect(x, yk - 8, 30, 16);
    g.strokeRect(x, yk - 8, 30, 16);
    g.setLineDash([]);
    teks(x + 38, yk, t);
    x += 165;
  }
  teks(
    LEBAR / 2,
    T - 10,
    'Tidak berskala (NTS)' + (rasio > 1.05 ? ', arah tegak diperbesar' : '') + '. Garis dasar kedua gambar disamakan.',
    {
      size: 11,
      align: 'center',
      warna: '#555',
    },
  );
  return c;
}

// Diagram batang tiap ukuran yang berubah. daftar: [{label, awal, cco}] dari bandingUkuran.
function diagram(cc, daftar) {
  const TB = 58,
    T = daftar.length * TB + 14,
    xb = 300,
    lb = LEBAR - xb - 150;
  const { c, g, teks } = kanvas(cc, LEBAR, T);
  daftar.forEach((u, i) => {
    const y = 10 + i * TB,
      num = typeof u.awal === 'number' && typeof u.cco === 'number';
    // judul dibagi dua baris bila panjang
    g.font = 'bold 12px ' + HURUF;
    const baris = [''];
    for (const k of u.label.split(' ')) {
      const t = (baris[baris.length - 1] + ' ' + k).trim();
      if (g.measureText(t).width > xb - 24 && baris[baris.length - 1]) baris.push(k);
      else baris[baris.length - 1] = t;
    }
    baris.slice(0, 3).forEach((t, k, L) => teks(10, y + 20 + (k - (L.length - 1) / 2) * 14, t, { bold: true }));
    if (!num) {
      teks(xb, y + 11, 'Semula: ' + String(u.awal), { warna: MERAH });
      teks(xb, y + 30, 'Menjadi: ' + String(u.cco), { warna: HIJAU, bold: true });
    } else {
      const mx = Math.max(Math.abs(u.awal), Math.abs(u.cco)) || 1,
        wa = (Math.abs(u.awal) / mx) * lb,
        wb = (Math.abs(u.cco) / mx) * lb,
        naik = u.cco > u.awal;
      g.fillStyle = '#C9C9C9';
      g.fillRect(xb, y + 3, wa, 15);
      g.fillRect(xb, y + 22, Math.min(wa, wb), 15);
      if (naik) {
        g.fillStyle = '#5DB075';
        g.fillRect(xb + wa, y + 22, wb - wa, 15);
      } else {
        g.fillStyle = '#F7CFCF';
        g.fillRect(xb + wb, y + 22, wa - wb, 15);
        g.strokeStyle = MERAH;
        g.lineWidth = 1;
        g.setLineDash([4, 3]);
        g.strokeRect(xb + wb, y + 22.5, wa - wb, 14);
        g.setLineDash([]);
      }
      const sel = u.cco - u.awal;
      teks(xb + lb + 8, y + 11, 'semula ' + angka(u.awal));
      teks(xb + lb + 8, y + 30, angka(u.cco) + ' (' + (sel > 0 ? '+' : '-') + angka(Math.abs(sel)) + ')', {
        bold: true,
        warna: naik ? HIJAU : MERAH,
      });
    }
    if (i < daftar.length - 1) {
      g.fillStyle = '#ddd';
      g.fillRect(10, y + TB - 9, LEBAR - 20, 1);
    }
  });
  return c;
}

// Merapatkan ruang kosong mendatar (atas, bawah, dan di antara gambar dan judul) supaya muat dua gambar dalam satu halaman tegak.
function pangkas(c, cc) {
  const g = c.getContext('2d'),
    W = c.width,
    H = c.height,
    d = g.getImageData(0, 0, W, H).data;
  const ada = y => {
    for (let x = 0; x < W; x += 2) if (d[(y * W + x) * 4] < 200) return true;
    return false;
  };
  const pot = [], // potongan [y awal, y akhir] yang dipertahankan
    JEDA = 15;
  for (let y = 0; y < H; y++)
    if (ada(y)) {
      const L = pot[pot.length - 1];
      if (L && y - L[1] <= 2 * JEDA) L[1] = y;
      else pot.push([y, y]);
    }
  pot.forEach(p => {
    p[0] = Math.max(0, p[0] - JEDA);
    p[1] = Math.min(H, p[1] + JEDA);
  });
  const k = cc(W, pot.reduce((t, p) => t + p[1] - p[0], 0) || 1),
    h = k.getContext('2d');
  let y = 0;
  for (const [a, b] of pot) {
    h.drawImage(c, 0, a, W, b - a, 0, y, W, b - a);
    y += b - a;
  }
  lepas(c);
  return k;
}

// diagram dipecah supaya muat dalam halaman: 10 ukuran bersama gambar tumpang, sisanya 18 per halaman
function bagi(L) {
  const out = [L.slice(0, 10)];
  for (let i = 10; i < L.length; i += 18) out.push(L.slice(i, i + 18));
  return out;
}

// Gambar perubahan satu bagian. ukuran = daftar ukuran yang berubah pada bagian itu.
// hanya = daftar pandangan yang dibuat (bawaan: semua).
// Hasil: null bila tidak ada yang berubah, atau {tumpang, diagram: [kanvas], pandang: [{judul, semula, menjadi}], sama: [judul]}.
function gambarPerubahan(cc, a, b, ukuran, hanya) {
  if (!ukuran.length || a.kind !== b.kind || !KERJA[b.kind]) return null;
  const da = nilai(a),
    db = nilai(b);
  const out = { tumpang: null, diagram: bagi(ukuran).map(u => diagram(cc, u)), pandang: [], sama: [] };
  for (const [k, judul] of PANDANG) {
    if (hanya && !hanya.includes(k)) continue;
    const fn = KERJA[b.kind][k],
      Sa = fn(cc, da),
      Sb = fn(cc, db);
    lepas(Sa.c, Sb.c); // yang dipakai hanya catatan tulisan dan bentuknya
    if (k === 'melintang') out.tumpang = tumpang(cc, Sa, Sb);
    const [na, nb] = bedaTulisan(Sa.catatan, Sb.catatan);
    if (!na.size && !nb.size) {
      out.sama.push(judul);
      continue;
    }
    out.pandang.push({
      judul,
      semula: pangkas(gambarBertanda(fn, cc, da, MERAH, na).c, cc),
      menjadi: pangkas(gambarBertanda(fn, cc, db, HIJAU, nb).c, cc),
    });
  }
  return out;
}

// ---------- sheet "Gambar CCO": gambar kerja lengkap memakai ukuran setelah perubahan, tanpa pembanding ----------
// Tipe ke-i (mulai 0) yang ukurannya berubah. Tipe lain tetap memakai sheet "Gambar" biasa.
function tipeBerubah(X, i) {
  const u = (X.opts.cco || {}).ukuran || [];
  const n = X.parts ? X.parts.length : 1;
  return u.some(x => n === 1 || x.label.indexOf('Tipe ' + (i + 1) + ' - ') === 0);
}
// Sheet gambar kerja tipe yang berubah diberi nama "Gambar CCO" dan diletakkan tepat setelah sheet CCO.
function namaiGambarCCO(X) {
  if (!X.ws.cco) return;
  (X.parts ? X.parts.map(p => p.gb) : [X.ws.gb]).forEach((w, i) => {
    if (!tipeBerubah(X, i)) return;
    w.name = w.name.replace(/^Gambar/, 'Gambar CCO');
    w.orderNo = X.ws.cco.orderNo + 0.01 * (i + 1);
  });
}

// ---------- sheet "Gambar Perubahan" (A4 tegak): semula dan menjadi ----------
const BRS = 56, // baris per halaman
  KOL = 12,
  LK = 65, // lebar kolom (piksel)
  TBR = 20; // tinggi baris (piksel)

// X.opts.cco.gambar = [{judul, hasil}] dengan gambar {base64|buffer, width, height}
function setupGambarPerubahan(X) {
  const U = require('./util.js');
  const daftar = ((X.opts.cco || {}).gambar || []).filter(x => x.hasil);
  if (!daftar.length || !X.ws.cco) return;
  const w = X.wb.addWorksheet('Gambar Perubahan');
  X.ws.gper = w;
  if (X.ws.cco.orderNo !== undefined) w.orderNo = X.ws.cco.orderNo + 0.1;
  w.views = [{ showGridLines: false }];
  for (let c = 1; c <= KOL; c++) w.getColumn(c).width = 8.57;
  let hal = 0;
  const tulis = (r, t, o = {}) => {
    w.mergeCells(`A${r}:L${r}`);
    U.put(w, 'A' + r, t, Object.assign({ border: false, al: { horizontal: 'left', vertical: 'middle', wrapText: true } }, o));
  };
  const halaman = (judul, sub) => {
    const r1 = hal * BRS + 1;
    if (hal) w.getRow(hal * BRS).addPageBreak();
    hal++;
    for (let r = r1; r < r1 + BRS; r++) w.getRow(r).height = 15;
    tulis(r1, judul, { bold: true, size: 13, al: { horizontal: 'center', vertical: 'middle' } });
    tulis(r1 + 1, sub, { size: 10, al: { horizontal: 'center', vertical: 'middle' } });
    return r1 + 3;
  };
  // gambar diletakkan di tengah dalam ruang n baris mulai baris r, tanpa mengubah perbandingan sisi
  const tempel = (im, r, n) => {
    const s = Math.min((KOL * LK - 8) / im.width, (n * TBR - 6) / im.height),
      lb = im.width * s,
      tg = im.height * s,
      x = (KOL * LK - lb) / 2;
    const j = (px, py) => ({
      nativeCol: Math.floor(px / LK),
      nativeColOff: Math.round((px % LK) * 9525),
      nativeRow: r - 1 + Math.floor(py / TBR),
      nativeRowOff: Math.round((py % TBR) * 9525),
    });
    const id = X.wb.addImage(im.base64 ? { base64: im.base64, extension: 'png' } : { buffer: im.buffer, extension: 'png' });
    w.addImage(id, { tl: j(x, 3), br: j(x + lb, 3 + tg), editAs: 'twoCell' });
    return Math.ceil((tg + 6) / TBR);
  };
  for (const { judul, hasil } of daftar) {
    let r = halaman('GAMBAR PERUBAHAN', judul);
    tulis(r, 'UKURAN YANG BERUBAH', { bold: true });
    r += 1 + tempel(hasil.diagram[0], r + 1, 30) + 1;
    if (hasil.tumpang) {
      tulis(r, 'POTONGAN MELINTANG: SEMULA DAN MENJADI DITUMPANGKAN', { bold: true });
      tempel(hasil.tumpang, r + 1, hal * BRS - r - 1);
    }
    for (const im of hasil.diagram.slice(1)) {
      r = halaman('GAMBAR PERUBAHAN', judul);
      tulis(r, 'UKURAN YANG BERUBAH (LANJUTAN)', { bold: true });
      tempel(im, r + 1, BRS - 5);
    }
    for (const p of hasil.pandang) {
      r = halaman('GAMBAR PERUBAHAN: ' + p.judul, judul);
      tulis(r, 'SEMULA (kotak merah = ukuran yang berubah)', { bold: true, color: MERAH.slice(1) });
      tempel(p.semula, r + 1, 25);
      tulis(r + 27, 'MENJADI (kotak hijau = ukuran baru)', { bold: true, color: HIJAU.slice(1) });
      tempel(p.menjadi, r + 28, 25);
    }
  }
  U.setPrint(w, {
    paperSize: 9,
    orientation: 'portrait',
    printArea: `A1:L${hal * BRS}`,
    fitToHeight: hal,
    horizontalCentered: true,
    margins: { left: 0.4, right: 0.4, top: 0.4, bottom: 0.5, header: 0.2, footer: 0.2 },
  });
  X.META.gambarPerubahan = { halaman: hal, gambar: w.getImages().length };
}

// Menyusun opts.cco.gambar untuk semua bagian. toImg: kanvas -> {base64|buffer, width, height}
function gambarCCO(cc, toImg, a, b, bandingUkuran) {
  const out = [];
  const jadi = c => {
    const im = toImg(c);
    lepas(c);
    return im;
  };
  b.forEach((pb, i) => {
    if (!a[i]) return;
    const h = gambarPerubahan(cc, a[i], pb, bandingUkuran([a[i]], [pb]));
    if (!h) return;
    out.push({
      judul: (b.length > 1 ? 'Tipe ' + (i + 1) + ': ' : '') + (pb.label || pb.kind),
      hasil: {
        diagram: h.diagram.map(jadi),
        tumpang: h.tumpang && jadi(h.tumpang),
        pandang: h.pandang.map(p => ({ judul: p.judul, semula: jadi(p.semula), menjadi: jadi(p.menjadi) })),
      },
    });
  });
  return out;
}

module.exports = { gambarPerubahan, gambarCCO, setupGambarPerubahan, namaiGambarCCO, tipeBerubah, bedaTulisan };
