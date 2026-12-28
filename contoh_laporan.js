'use strict';
// Membuat berkas contoh laporan pelaksanaan (data rekaan): node contoh_laporan.js [keluaran.xlsx]
const fs = require('fs'),
  path = require('path');
const E = { build: require('./src/engine.js').build, makeEvaluator: require('./src/evaluate.js').makeEvaluator };
const B = require('./web/bangun.js');
const { buildLaporan, dataDariRAB } = require('./src/laporan.js');
const baca = f => JSON.parse(fs.readFileSync(path.join(__dirname, f), 'utf8'));

function contoh() {
  const D = baca('docs/data.json');
  const A = { AHm: D.ahsp, PAGES: D.pages, LOGO: D.logo, STD: baca('docs/standar.json') };
  const MGG = 4;
  // RAB contoh: paving 100 x 3 m, semua harga memakai harga standar Gresik 2027
  const st = {
    data: { 5: 'Kebomas', jminggu: String(MGG), bul: 'Ribuan ke bawah', k3n: '0' },
    HARGA: {},
    SAMA: {},
    PPN: {},
    LANG: { g: 0, r: {} },
    STDS: {},
  };
  const bag = [{ kind: 'paving', label: '', strs: { L: '100', Bj: '3', tebal: '6 cm' } }];
  B.bangun(E, A, st, bag, {}).harga.forEach(h => (st.SAMA[h.sk] = true));
  const P = B.bangun(E, A, st, bag, {});
  const kosong = P.harga.filter(h => h.need > 0 && h.dipakai == null).map(h => h.disp);
  kosong.forEach(nm => (st.HARGA[P.harga.find(h => h.disp === nm).sk] = 85000)); // harga rekaan bila tidak ada di standar
  st.HARGA.ls = 500000;
  const R = kosong.length ? B.bangun(E, A, st, bag, {}) : B.bangun(E, A, st, bag, {});
  const d = dataDariRAB(R.X, R.ev, MGG, 'PEKERJAAN JALAN PAVING');
  d.mulai = new Date(Date.UTC(2027, 7, 9)); // Senin
  d.logo = A.LOGO;
  d.proyek = {
    pekerjaan: 'Pavingisasi Jalan Dusun Contoh',
    dana: 'BANTUAN KEUANGAN TA 2027',
    lokasi: 'Jalan Melati RT 01 RW 02 Dusun Contoh',
    desa: 'Contoh',
    kec: 'Contoh',
    tpk: 'Nama Ketua TPK',
    sek: 'Nama Sekretaris Desa',
    kades: 'Nama Kepala Desa',
  };
  // hari kerja: Senin-Sabtu, libur 17 Agustus
  const hari = [];
  for (let i = 0; i < MGG * 7; i++) {
    const t = new Date(d.mulai.getTime() + i * 864e5);
    if (t.getUTCDay() === 0 || (t.getUTCMonth() === 7 && t.getUTCDate() === 17)) continue;
    hari.push({ tgl: t, i, m: Math.floor(i / 7) + 1, cuaca: ['Cerah', 'Cerah', 'Berawan'], ket: '' });
  }
  hari[8].cuaca = ['Cerah', 'Gerimis', 'Hujan lebat'];
  hari[0].ket = 'Pekerjaan dimulai. Foto kondisi 0% diambil di 3 titik.';
  hari[7].ket = 'Tanggal 17 Agustus libur nasional, tidak ada pekerjaan.';
  hari[hari.length - 1].ket = 'Pekerjaan selesai. Foto kondisi 100% diambil di 3 titik.';
  // volume dibagi rata pada hari kerja di minggu rencana; hari terakhir menutup sisa volume RAB
  const lok = i => 'STA 0+0' + String(Math.min(99, Math.round((i / hari.length) * 100))).padStart(2, '0');
  const semua = [];
  d.grup.forEach((g, gi) =>
    g.items.forEach((it, k) => semua.push(Object.assign({ label: ['I', 'II'][gi] + '.' + (k + 1) + ' ' + it.nm }, it))),
  );
  const kerja = hari.map(() => []);
  semua.forEach(it => {
    let H = hari.map((h, i) => i).filter(i => hari[i].m >= it.mulai && hari[i].m <= it.selesai);
    if (it.sat === 'ls') H = H.slice(0, 2);
    let sisa = it.vol;
    H.forEach((i, n) => {
      const berat = i === 8 ? 0.4 : i === 9 ? 0.8 : 1; // hari hujan lebih lambat
      const v = n === H.length - 1 ? +sisa.toFixed(3) : +((it.vol / H.length) * berat).toFixed(2);
      sisa -= v;
      if (v > 0) kerja[i].push([it.label, v]);
    });
  });
  // tidak lebih dari 8 pekerjaan dalam sehari: kelebihan dipindah ke hari berikutnya
  for (let i = 0; i < kerja.length - 1; i++)
    while (kerja[i].length > 8) {
      const [nm, v] = kerja[i].pop();
      const ada = kerja[i + 1].find(x => x[0] === nm);
      ada ? (ada[1] = +(ada[1] + v).toFixed(3)) : kerja[i + 1].push([nm, v]);
    }
  d.tenaga = d.perlu.tenaga.map(x => x.nm);
  d.alat = d.perlu.alat.map(x => x.nm);
  if (!d.alat.length) d.alat = ['Stamper kodok', 'Alat potong paving', 'Gerobak dorong']; // RAB swakelola ini tidak memuat alat
  d.bahan = d.perlu.bahan.map(({ nm, sat, butuh }) => ({ nm, sat, butuh: +butuh.toFixed(2) }));
  const harian = [];
  const n = hari.length;
  hari.forEach((h, i) => {
    kerja[i].forEach(([nm, v]) => harian.push([h.tgl, 'Pekerjaan', nm, v, lok(i)]));
    d.perlu.tenaga.forEach(t => {
      const rata = t.butuh / n;
      const jml = Math.round(rata * (i + 1)) - Math.round(rata * i);
      if (jml > 0) harian.push([h.tgl, 'Tenaga', t.nm, jml, 'Lokasi pekerjaan']);
    });
    // bahan datang dua kali, pada paruh pertama
    d.bahan.forEach((b, k) => {
      const a = k % 5,
        z = a + 7;
      const separuh = +(Math.ceil((b.butuh / 2) * 10) / 10).toFixed(2);
      if (i === a || i === z)
        harian.push([h.tgl, 'Bahan', b.nm, i === a ? separuh : +(b.butuh - separuh).toFixed(2) || separuh, 'Toko bahan', 'Gudang lokasi']);
    });
    d.alat.forEach((a, k) => (i + k) % 3 === 0 && harian.push([h.tgl, 'Alat', a, 1, 'Lokasi pekerjaan', 'Baik']));
    if (i === 8) harian.push([h.tgl, 'Kendala', 'Hujan', '13.30 - 15.30', 'Lokasi pekerjaan', 'Pekerjaan dihentikan sementara']);
    if (i === 12) harian.push([h.tgl, 'Kendala', 'Bahan terlambat', '08.00 - 10.00', 'Gudang lokasi', 'Pemasangan mundur 2 jam']);
  });
  const uang = { bahan: 0, upah: 0, alat: 0 };
  const jenis = { bahan: 'bahan', tenaga: 'upah', alat: 'alat' };
  const hs = Object.fromEntries(R.harga.map(h => [h.sk, h]));
  for (const h of Object.values(hs)) uang[jenis[h.jenis]] += h.need * (h.dipakai || 0);
  semua.forEach(it => (uang.bahan += it.vol * it.ppn));
  for (const k in uang) uang[k] = Math.round(uang[k] / 1000) * 1000;
  uang.lain = d.total - uang.bahan - uang.upah - uang.alat;
  uang.t1 = Math.round(d.total / 2000) * 1000;
  uang.t2 = d.total - uang.t1;
  d.contoh = {
    hari,
    harian,
    uang,
    tangani: [
      'Pekerjaan dilanjutkan hari berikutnya setelah lapisan sirtu kering',
      'Pengiriman berikutnya dijadwalkan sehari sebelum dipakai',
    ],
    kesimpulan:
      'Jalan paving dapat dipakai warga Dusun Contoh. Permukaan rata dan kanstin terpasang lurus. (Contoh kalimat, silakan diganti.)',
  };
  return { d, kosong };
}

module.exports = { contoh };
if (require.main === module) {
  const { d, kosong } = contoh();
  const out = process.argv[2] || 'Contoh_Laporan_Pelaksanaan.xlsx';
  const X = buildLaporan(d);
  X.wb.xlsx
    .writeFile(out)
    .then(() =>
      console.log('dibuat', out, 'total', d.total, 'baris harian', d.contoh.harian.length, 'harga rekaan:', kosong.join(', ') || '-'),
    );
}
