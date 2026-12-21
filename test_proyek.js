'use strict';
// Uji simpan dan buka proyek (web/proyek.js) dengan penyimpanan tiruan.
const PR = require('./web/proyek.js');
const mk = init => {
  const m = new Map(Object.entries(init || {}));
  return {
    get length() {
      return m.size;
    },
    key: i => [...m.keys()][i] ?? null,
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: k => m.delete(k),
    _m: m,
  };
};
let gagal = 0;
const cek = (nama, ok, extra) => {
  console.log((ok ? 'LULUS ' : 'GAGAL ') + nama + (extra ? ': ' + extra : ''));
  if (!ok) gagal++;
};
const asal = mk({
  rab_data: JSON.stringify({ 0: 'Drainase Dusun/Krajan #1', kind: 'drainase', jadwal: 'Ya', jhari: '75' }),
  rab_harga: JSON.stringify({ Pekerja: 175000 }),
  rab_bag: JSON.stringify({ active: 0, parts: [{ kind: 'drainase', strs: { L: '150' } }] }),
  lain: 'jangan ikut',
  rab_sama: '{}',
});
const snap = PR.buat(asal, '2.10.0', new Date('2026-12-21T03:00:00Z'));
cek('simpan hanya kunci rab_', Object.keys(snap.data).join() === 'rab_bag,rab_data,rab_harga,rab_sama' && !('lain' in snap.data));
cek('nama berkas aman', PR.namaBerkas(snap) === 'Proyek_RAB_Drainase_Dusun_Krajan_1_2026-12-21.rabdesa.json', PR.namaBerkas(snap));
const teks = JSON.stringify(snap);
const r = PR.periksa(teks);
cek('berkas sah diterima', r.ok);
const tujuan = mk({ rab_harga: '{"lama":1}', rab_lama: '{}', bukanrab: 'tetap' });
const n = PR.pulihkan(tujuan, r.snap);
cek(
  'buka: isi sama dengan asal, isian lama terhapus, kunci lain utuh',
  n === 4 &&
    !tujuan._m.has('rab_lama') &&
    tujuan.getItem('rab_harga') === asal.getItem('rab_harga') &&
    tujuan.getItem('bukanrab') === 'tetap' &&
    tujuan.getItem('rab_bag') === asal.getItem('rab_bag'),
);
for (const [nama, t] of [
  ['bukan JSON', 'halo'],
  ['aplikasi lain', JSON.stringify({ app: 'lain', format: 1, data: { rab_x: '1' } })],
  ['format baru', JSON.stringify({ app: 'rab-desa', format: 9, data: { rab_x: '1' } })],
  ['kunci asing', JSON.stringify({ app: 'rab-desa', format: 1, data: { evil: '1' } })],
  ['nilai bukan teks', JSON.stringify({ app: 'rab-desa', format: 1, data: { rab_x: 1 } })],
  ['nilai rusak', JSON.stringify({ app: 'rab-desa', format: 1, data: { rab_x: '{rusak' } })],
  ['kosong', JSON.stringify({ app: 'rab-desa', format: 1, data: {} })],
  ['terlalu besar', 'x'.repeat(6 * 1024 * 1024)],
]) {
  const st = mk({ rab_a: '1' });
  const p = PR.periksa(t);
  cek('tolak ' + nama + ', penyimpanan tak berubah', !p.ok && st.getItem('rab_a') === '1', p.pesan);
}
process.exit(gagal ? 1 : 0);
