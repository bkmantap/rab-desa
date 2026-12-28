'use strict';
// GAMBAR KERJA (hitam putih) untuk sheet Gambar: garis 2D, arsiran material, garis penunjuk, ukuran berantai dalam meter, tanpa skala (NTS).
// Kop dibuat dari sel Excel (src/gambar.js). Gambar berwarna di halaman web dan Backup Volume tidak memakai berkas ini.
// Setiap jenis pekerjaan yang ada di KERJA mendapat sheet Gambar versi A4; jenis lain masih memakai gambar lama.

const LEBAR = 780,
  TINGGI = 692, // ukuran area gambar di Excel (piksel)
  RES = 2.5; // kerapatan piksel supaya tajam saat dicetak
const HURUF = 'Arial, Helvetica, sans-serif';

// angka meter: minimal 2 desimal (0,30), maksimal 3 (0,125)
const m = v => {
  const s = (+v).toFixed(3);
  return (s.endsWith('0') ? s.slice(0, -1) : s).replace('.', ',');
};

class Lembar {
  constructor(cc) {
    this.c = cc(LEBAR * RES, TINGGI * RES);
    const g = (this.g = this.c.getContext('2d'));
    g.scale(RES, RES);
    g.fillStyle = '#fff';
    g.fillRect(0, 0, LEBAR, TINGGI);
    g.strokeStyle = g.fillStyle = '#000';
    g.lineJoin = 'round';
    this.n = 7; // bibit acak tetap: gambar yang sama selalu menghasilkan berkas yang sama
    this.pakai = [];
    // catatan untuk gambar perubahan CCO (src/banding.js): tulisan dan bidang yang digambar
    this.catatan = [];
    this.bentuk = [];
    this.tanda = Lembar.tanda; // {warna, nomor: Set urutan tulisan yang ditandai}
  }
  acak(a = 0, b = 1) {
    this.n = (this.n * 16807) % 2147483647;
    return a + ((this.n % 100000) / 100000) * (b - a);
  }
  // sumbu gambar: piksel = o + meter * s (y ke atas)
  sumbu(ox, oy, s, sy = s) {
    this.ox = ox;
    this.oy = oy;
    this.s = s;
    this.sy = sy; // skala tegak boleh berbeda (lapisan jalan yang tipis)
  }
  X(x) {
    return this.ox + x * this.s;
  }
  Y(y) {
    return this.oy - y * this.sy;
  }
  // ---------- piksel ----------
  garis(x1, y1, x2, y2, w = 1, dash) {
    const g = this.g;
    g.lineWidth = w;
    g.setLineDash(dash || []);
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.stroke();
    g.setLineDash([]);
  }
  teks(x, y, t, o = {}) {
    const g = this.g,
      z = o.size || 11,
      beda = this.tanda && this.tanda.nomor.has(this.catatan.length);
    this.catatan.push(this.kelompok || String(t));
    g.font = (o.bold || beda ? 'bold ' : '') + z + 'px ' + HURUF;
    g.textAlign = o.align || 'center';
    g.textBaseline = 'middle';
    g.save();
    g.translate(x, y);
    if (o.putar) g.rotate(-Math.PI / 2);
    if (o.latar) {
      const w = g.measureText(t).width + 4,
        x0 = o.align === 'left' ? -2 : o.align === 'right' ? 2 - w : -w / 2;
      g.fillStyle = '#fff';
      g.fillRect(x0, -z / 2 - 1, w, z + 2);
      g.fillStyle = '#000';
    }
    if (beda) {
      // tulisan yang berubah: berwarna dan berkotak (tetap terlihat bila dicetak hitam putih)
      const w = g.measureText(t).width + 6,
        x0 = o.align === 'left' ? -3 : o.align === 'right' ? 3 - w : -w / 2;
      g.fillStyle = '#fff';
      g.fillRect(x0, -z / 2 - 1, w, z + 1);
      g.strokeStyle = g.fillStyle = this.tanda.warna;
      g.lineWidth = 1.2;
      g.setLineDash([]);
      g.strokeRect(x0, -z / 2 - 1, w, z + 1);
    }
    g.fillText(t, 0, 0);
    g.restore();
  }
  lebarTeks(t, z = 11) {
    this.g.font = z + 'px ' + HURUF;
    return this.g.measureText(t).width;
  }
  titik(x, y, r = 2) {
    this.g.beginPath();
    this.g.arc(x, y, r, 0, 6.3);
    this.g.fill();
  }
  // ---------- bidang (titik dalam piksel) ----------
  jalur(p) {
    const g = this.g;
    g.beginPath();
    p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
  }
  bidangPx(p, o = {}) {
    const g = this.g;
    if (o.putih) {
      this.jalur(p);
      g.fillStyle = '#fff';
      g.fill();
      g.fillStyle = '#000';
    }
    if (o.isi) {
      g.save();
      this.jalur(p);
      g.clip();
      const xs = p.map(a => a[0]),
        ys = p.map(a => a[1]);
      this[o.isi](Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys));
      g.restore();
      this.pakai.includes(o.isi) || this.pakai.push(o.isi);
    }
    if (o.w !== 0) {
      g.lineWidth = o.w || 1.8;
      g.setLineDash(o.dash || []);
      this.jalur(p);
      g.stroke();
      g.setLineDash([]);
    }
  }
  bidang(p, o) {
    this.bentuk.push({ p, lubang: !!(o && o.lubang) });
    this.bidangPx(
      p.map(([x, y]) => [this.X(x), this.Y(y)]),
      o,
    );
  }
  kotak(x, y, w, h, o) {
    this.bidang(
      [
        [x, y],
        [x + w, y],
        [x + w, y + h],
        [x, y + h],
      ],
      o,
    );
  }
  // ---------- arsiran material ----------
  batu(x0, y0, x1, y1) {
    const g = this.g,
      s = Math.max(13, Math.min(21, 0.115 * (this.s || 150)));
    g.lineWidth = 0.65;
    const nr = Math.ceil((y1 - y0) / (s * 0.88)) + 2,
      nc = Math.ceil((x1 - x0) / s) + 2;
    for (let j = 0; j < nr; j++)
      for (let i = 0; i < nc; i++) {
        const cx = x0 - s / 2 + i * s + ((j % 2) * s) / 2 + this.acak(-1.5, 1.5),
          cy = y0 - s / 4 + j * s * 0.88 + this.acak(-1, 1),
          k = 6 + Math.floor(this.acak(0, 3)),
          t = this.acak();
        g.beginPath();
        for (let q = 0; q < k; q++) {
          const a = t + (q * 2 * Math.PI) / k,
            x = cx + Math.cos(a) * s * 0.47 * this.acak(0.86, 1.04),
            y = cy + Math.sin(a) * s * 0.42 * this.acak(0.86, 1.04);
          q ? g.lineTo(x, y) : g.moveTo(x, y);
        }
        g.closePath();
        g.stroke();
      }
  }
  bintik(x0, y0, x1, y1, d, r) {
    const n = Math.round(((x1 - x0) * (y1 - y0)) / d / d);
    for (let i = 0; i < n; i++) this.titik(this.acak(x0, x1), this.acak(y0, y1), r * this.acak(0.6, 1.2));
  }
  pasir(a, b, c, d) {
    this.bintik(a, b, c, d, 3.4, 0.55);
  }
  sirtu(a, b, c, d) {
    this.bintik(a, b, c, d, 9, 0.75);
    const g = this.g;
    g.lineWidth = 0.6;
    for (let i = 0; i < ((c - a) * (d - b)) / 260; i++) {
      g.beginPath();
      g.arc(this.acak(a, c), this.acak(b, d), this.acak(1.5, 2.6), 0, 6.3);
      g.stroke();
    }
  }
  beton(a, b, c, d) {
    this.bintik(a, b, c, d, 6, 0.5);
    const g = this.g;
    g.lineWidth = 0.6;
    for (let i = 0; i < ((c - a) * (d - b)) / 190; i++) {
      const x = this.acak(a, c),
        y = this.acak(b, d),
        t = this.acak(0, 2);
      g.beginPath();
      for (let q = 0; q < 3; q++) {
        const u = t + q * 2.094;
        q ? g.lineTo(x + 3 * Math.cos(u), y + 3 * Math.sin(u)) : g.moveTo(x + 3 * Math.cos(u), y + 3 * Math.sin(u));
      }
      g.closePath();
      g.stroke();
    }
  }
  // beton pracetak: garis miring
  pracetak(a, b, c, d) {
    const g = this.g;
    g.lineWidth = 0.55;
    g.beginPath();
    for (let x = a - (d - b); x < c; x += 6.5) {
      g.moveTo(x, d);
      g.lineTo(x + (d - b), b);
    }
    g.stroke();
  }
  // beton siklop: beton dengan batu belah
  siklop(a, b, c, d) {
    this.beton(a, b, c, d);
    const g = this.g;
    for (let y = b + 12; y < d; y += 27)
      for (let x = a + 12; x < c; x += 31) {
        const cx = x + this.acak(-6, 6),
          cy = y + this.acak(-5, 5),
          t = this.acak();
        g.lineWidth = 0.8;
        g.beginPath();
        for (let q = 0; q < 6; q++) {
          const u = t + q * 1.047,
            j = this.acak(6, 9);
          q ? g.lineTo(cx + j * Math.cos(u), cy + j * Math.sin(u)) : g.moveTo(cx + j * Math.cos(u), cy + j * Math.sin(u));
        }
        g.closePath();
        g.fillStyle = '#fff';
        g.fill();
        g.fillStyle = '#000';
        g.stroke();
      }
  }
  timbunan(a, b, c, d) {
    this.bintik(a, b, c, d, 10, 0.6);
    for (let i = 0; i < ((c - a) * (d - b)) / 300; i++) {
      const x = this.acak(a, c),
        y = this.acak(b, d);
      this.garis(x, y, x + 6, y, 0.6);
    }
  }
  paving(a, b, c, d) {
    const g = this.g;
    g.lineWidth = 0.5;
    g.beginPath();
    for (let x = a - (d - b); x < c; x += 8) {
      g.moveTo(x, d);
      g.lineTo(x + (d - b), b);
      g.moveTo(x, b);
      g.lineTo(x + (d - b), d);
    }
    g.stroke();
  }
  spesi(a, b, c, d) {
    this.bintik(a, b, c, d, 4, 0.55);
  }
  plester(a, b, c, d) {
    this.bintik(a, b, c, d, 13, 0.5);
  }
  kerikil(a, b, c, d) {
    const g = this.g;
    g.lineWidth = 0.6;
    for (let y = b + 5; y < d + 6; y += 10)
      for (let x = a + 5; x < c + 6; x += 10) {
        g.beginPath();
        g.arc(x + this.acak(-1.5, 1.5), y + this.acak(-1.5, 1.5), this.acak(3, 4.6), 0, 6.3);
        g.stroke();
      }
  }
  ijuk(a, b, c, d) {
    const g = this.g;
    g.lineWidth = 0.6;
    for (let x = a - 4; x < c + 4; x += 3) {
      g.beginPath();
      g.moveTo(x, b);
      for (let y = b; y <= d; y += 8) g.lineTo(x + this.acak(-2, 2), y);
      g.stroke();
    }
  }
  // ---------- ukuran ----------
  tik(x, y) {
    this.garis(x - 3.6, y + 3.6, x + 3.6, y - 3.6, 1.4);
  }
  // rantai ukuran mendatar. xs: batas (meter), y: posisi garis (piksel), ext: awal garis bantu (piksel)
  ukurH(xs, y, ext) {
    const X = xs.map(v => this.X(v)),
      n = X.length;
    this.garis(X[0] - 6, y, X[n - 1] + 6, y, 0.7);
    X.forEach(x => {
      this.garis(x, ext, x, y + (y > ext ? 6 : -6), 0.45);
      this.tik(x, y);
    });
    let naik = false;
    for (let i = 1; i < n; i++) {
      const t = m(xs[i] - xs[i - 1]);
      naik = X[i] - X[i - 1] < this.lebarTeks(t) + 5 ? !naik : false; // ruang sempit: angka dinaikkan bergantian
      this.teks((X[i] + X[i - 1]) / 2, y - (naik ? 19 : 8), t, { latar: true });
    }
  }
  ukurV(ys, x, ext) {
    const Y = ys.map(v => this.Y(v)),
      n = Y.length;
    this.garis(x, Y[0] + 6, x, Y[n - 1] - 6, 0.7);
    Y.forEach(y => {
      this.garis(ext, y, x + (x > ext ? 6 : -6), y, 0.45);
      this.tik(x, y);
    });
    let lalu = Infinity; // angka di ruang sempit tidak boleh saling menimpa
    for (let i = 1; i < n; i++) {
      const t = m(ys[i] - ys[i - 1]),
        sempit = Y[i - 1] - Y[i] < this.lebarTeks(t) + 5;
      if (sempit) {
        lalu = Math.min((Y[i] + Y[i - 1]) / 2, lalu - 12);
        this.teks(x + 6, lalu, t, { align: 'left', latar: true });
      } else this.teks(x - 8, (Y[i] + Y[i - 1]) / 2, t, { putar: true, latar: true });
    }
  }
  // garis ukuran panjang total (piksel), pekerjaan tidak digambar penuh
  ukurTotal(x0, x1, y, ext, t) {
    this.garis(x0 - 6, y, x1 + 6, y, 0.7);
    for (const x of [x0, x1]) {
      this.garis(x, ext, x, y + 6, 0.45);
      this.tik(x, y);
    }
    this.teks((x0 + x1) / 2, y - 8, t, { latar: true });
  }
  tandaA(x, y0, y1) {
    this.garis(x, y0 - 10, x, y0 + 10, 2.2);
    this.garis(x, y1 - 10, x, y1 + 10, 2.2);
    this.tandaPotong(x, y0 - 20, 'A', 1, 0);
    this.tandaPotong(x, y1 + 20, 'A', 1, 0);
  }
  tandaB(x0, x1, y) {
    this.garis(x0 - 10, y, x1 + 10, y, 0.6, [14, 3, 2, 3]);
    this.tandaPotong(x0 - 18, y, 'B', 0, -1);
    this.tandaPotong(x1 + 18, y, 'B', 0, -1);
  }
  // beberapa detail dalam satu lembar. list: fungsi (kotak {x, y, w, h}) yang mengembalikan judul detail.
  // atas: detail pertama memakai lebar penuh di bagian atas
  petak(list, atas) {
    const n = list.length,
      penuh = { x: 0, y: 30, w: LEBAR, h: 262 };
    let P;
    if (n === 1) P = [{ x: 0, y: 36, w: LEBAR, h: 520 }];
    else if (n === 2 && atas) P = [penuh, { x: 0, y: 306, w: LEBAR, h: 262 }];
    else if (n === 2) P = [0, 1].map(i => ({ x: (i * LEBAR) / 2, y: 36, w: LEBAR / 2, h: 520 }));
    else P = [penuh, ...[0, 1].map(i => ({ x: (i * LEBAR) / 2, y: 306, w: LEBAR / 2, h: 262 }))];
    list.forEach((f, i) => {
      const k = P[i],
        t = f({ x: k.x, y: k.y, w: k.w, h: k.h - 34 });
      this.teks(k.x + k.w / 2, k.y + k.h - 20, 'DETAIL ' + (i + 1), { bold: true, size: 11.5 });
      this.teks(k.x + k.w / 2, k.y + k.h - 5, t, { bold: true, size: 11.5 });
    });
    if (n === 2 && !atas) this.garis(LEBAR / 2, 50, LEBAR / 2, 540, 0.5, [4, 4]);
    if (n > 2 || (n === 2 && atas)) this.garis(20, 299, LEBAR - 20, 299, 0.5, [4, 4]);
    if (n > 2) this.garis(LEBAR / 2, 306, LEBAR / 2, 562, 0.5, [4, 4]);
  }
  // garis penunjuk dari titik (piksel) ke tulisan; tulisan berada di ujung (tx, ty)
  tunjuk(px, py, tx, ty, t, sisi = 'kiri') {
    const baris = [].concat(t),
      a = sisi === 'kiri' ? 1 : -1;
    this.titik(px, py);
    this.garis(px, py, tx + a * 18, ty, 0.7);
    this.garis(tx + a * 18, ty, tx + a * 3, ty, 0.7);
    this.kelompok = baris.join(' ');
    baris.forEach((b, i) => this.teks(tx, ty + (i - (baris.length - 1) / 2) * 13, b, { align: sisi === 'kiri' ? 'right' : 'left' }));
    this.kelompok = '';
  }
  // penunjuk ke tulisan di atas titik (di dalam ruang kosong)
  tunjukAtas(px, py, tx, ty, t) {
    const baris = [].concat(t);
    this.titik(px, py);
    this.garis(px, py, tx, ty, 0.7);
    this.kelompok = baris.join(' ');
    baris.forEach((b, i) => this.teks(tx, ty - 8 - (baris.length - 1 - i) * 13, b, { latar: true }));
    this.kelompok = '';
  }
  // deretan tulisan di kiri/kanan, diurutkan menurut tinggi titik supaya garis penunjuk tidak bersilangan
  deret(list, tx, y0, y1, sisi) {
    const L = list.slice().sort((a, b) => a.py - b.py);
    const jarak = Math.min(33, (y1 - y0) / Math.max(L.length - 1, 1));
    // tulisan sedekat mungkin dengan titiknya, tetapi tidak saling menimpa
    const Y = L.map(k => k.py - 14);
    for (let i = 1; i < Y.length; i++) Y[i] = Math.max(Y[i], Y[i - 1] + jarak);
    let batas = y1;
    for (let i = Y.length - 1; i >= 0; i--) {
      Y[i] = Math.min(Y[i], batas);
      batas = Y[i] - jarak;
    }
    for (let i = 0; i < Y.length; i++) Y[i] = Math.max(Y[i], i ? Y[i - 1] + jarak : y0);
    L.forEach((k, i) => this.tunjuk(k.px, k.py, tx, Y[i], k.t, sisi));
  }
  muka(x0, x1, y, arah) {
    // garis muka tanah dengan arsir tanah asli pendek
    this.garis(x0, y, x1, y, 1.6);
    for (let x = Math.min(x0, x1) + 5; x < Math.max(x0, x1) - 1; x += 11)
      for (let k = 0; k < 3; k++) this.garis(x + k * 3, y + 1.5, x + k * 3 - 5, y + 7, 0.6);
  }
  potong(x, y0, y1) {
    // tanda gambar dipotong (panjang tidak digambar penuh)
    const g = this.g,
      t = (y0 + y1) / 2;
    g.fillStyle = '#fff';
    g.fillRect(x - 5, y0 - 2, 10, y1 - y0 + 4);
    g.fillStyle = '#000';
    for (const d of [-5, 5]) {
      g.lineWidth = 0.9;
      g.beginPath();
      g.moveTo(x + d, y0 - 9);
      g.lineTo(x + d, t - 8);
      g.lineTo(x + d - 5, t - 3);
      g.lineTo(x + d + 5, t + 3);
      g.lineTo(x + d, t + 8);
      g.lineTo(x + d, y1 + 9);
      g.stroke();
    }
  }
  panah(x1, y1, x2, y2, w = 1.2) {
    const g = this.g,
      a = Math.atan2(y2 - y1, x2 - x1);
    this.garis(x1, y1, x2, y2, w);
    g.beginPath();
    g.moveTo(x2, y2);
    g.lineTo(x2 - 9 * Math.cos(a - 0.32), y2 - 9 * Math.sin(a - 0.32));
    g.lineTo(x2 - 9 * Math.cos(a + 0.32), y2 - 9 * Math.sin(a + 0.32));
    g.closePath();
    g.fill();
  }
  // tanda potongan (huruf + panah arah pandang)
  tandaPotong(x, y, h, dx, dy) {
    this.teks(x, y, h, { bold: true, size: 13 });
    this.panah(x + (dx ? dx * 10 : 0), y + (dy ? dy * 10 : 0), x + dx * 24, y + dy * 24, 1.6);
  }
  judul(t, sub) {
    const y = TINGGI - 92,
      w = (() => {
        this.g.font = 'bold 16px ' + HURUF;
        return this.g.measureText(t).width;
      })();
    this.teks(LEBAR / 2, y, t, { bold: true, size: 16 });
    this.garis(LEBAR / 2 - w / 2 - 8, y + 12, LEBAR / 2 + w / 2 + 8, y + 12, 1.8);
    this.teks(LEBAR / 2, y + 24, sub || 'Tidak berskala (NTS). Semua ukuran dalam meter.', { size: 11 });
    this.legenda();
  }
  legenda() {
    const NAMA = {
      batu: 'Pasangan batu kali',
      beton: 'Beton',
      pasir: 'Pasir urug',
      sirtu: 'Urugan sirtu',
      plester: 'Plesteran + acian',
      kerikil: 'Kerikil',
      ijuk: 'Ijuk',
      pracetak: 'Beton pracetak',
      siklop: 'Beton siklop',
      timbunan: 'Tanah timbunan',
      paving: 'Paving block',
      spesi: 'Spesi',
    };
    Object.assign(NAMA, this.nama);
    const L = this.pakai.slice();
    if (!L.length) return;
    const lebar = L.map(k => 32 + 6 + this.lebarTeks(NAMA[k], 10.5) + 18),
      y = TINGGI - 34;
    let x = Math.max(8, (LEBAR - lebar.reduce((a, b) => a + b, 0) - 78) / 2);
    this.teks(x, y + 9, 'Keterangan:', { bold: true, size: 10.5, align: 'left' });
    x += 78;
    L.forEach((k, i) => {
      this.bidangPx(
        [
          [x, y],
          [x + 32, y],
          [x + 32, y + 18],
          [x, y + 18],
        ],
        { isi: k, w: 0.9 },
      );
      this.teks(x + 38, y + 9, NAMA[k], { size: 10.5, align: 'left' });
      x += lebar[i];
    });
  }
}

