'use strict';
// Simpan dan buka proyek: seluruh isian aplikasi (kunci "rab_*" di penyimpanan browser) ditulis ke satu berkas JSON.
const AWAL = 'rab_';
const FORMAT = 1;
const MAKS = 5 * 1024 * 1024;

function kunciRab(st) {
  const ks = [];
  for (let i = 0; i < st.length; i++) {
    const k = st.key(i);
    if (typeof k === 'string' && k.indexOf(AWAL) === 0) ks.push(k);
  }
  return ks.sort();
}

function buat(st, versi, waktu) {
  const data = {};
  for (const k of kunciRab(st)) data[k] = st.getItem(k);
  return { app: 'rab-desa', format: FORMAT, versi: String(versi || ''), dibuat: (waktu || new Date()).toISOString(), data };
}

function namaBerkas(snap) {
  let nama = '';
  try {
    const d = JSON.parse(snap.data.rab_data || '{}');
    nama = String(d['0'] || '');
  } catch (e) {
    nama = '';
  }
  nama = nama
    .replace(/[^A-Za-z0-9 ._-]+/g, ' ')
    .trim()
    .replace(/\s+/g, '_')
    .slice(0, 40);
  const tgl = snap.dibuat.slice(0, 10);
  return 'Proyek_RAB_' + (nama ? nama + '_' : '') + tgl + '.rabdesa.json';
}

// Memeriksa isi berkas tanpa mengubah apa pun. Mengembalikan {ok, pesan, snap}.
function periksa(teks) {
  if (typeof teks !== 'string' || teks.length > MAKS) return { ok: false, pesan: 'Berkas terlalu besar atau tidak terbaca.' };
  let s;
  try {
    s = JSON.parse(teks);
  } catch (e) {
    return { ok: false, pesan: 'Berkas bukan berkas proyek yang sah (bukan JSON).' };
  }
  if (!s || s.app !== 'rab-desa' || typeof s.data !== 'object' || s.data === null || Array.isArray(s.data))
    return { ok: false, pesan: 'Ini bukan berkas proyek Aplikasi RAB Desa.' };
  if (s.format !== FORMAT) return { ok: false, pesan: 'Format berkas proyek tidak dikenal (format ' + s.format + ').' };
  for (const k of Object.keys(s.data)) {
    if (k.indexOf(AWAL) !== 0 || typeof s.data[k] !== 'string')
      return { ok: false, pesan: 'Isi berkas proyek tidak sah (kunci ' + k + ').' };
    try {
      JSON.parse(s.data[k]);
    } catch (e) {
      return { ok: false, pesan: 'Isi berkas proyek rusak (kunci ' + k + ').' };
    }
  }
  if (!Object.keys(s.data).length) return { ok: false, pesan: 'Berkas proyek kosong.' };
  return { ok: true, pesan: '', snap: s };
}

// Mengganti seluruh isian tersimpan dengan isi berkas. Isian lama dihapus lebih dulu agar tidak tercampur.
function pulihkan(st, snap) {
  for (const k of kunciRab(st)) st.removeItem(k);
  let n = 0;
  for (const k of Object.keys(snap.data)) {
    st.setItem(k, snap.data[k]);
    n++;
  }
  return n;
}

module.exports = { buat, namaBerkas, periksa, pulihkan, kunciRab };
