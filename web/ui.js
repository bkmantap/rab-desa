'use strict';
// Bagian tampilan yang dipakai bersama halaman RAB dan CCO: ikon, kelompok yang bisa dilipat, dan langkah.
const SVG = 'http://www.w3.org/2000/svg';
const V = typeof window !== 'undefined' && window.__V ? '?v=' + window.__V : '';
function ikon(nama) {
  const s = document.createElementNS(SVG, 'svg');
  s.setAttribute('class', 'ik');
  s.setAttribute('aria-hidden', 'true');
  const u = document.createElementNS(SVG, 'use');
  u.setAttribute('href', 'ikon.svg' + V + '#' + nama);
  s.append(u);
  return s;
}

// Kelompok isian: <fieldset><legend><button>judul + keterangan</button></legend>isi</fieldset>
function kelompok(judul, isi, terbuka) {
  const fs = document.createElement('fieldset');
  fs.className = 'card grp';
  const lg = document.createElement('legend');
  const b = document.createElement('button');
  b.type = 'button';
  const t = document.createElement('span');
  const nm = document.createElement('b');
  nm.textContent = judul;
  const sub = document.createElement('small');
  t.append(nm, sub);
  b.append(t, ikon('down'));
  const buka = ya => {
    fs.classList.toggle('tutup', !ya);
    b.setAttribute('aria-expanded', ya ? 'true' : 'false');
  };
  b.addEventListener('click', () => buka(fs.classList.contains('tutup')));
  lg.append(b);
  fs.append(lg, isi);
  buka(terbuka);
  fs.ket = (teks, salah) => {
    if (sub.textContent !== teks) sub.textContent = teks;
    sub.className = salah ? 'galat' : '';
    if (salah) buka(true);
  };
  return fs;
}

// Langkah: <section data-langkah="n"> ditampilkan bergantian. Tombol Kembali di HP ikut mundur satu langkah.
// o.nama: judul tombol per langkah, o.terakhir: langkah yang memakai tombol buat file, o.boleh(n): langkah n boleh dibuka
function langkah(o) {
  const $ = id => document.getElementById(id);
  const semua = [...document.querySelectorAll('[data-langkah]')];
  const maks = Math.max(...semua.map(s => +s.dataset.langkah));
  let kini = 0;
  const tampil = n => {
    if (!(n >= 1 && n <= maks) || !o.boleh(n)) n = 1;
    if (n === kini) return;
    kini = n;
    semua.forEach(s => (s.hidden = +s.dataset.langkah !== n));
    document.body.dataset.kini = n;
    document.querySelectorAll('#langkah [data-ke]').forEach(b => {
      if (+b.dataset.ke === n) b.setAttribute('aria-current', 'step');
      else b.removeAttribute('aria-current');
    });
    $('btnLanjut').hidden = n >= o.terakhir;
    $('btnBuat').hidden = n !== o.terakhir;
    if (n < o.terakhir) $('btnLanjut').setAttribute('aria-label', 'Lanjut ke ' + o.nama[n]);
    document.documentElement.scrollTop = 0;
    if (o.saat) o.saat(n);
  };
  const dariAlamat = () => +(/^#(\d)$/.exec(location.hash) || [0, 1])[1];
  const ke = n => {
    if (n === kini || !o.boleh(n)) return;
    try {
      history.pushState(null, '', location.pathname + location.search + '#' + n);
    } catch (e) {
      /* abaikan */
    }
    tampil(n);
    const h = document.querySelector('[data-langkah="' + n + '"] h1');
    if (h) h.focus({ preventScroll: true });
  };
  document.querySelectorAll('[data-ke]').forEach(b => b.addEventListener('click', () => ke(+b.dataset.ke)));
  $('btnLanjut').addEventListener('click', () => ke(kini + 1));
  window.addEventListener('popstate', () => tampil(dariAlamat()));
  tampil(dariAlamat());
  return { ke, kini: () => kini };
}
module.exports = { ikon, kelompok, langkah };