const KERJA = {};
// ===== DRAINASE PASANGAN BATU KALI =====
const G = d => {
  const n = k => +d[k],
    ya = k => d[k] === 'Ya';
  const pb = n('pb'),
    bdb = n('bdb');
  const q = {
    h: n('lub') / 2,
    lub: n('lub'),
    pb,
    pa: n('pa'),
    tp: n('tp'),
    td: n('td'),
    bda: n('bda'),
    bdb,
    gal: n('gal'),
    ul: ya('urg') ? n('ul') : 0,
    ut: n('ut'),
    pls: ya('pls'),
    tl: n('tl'),
    pvc: ya('pvc'),
    jp: n('jp'),
    cor: d.dasar !== 'Tanah (tanpa cor)',
    pd: d.dasar === 'Cor + plester + acian',
    tc: n('tcor'),
    tr: n('tpas'),
    L: n('L'),
    i: n('slope'),
  };
  q.top = q.tp + q.td;
  q.luar = Math.max(pb, bdb, q.pa); // lebar terbesar satu sisi
  q.W = q.h + pb + q.ul; // setengah lebar galian + urugan
  q.lantai = q.cor ? q.tr + q.tc : 0;
  q.kiri = q.h + bdb; // muka luar dinding
  return q;
};
const persen = v =>
  (v * 100)
    .toFixed(2)
    .replace(/\.?0+$/, '')
    .replace('.', ',') + '%';

