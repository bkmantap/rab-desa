'use strict';
// Durasi pelaksanaan dalam minggu (tanpa ExcelJS; dipakai juga oleh halaman web).
const HARI_KERJA = 6, // hari kerja per minggu
  BAWAAN = 9; // minggu
const batasMinggu = n => Math.min(52, Math.max(1, Math.round(+n) || BAWAAN));
// durasi dari isian tersimpan. Proyek lama menyimpan hari kalender (jhari): dibagi 7, dibulatkan ke atas, jumlah kolomnya tetap sama.
function mingguDariIsian(d) {
  if (d.jminggu !== undefined && d.jminggu !== '') return batasMinggu(parseInt(d.jminggu, 10));
  const h = parseInt(d.jhari, 10);
  return batasMinggu(h > 0 ? Math.ceil(h / 7) : BAWAAN);
}
module.exports = { HARI_KERJA, batasMinggu, mingguDariIsian };