KERJA.drainase = {
  melintang(cc, d) {
    const S = new Lembar(cc),
      q = G(d),
      { h, pb, pa, tp, td, bda, bdb, gal, ul, ut, top } = q;
    const atas = Math.max(top, gal);
    const s = Math.min((LEBAR - 190 - 118) / (2 * q.W + 0.3), 410 / atas);
    S.sumbu(190 + (LEBAR - 308) / 2, 62 + (410 - atas * s) / 2 + atas * s, s);
    const X = v => S.X(v),
      Y = v => S.Y(v);
    // galian dan tanah asli
    for (const a of [-1, 1]) {
      const e = X(a * q.W);
      S.garis(e, Y(gal), e, Y(0), 1, [6, 4]);
      S.muka(e, e + a * 24, Y(gal));
      if (ul) {
        const x0 = a * (h + pb);
        S.bidang(
          [
            [x0, 0],
            [a * q.W, 0],
            [a * q.W, ut],
            [a * Math.min(q.kiri, q.W), ut],
            [a * q.kiri, Math.min(tp, ut)],
            [a * (h + pa), Math.min(tp, ut)],
          ],
          { isi: 'sirtu', w: 0.8 },
        );
      }
      S.bidang(
        [
          [a * h, 0],
          [a * (h + pb), 0],
          [a * (h + pa), tp],
          [a * h, tp],
        ],
        { isi: 'batu', putih: true },
      );
      const xi = q.kiri - bda;
      S.bidang(
        [
          [a * h, tp],
          [a * q.kiri, tp],
          [a * q.kiri, top],
          [a * xi, top],
        ],
        { isi: 'batu', putih: true },
      );
      if (q.pls) {
        const g = S.g,
          o = 4;
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(X(a * h) - a * o, Y(tp));
        g.lineTo(X(a * xi) - a * o, Y(top) - o);
        g.lineTo(X(a * q.kiri) + a * o, Y(top) - o);
        g.lineTo(X(a * q.kiri) + a * o, Y(top - q.tl));
        g.lineTo(X(a * q.kiri), Y(top - q.tl));
        g.stroke();
      }
      if (q.pvc) {
        const yc = tp + Math.min(0.15, td / 3),
          xl = q.kiri + 0.1,
          xd = h + ((xi - h) * (yc - tp)) / td - 0.05,
          t = 0.028;
        S.bidang(
          [
            [a * xl, yc + 0.012 + t],
            [a * xd, yc - 0.012 + t],
            [a * xd, yc - 0.012 - t],
            [a * xl, yc + 0.012 - t],
          ],
          { putih: true, w: 1.2 },
        );
      }
    }
    S.garis(X(-q.W), Y(0), X(q.W), Y(0), 1, [6, 4]);
    if (q.cor) {
      S.kotak(-h, 0, q.lub, q.tr, { isi: 'pasir', putih: true, w: 1 });
      S.kotak(-h, q.tr, q.lub, q.tc, { isi: 'beton', putih: true, w: 1.6 });
      if (q.pd) S.garis(X(-h), Y(q.lantai) - 3, X(h), Y(q.lantai) - 3, 1);
    }
    S.garis(X(0), Y(top) - 16, X(0), Y(q.lantai) - (q.cor ? 2 : 0), 0.6, [14, 3, 2, 3]);
    S.teks(X(-q.W) - 13, Y(gal) - 9, 'M.T.', { size: 10 });
    // ukuran
    const b0 = Y(0);
    const bawah = [-h - pb, -h, h, h + pb];
    if (ul) {
      bawah.unshift(-q.W);
      bawah.push(q.W);
    }
    S.ukurH(bawah, b0 + 34, b0 + 8);
    S.ukurH([bawah[0], bawah[bawah.length - 1]], b0 + 58, b0 + 40);
    S.ukurH([-q.kiri, -q.kiri + bda, q.kiri - bda, q.kiri], Y(top) - 32, Y(top) - 9);
    const xr = X(q.W) + 34;
    // dari yang terluar supaya garis bantu tidak menimpa angka
    S.ukurV([0, gal], xr + 52, X(q.W) + 26);
    S.ukurV([0, top], xr + 26, xr + 5);
    S.ukurV([0, tp, top], xr, X(q.kiri) + 8);
    if (Math.abs(bdb - pb) > 0.0005 || Math.abs(pa - pb) > 0.0005) {
      // lebar bawah dinding / atas pondasi berbeda dari dasar pondasi: beri ukuran di garis pertemuannya (sisi kanan)
      const t = [];
      t.push('lebar bawah dinding ' + m(bdb));
      if (Math.abs(pa - bdb) > 0.0005) t.push('lebar atas pondasi ' + m(pa));
      S.teks(X(0), b0 + 82, '(' + t.join('; ') + ')', { size: 10.5 });
    }
    // keterangan
    const K = [
      { px: X(-q.kiri + bda * 0.5), py: Y(tp + td * 0.72), t: 'Dinding pasangan batu kali' },
      { px: X(-h - pb * 0.8), py: Y(tp * 0.45), t: 'Pondasi pasangan batu kali' },
    ];
    if (q.pvc) K.push({ px: X(-q.kiri - 0.05), py: Y(tp + Math.min(0.15, td / 3) + 0.006), t: ['Pipa PVC Ø2"', 'jarak ' + m(q.jp)] });
    if (ul) K.push({ px: X(-q.W + ul * 0.35), py: Y(ut * 0.75), t: 'Urugan sirtu dipadatkan' });
    const lapis = [];
    if (q.cor) {
      lapis.push({ x: -h * 0.48, y: q.tr + q.tc / 2, t: ['Beton dasar', 't = ' + m(q.tc)] });
      lapis.push({ x: h * 0.48, y: q.tr / 2, t: ['Pasir urug', 't = ' + m(q.tr)] });
    }
    const tinggi = (top - q.lantai) * s,
      lega = q.lub * s > 170 && tinggi > 130,
      legaLantai = q.lub * s > 140 && tinggi > 95;
    if (q.pls) {
      const f = 0.62,
        px = X(h + (bdb - bda) * f) - 2,
        py = Y(tp + td * f);
      if (lega) S.tunjukAtas(px, py, X(h * 0.42), py - 22, 'Plesteran + acian');
      else K.push({ px: X(-q.kiri - 0.001) - 3, py: Y(top - q.tl / 2), t: 'Plesteran + acian' });
    }
    lapis.forEach(l =>
      legaLantai ? S.tunjukAtas(X(l.x), Y(l.y), X(l.x), Y(q.lantai) - 34, l.t) : K.push({ px: X(-h * 0.8), py: Y(l.y), t: l.t.join(' ') }),
    );
    S.deret(K, 158, 40, b0 + 20, 'kiri');
    S.judul('POTONGAN MELINTANG A-A');
    return S;
  },
  memanjang(cc, d) {
    const S = new Lembar(cc),
      q = G(d),
      { tp, td, gal, top } = q;
    const x0 = 150,
      x1 = LEBAR - 118,
      s = Math.min(300 / Math.max(top, gal), 190),
      Lg = (x1 - x0) / s;
    S.sumbu(x0, 90 + (300 - top * s) / 2 + top * s, s);
    const Y = v => S.Y(v);
    // potongan memanjang lewat as saluran: lantai terpotong, muka dalam dinding terlihat
    if (q.pls) S.kotak(0, tp, Lg, td, { isi: 'plester', w: 1.2 });
    else S.kotak(0, tp, Lg, td, { isi: 'batu', w: 1.2 });
    if (tp > q.lantai) S.kotak(0, q.lantai, Lg, tp - q.lantai, { isi: 'batu', w: 1.2 });
    if (q.cor) {
      S.kotak(0, 0, Lg, q.tr, { isi: 'pasir', putih: true, w: 1 });
      S.kotak(0, q.tr, Lg, q.tc, { isi: 'beton', putih: true, w: 1.8 });
    } else S.muka(x0, x1, Y(0));
    if (q.pls) S.garis(x0, Y(top) - 4, x1, Y(top) - 4, 1);
    const yp = tp + Math.min(0.15, td / 3),
      mulai = Math.min(0.35, q.jp / 2),
      pipa = [];
    if (q.pvc) {
      for (let x = mulai; x < Lg - 0.05 && pipa.length < 40; x += q.jp) pipa.push(x);
      const g = S.g;
      pipa.forEach(x => {
        g.beginPath();
        g.arc(S.X(x), Y(yp), Math.max(3, 0.028 * s), 0, 6.3);
        g.fillStyle = '#fff';
        g.fill();
        g.fillStyle = '#000';
        g.lineWidth = 1.2;
        g.stroke();
      });
      if (pipa.length > 1) S.ukurH(pipa.slice(0, Math.min(3, pipa.length)), Y(top) - 28, Y(top) - 9);
    }
    S.garis(x0 - 26, Y(gal), x1 + 14, Y(gal), 0.8, [8, 4]);
    S.teks(x1 + 2, Y(gal) - 7, 'M.T.', { size: 10, align: 'left', latar: true });
    S.potong(x0 + (x1 - x0) * 0.62, Y(top) - 4, Y(0));
    S.ukurV([0, gal], x1 + 68, x1 + 46);
    S.ukurV([0, tp, top], x1 + 40, x1 + 6);
    // panjang total
    const yb = Y(0) + 34;
    S.garis(x0 - 6, yb, x1 + 6, yb, 0.7);
    for (const x of [x0, x1]) {
      S.garis(x, Y(0) + 8, x, yb + 6, 0.45);
      S.tik(x, yb);
    }
    S.teks((x0 + x1) / 2, yb - 8, 'panjang total ' + m(q.L) + ' (digambar sebagian)', { latar: true });
    S.panah((x0 + x1) / 2 - 60, yb + 24, (x0 + x1) / 2 + 60, yb + 24);
    S.teks((x0 + x1) / 2, yb + 38, 'arah aliran, kemiringan dasar ' + persen(q.i) + (q.i < 0.003 ? '' : ' (minimal 0,3%)'), {});
    const K = [
      {
        px: x0 + 14,
        py: Y(tp + td * 0.75),
        t: q.pls ? ['Muka dalam dinding', '(plesteran + acian)'] : ['Muka dalam dinding', '(pasangan batu kali)'],
      },
    ];
    if (tp > q.lantai + 0.03) K.push({ px: x0 + 22, py: Y((tp + q.lantai) / 2), t: ['Pondasi pasangan', 'batu kali'] });
    if (q.pvc) K.push({ px: S.X(mulai), py: Y(yp), t: 'Pipa PVC Ø2"' });
    if (q.cor) {
      K.push({ px: x0 + 30, py: Y(q.tr + q.tc / 2), t: 'Beton dasar t = ' + m(q.tc) });
      K.push({ px: x0 + 38, py: Y(q.tr / 2), t: 'Pasir urug t = ' + m(q.tr) });
    }
    S.deret(K, 124, 60, Y(0) + 40, 'kiri');
    S.judul('POTONGAN MEMANJANG B-B');
    return S;
  },
  denah(cc, d) {
    const S = new Lembar(cc),
      q = G(d),
      { h, pb, bda, ul } = q;
    const x0 = 160,
      x1 = LEBAR - 92,
      s = Math.min(330 / (2 * q.W), 190),
      Lg = (x1 - x0) / s;
    S.sumbu(x0, 78 + 165, s);
    const Y = v => S.Y(v);
    for (const a of [-1, 1]) {
      const R = (y1, y2, o) => S.kotak(0, Math.min(a * y1, a * y2), Lg, Math.abs(y2 - y1), o);
      if (ul) R(h + pb, q.W, { isi: 'sirtu', w: 1 });
      R(h, h + q.luar, { w: 0.9, dash: [6, 4] }); // tepi pondasi (di bawah)
      R(q.kiri - bda, q.kiri, { isi: q.pls ? 'plester' : 'batu', putih: true, w: 1.8 });
      R(h, q.kiri - bda, { w: 0.9 }); // muka miring dinding, terlihat dari atas
      if (q.pvc) {
        const g = S.g;
        g.lineWidth = 0.8;
        g.setLineDash([3, 2]);
        for (let x = Math.min(0.35, q.jp / 2), k = 0; x < Lg - 0.05 && k < 40; x += q.jp, k++) {
          const y1 = Y(a * (h - 0.0)),
            y2 = Y(a * (q.kiri + 0.1));
          g.strokeRect(S.X(x) - 2.5, Math.min(y1, y2), 5, Math.abs(y2 - y1));
        }
        g.setLineDash([]);
      }
    }
    S.garis(x0 - 10, Y(0), x1 + 10, Y(0), 0.6, [14, 3, 2, 3]);
    const xm = (x0 + x1) / 2;
    S.panah(xm - 125, Y(0) - Math.min(20, h * s * 0.45), xm - 25, Y(0) - Math.min(20, h * s * 0.45), 1.6);
    S.teks(xm - 75, Y(0) + Math.min(14, h * s * 0.4), 'arah aliran', { latar: true });
    S.potong(x0 + (x1 - x0) * 0.66, Y(q.W), Y(-q.W));
    // tanda potongan A-A (melintang) dan B-B (memanjang)
    const xa = x0 + (x1 - x0) * 0.85;
    S.garis(xa, Y(q.W) - 10, xa, Y(q.W) + 10, 2.2);
    S.garis(xa, Y(-q.W) - 10, xa, Y(-q.W) + 10, 2.2);
    S.tandaPotong(xa, Y(q.W) - 20, 'A', 1, 0);
    S.tandaPotong(xa, Y(-q.W) + 20, 'A', 1, 0);
    S.tandaPotong(x0 - 18, Y(0), 'B', 0, -1);
    S.tandaPotong(x1 + 18, Y(0), 'B', 0, -1);
    // ukuran melintang di kanan, jarak pipa di atas, panjang di bawah
    const ys = [-q.kiri, -q.kiri + bda, -h, h, q.kiri - bda, q.kiri];
    if (ul) {
      ys.unshift(-q.W);
      ys.push(q.W);
    }
    const xr = x1 + 40;
    S.ukurV([ys[0], ys[ys.length - 1]], xr + 38, xr + 6);
    S.ukurV(ys, xr, x1 + 6);
    if (q.pvc) {
      const p = Math.min(0.35, q.jp / 2),
        N = [p, p + q.jp, p + 2 * q.jp].filter(x => x < Lg * 0.62);
      if (N.length > 1) S.ukurH(N, Y(q.W) - 28, Y(q.W) - 6);
    }
    const yb = Y(-q.W) + 50;
    S.garis(x0 - 6, yb, x1 + 6, yb, 0.7);
    for (const x of [x0, x1]) {
      S.garis(x, Y(-q.W) + 8, x, yb + 6, 0.45);
      S.tik(x, yb);
    }
    S.teks(xm, yb - 8, 'panjang total ' + m(q.L) + ' (digambar sebagian)', { latar: true });
    const K = [
      { px: x0 + 12, py: Y(q.kiri - bda / 2), t: ['Puncak dinding', q.pls ? '(plesteran + acian)' : 'pasangan batu kali'] },
      { px: x0 + 26, py: Y(h * 0.55), t: q.pd ? ['Dasar beton', 'diplester'] : q.cor ? 'Dasar beton' : 'Dasar tanah' },
      { px: x0 + 18, py: Y(h + (bda < q.bdb ? (q.bdb - bda) / 2 : 0)), t: ['Muka miring', 'dinding'] },
    ];
    if (ul) K.push({ px: x0 + 6, py: Y(q.W - ul / 2), t: 'Urugan sirtu' });
    if (q.pvc) K.push({ px: S.X(Math.min(0.35, q.jp / 2)), py: Y(-q.kiri + bda / 2), t: ['Pipa PVC Ø2"', 'menembus dinding'] });
    S.deret(K, 118, 50, Y(-q.W) + 10, 'kiri');
    S.judul('DENAH (TAMPAK ATAS)');
    return S;
  },
  detail(cc, d) {
    const S = new Lembar(cc),
      q = G(d);
    const bag = [];
    if (q.pvc) bag.push('pipa');
    if (q.pls) bag.push('topi');
    if (bag.length < 2 && q.cor) bag.push('dasar');
    if (!bag.length) bag.push('kosong');
    const W = LEBAR / bag.length;
    const gambar = {
      pipa(x0) {
        return detailPipa(S, x0, W, 0, q, 'sisi saluran');
      },
      topi(x0) {
        // puncak dinding diperbesar
        const s = Math.min(150 / q.bda, 700),
          bw = q.bda * s,
          cx = x0 + W / 2 + 34,
          a = cx - bw / 2,
          y0 = 175,
          y1 = 400,
          o = 13,
          tl = Math.max(26, Math.min(q.tl * s, 120));
        const mir = Math.min(60, ((q.bdb - q.bda) / q.td) * (y1 - y0));
        // kiri = saluran (miring), kanan = tanah (tegak)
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
            [a - mir, y1],
            [a - mir - o, y1],
            [a - o, y0 - o],
            [a + bw + o, y0 - o],
            [a + bw + o, y0 + tl],
            [a + bw, y0 + tl],
            [a + bw, y0],
          ],
          { isi: 'plester', putih: true, w: 1.6 },
        );
        S.potong2(a - mir - o - 8, a + bw + 8, y1);
        const yy = y0 - o - 30;
        S.garis(a - 6, yy, a + bw + 6, yy, 0.7);
        for (const x of [a, a + bw]) {
          S.garis(x, y0 - o - 4, x, yy - 6, 0.45);
          S.tik(x, yy);
        }
        S.teks(a + bw / 2, yy - 9, m(q.bda), { latar: true });
        const xv = a + bw + o + 26;
        S.garis(xv, y0 - 6, xv, y0 + tl + 6, 0.7);
        for (const y of [y0, y0 + tl]) {
          S.garis(a + bw + o + 4, y, xv + 6, y, 0.45);
          S.tik(xv, y);
        }
        S.teks(xv + 9, y0 + tl / 2, m(q.tl), { align: 'left' });
        S.tunjuk(a - mir * 0.55 - o / 2, y0 + (y1 - y0) * 0.55, x0 + 112, y0 + 50, ['Plesteran 1PC:3Ps', 't = 0,015 + acian']);
        S.teks(a - mir - 30, y1 + 26, 'sisi saluran', { size: 10.5 });
        S.teks(a + bw + 24, y1 + 26, 'sisi tanah', { size: 10.5 });
        return 'PLESTERAN PUNCAK DINDING';
      },
      dasar(x0) {
        const a = x0 + (W > 500 ? 220 : 120),
          b = x0 + W - (W > 500 ? 200 : 110),
          y = 250;
        S.bidangPx(
          [
            [a, y],
            [b, y],
            [b, y + 60],
            [a, y + 60],
          ],
          { isi: 'beton' },
        );
        S.bidangPx(
          [
            [a, y + 60],
            [b, y + 60],
            [b, y + 96],
            [a, y + 96],
          ],
          { isi: 'pasir', w: 1 },
        );
        S.garis(a, y + 98, b, y + 98, 1.6);
        if (q.pd) S.garis(a, y - 5, b, y - 5, 1);
        const v = (y1, y2, t) => {
          S.garis(b + 26, y1, b + 26, y2, 0.7);
          for (const k of [y1, y2]) {
            S.garis(b + 5, k, b + 32, k, 0.45);
            S.tik(b + 26, k);
          }
          S.teks(b + 38, (y1 + y2) / 2, t, { align: 'left' });
        };
        v(y, y + 60, m(q.tc));
        v(y + 60, y + 96, m(q.tr));
        S.tunjuk(a + 20, y + 30, a - 32, y + 16, ["Beton f'c 15 MPa"]);
        S.tunjuk(a + 20, y + 78, a - 32, y + 80, ['Pasir urug']);
        if (q.pd) S.tunjuk(a + 30, y - 3, a - 32, y - 30, ['Plesteran + acian']);
        return 'DASAR SALURAN';
      },
      kosong(x0) {
        S.teks(x0 + W / 2, 260, 'Tidak ada detail khusus: tanpa pipa, plesteran, dan cor dasar.', { size: 12 });
        return '';
      },
    };
    bag.forEach((k, i) => {
      const t = gambar[k](i * W);
      if (t) {
        S.teks(i * W + W / 2, 492, 'DETAIL ' + (i + 1) + (bag.length > 1 ? '' : ''), { bold: true, size: 12 });
        S.teks(i * W + W / 2, 508, t, { bold: true, size: 12 });
      }
    });
    if (bag.length > 1) S.garis(W, 70, W, 515, 0.5, [4, 4]);
    S.judul('GAMBAR DETAIL');
    return S;
  },
};
// potongan pipa di dinding pasangan batu: kiri = tanah/filter, kanan = sisi depan (saluran)
function detailPipa(S, x0, W, dy, q, depan) {
  const cx = x0 + W / 2,
    y0 = 120 + dy,
    y1 = 400 + dy,
    w = 130,
    a = cx - 50,
    yp = 270 + dy;
  S.bidangPx(
    [
      [a, y0],
      [a + w - 34, y0],
      [a + w, y1],
      [a, y1],
    ],
    { isi: 'batu' },
  );
  const f = (x, l, isi) =>
    S.bidangPx(
      [
        [x, yp - 62],
        [x + l, yp - 62],
        [x + l, yp + 62],
        [x, yp + 62],
      ],
      { isi, w: 1, putih: true },
    );
  f(a - 34, 34, 'kerikil');
  f(a - 54, 20, 'ijuk');
  S.garis(a - 34, yp - 62, a - 34, yp + 62, 2.6);
  S.bidangPx(
    [
      [a - 26, yp - 17],
      [a + w + 6, yp - 9],
      [a + w + 6, yp + 13],
      [a - 26, yp + 5],
    ],
    { putih: true, w: 1.6 },
  );
  S.garis(a - 26, yp - 6, a + w + 6, yp + 2, 0.6, [10, 3, 2, 3]);
  S.panah(a + w + 14, yp + 3, a + w + 46, yp + 6);
  S.teks(a - 88, y0 - 14, 'sisi tanah', { size: 10.5 });
  S.teks(a + w + 40, y0 - 14, depan, { size: 10.5 });
  S.tunjukAtas(a + 40, yp - 14, a + 48, y0 - 14, 'Pipa PVC Ø2"');
  const L = [
    { px: a - 46, py: yp - 48, t: 'Ijuk' },
    { px: a - 34, py: yp - 20, t: 'Geotekstil' },
    { px: a - 16, py: yp + 34, t: 'Kerikil' },
  ];
  L.forEach((k, i) => S.tunjuk(k.px, k.py, x0 + 78, yp - 58 + i * 52, k.t));
  S.sumbu(a, 0, 1);
  const yy = y1 + 28;
  S.garis(a - 6, yy, a + w + 6, yy, 0.7);
  for (const x of [a, a + w]) {
    S.garis(x, y1 + 6, x, yy + 6, 0.45);
    S.tik(x, yy);
  }
  S.teks(a + w / 2, yy + 14, 'panjang pipa = lebar dinding', { size: 10.5 });
  S.teks(a + w / 2, yy + 28, '(rata-rata ' + m((q.bda + q.bdb) / 2) + '), jarak ' + m(q.jp), { size: 10.5 });
  return 'PIPA SULING-SULING DAN FILTER';
}
// garis potong mendatar (bagian bawah gambar tidak diteruskan)
Lembar.prototype.potong2 = function (x0, x1, y) {
  const g = this.g,
    t = (x0 + x1) / 2;
  g.fillStyle = '#fff';
  g.fillRect(x0, y - 2, x1 - x0, 8);
  g.fillStyle = '#000';
  g.lineWidth = 0.9;
  g.beginPath();
  g.moveTo(x0 - 6, y);
  g.lineTo(t - 8, y);
  g.lineTo(t - 3, y - 5);
  g.lineTo(t + 3, y + 5);
  g.lineTo(t + 8, y);
  g.lineTo(x1 + 6, y);
  g.stroke();
};
module.exports = { detailPipa, KERJA, LEBAR, TINGGI, Lembar, m, persen };
require('./kerja_jalan.js');
require('./kerja_struktur.js');
