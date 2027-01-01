'use strict';
// Halaman web Aplikasi RAB Desa.
// Bundel ini kecil (formulir + spesifikasi). Mesin Excel (docs/engine.js) dimuat belakangan.

const { groupsFor } = require('../src/layout.js');
const { parseKoord, renderPeta } = require('./peta-render.js');
const LG = require('../src/langsir.js');
const SD = require('../src/standar.js');
const PR = require('./proyek.js');
const UI = require('./ui.js');
const { batasMinggu, mingguDariIsian } = require('../src/durasi.js');
const SPECS = {
  drainase: require('../src/specs/drainase.js'),
  uditch: require('../src/specs/uditch.js'),
  paving: require('../src/specs/paving.js'),
  cor: require('../src/specs/cor.js'),
  tpt: require('../src/specs/tpt.js'),
  box: require('../src/specs/box.js'),
  jembatan: require('../src/specs/jembatan.js'),
};
const NAMA = {
  drainase: 'Drainase Pasangan Batu Kali',
  uditch: 'Drainase U-Ditch',
  paving: 'Jalan Paving',
  cor: 'Jalan Cor Beton',
  tpt: 'TPT / Plengsengan Batu Kali',
  box: 'Jembatan Box Culvert',
  jembatan: 'Jembatan Cor Beton',
};
const FILE = {
  drainase: 'Drainase_Batu_Kali',
  uditch: 'Drainase_UDitch',
  paving: 'Jalan_Paving',
  cor: 'Jalan_Cor',
  tpt: 'TPT_Plengsengan',
  box: 'Jembatan_BoxCulvert',
  jembatan: 'Jembatan_CorBeton',
};
const DATA = [
  'Pekerjaan',
  'Sumber Dana',
  'Pagu Anggaran (Rp)',
  'Desa',
  'Lokasi Kegiatan (Dusun, RT, RW)',
  'Kecamatan',
  'Kabupaten',
  'Dibuat oleh (Pelaksana Kegiatan)',
  'Diperiksa (Koordinator PTPKD)',
  'Mengetahui (Kepala Desa)',
  'Koordinat Awal (lintang, bujur)',
  'Koordinat Akhir (lintang, bujur)',
];
const PAGU = 2;
const BULAT = ['Ribuan ke bawah', 'Ratusan ke bawah', 'Tanpa pembulatan'];
const SH_HS = "'Harga Satuan'";

const $ = id => document.getElementById(id);
const el = (tag, props = {}, kids = []) => {
  const e = document.createElement(tag);
  Object.assign(e, props);
  for (const k of [].concat(kids)) if (k != null) e.append(k);
  return e;
};
let PETA = null,
  WIL = {},
  AHm = null,
  PAGES = null,
  LOGO = null,
  ENGINE = null,
  STD = null,
  WILREF = null;

// ---------- penyimpanan lokal (aman bila browser menolak) ----------
const store = {
  get(k, d) {
    try {
      const v = localStorage.getItem(k);
      return v === null ? d : JSON.parse(v);
    } catch (e) {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {
      /* abaikan */
    }
  },
};
let LANG = store.get('rab_langsir', { g: 0, r: {} }); // { g: jarak semua bahan, r: { sk: {j, p, q} } }
let STDS = store.get('rab_stdwil', { wb: '', wu: '' }); // pilihan wilayah standar ('' = otomatis dari kecamatan)
let SAMA = store.get('rab_sama', {}); // { sk: true } baris yang harganya disamakan dengan standar
let HARGA = store.get('rab_harga', {}); // { "bahan|semen portland": 1250, ... , "ls": 200000 }
let PPN = store.get('rab_ppn', {}); // { "bahan|semen portland": "Ya" } hanya yang diubah pengguna

// ---------- angka format Indonesia ----------
// 1.250,5 -> 1250.5 ; 0,2 -> 0.2 ; 0.2 -> 0.2 ; 1.250 -> 1250 ; 1,250.5 -> 1250.5
function parseNum(s) {
  if (typeof s === 'number') return s;
  let t = String(s == null ? '' : s).replace(/\s|Rp/gi, '');
  if (t === '') return NaN;
  if (/^-?[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^-?\d+,\d+$/.test(t)) t = t.replace(',', '.');
  else if (/^-?[1-9]\d{0,2}(,\d{3})+(\.\d+)?$/.test(t)) t = t.replace(/,/g, '');
  else if (!/^-?(\d+\.?\d*|\.\d+)$/.test(t)) return NaN;
  return parseFloat(t);
}
// harga: titik selalu pemisah ribuan
function parseRupiah(s) {
  const raw = String(s == null ? '' : s).replace(/Rp|\s/gi, '');
  if (/^\d+\.\d{1,2}$/.test(raw)) return parseFloat(raw); // 12.5 = dua belas koma lima; 1.250 = seribu dua ratus lima puluh
  if (/^\d{1,3}(,\d{3}){2,}(\.\d+)?$/.test(raw)) return parseFloat(raw.replace(/,/g, '')); // gaya Inggris: 1,250,000
  const t = raw.replace(/[^\d,]/g, '').replace(',', '.');
  return t === '' ? NaN : parseFloat(t);
}
const fmt = (n, d = 0) =>
  typeof n === 'number' && isFinite(n) ? n.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d }) : '-';
const fmtMax = (n, d = 3) => (typeof n === 'number' && isFinite(n) ? n.toLocaleString('id-ID', { maximumFractionDigits: d }) : '-');
const rp = n => 'Rp ' + fmt(n, 0);
const showVal = v => (typeof v === 'number' ? fmtMax(v, 4) : v);

// ---------- spesifikasi ----------
function getSpec(kind) {
  const S = SPECS[kind];
  if (typeof S === 'function') return S(AHm);
  return Object.assign({}, S, { inputs: S.inputs.map(i => Object.assign({}, i)) });
}
function optsOf(i) {
  if (i.opts) return i.opts;
  if (typeof i.list === 'string') return i.list.split(',');
  return null;
}

// ---------- formulir ----------
function field(id, labelText, control, hintText, full) {
  const lab = el('label', { htmlFor: id, textContent: labelText });
  control.id = id;
  const kids = [lab, control];
  if (hintText) {
    const h = el('p', { className: 'hint', id: id + '_h', textContent: hintText });
    control.setAttribute('aria-describedby', id + '_h');
    kids.push(h);
  }
  return el('div', { className: 'field' + (full ? ' full' : '') }, kids);
}
function makeField(i, saved) {
  const unit = i.unit && i.unit !== '%' ? ' (' + i.unit + ')' : i.unit === '%' ? ' (angka desimal, 0,003 = 0,3%)' : '';
  const o = optsOf(i);
  let c;
  if (o) {
    c = el('select');
    o.forEach(t => c.append(el('option', { value: t, textContent: t })));
    c.value = String(saved[i.k] !== undefined ? saved[i.k] : i.v);
    // pilihan lama "Molen" sudah diganti "Semi mekanis (...)"
    if (
      c.value !== String(saved[i.k] !== undefined ? saved[i.k] : i.v) ||
      (saved[i.k] === 'Molen' && c.selectedIndex < 0) ||
      c.selectedIndex < 0
    ) {
      const alt = o.find(t => t.startsWith('Semi mekanis'));
      c.value = saved[i.k] === 'Molen' && alt ? alt : String(i.v);
    }
  } else {
    c = el('input', { type: 'text', inputMode: 'decimal', autocomplete: 'off' });
    if (i.f) {
      c.placeholder = 'otomatis';
      c.value = saved[i.k] || '';
    } else c.value = saved[i.k] !== undefined ? saved[i.k] : typeof i.v === 'number' ? String(i.v).replace('.', ',') : i.v;
  }
  c.dataset.k = i.k;
  if (i.unit && i.unit !== '%' && !o) c.dataset.sat = i.unit;
  const f = field('in_' + i.k, i.label + unit + (i.f ? ' - otomatis' : ''), c, i.note);
  f.dataset.fk = i.k;
  if (!o) {
    const rd = el('p', { className: 'read', id: 'in_' + i.k + '_r' });
    f.append(rd);
    c.addEventListener('input', () => {
      showRead(c, rd, i);
      applyVis(CUR_LAYOUT);
      schedule();
    });
    showRead(c, rd, i);
  } else
    c.addEventListener('change', () => {
      applyVis(CUR_LAYOUT);
      schedule();
    });
  return f;
}
let CUR_LAYOUT = null;
// ---------- ilustrasi di atas formulir ukuran ----------
let ILUS = { tab: 0, info: [], urls: [], sig: '' };
function updateIlus(kind) {
  try {
    const { spec, vals, errors } = collect(kind);
    if (errors.length) return;
    const sig = kind + JSON.stringify(vals);
    if (sig === ILUS.sig) return;
    const cc = (w, h) => el('canvas', { width: w, height: h });
    const im = ENGINE.makeImages(kind, spec, vals, cc, ENGINE.browserPng, { notasiOnly: true });
    ILUS.ctx = { kind, spec, vals };
    ILUS.sig = sig;
    ILUS.info = im.notasiInfo || [];
    ILUS.urls = (im.notasi || []).map(x => 'data:image/png;base64,' + x.base64);
    ILUS.n = Object.fromEntries(spec.inputs.filter(i => i.n).map(i => [i.k, i.n]));
    if (ILUS.tab >= ILUS.urls.length) ILUS.tab = 0;
    tampilIlus();
    // kode huruf di label isian, hanya bila huruf itu memang ada di salah satu gambar
    document.querySelectorAll('#formInput [data-fk]').forEach(f => {
      const n = ILUS.n[f.dataset.fk];
      const ada = n && ILUS.info.findIndex(x => x.kode.includes(n)) >= 0;
      f.dataset.n = ada ? n : '';
      const lab = f.querySelector('label');
      let b = lab.querySelector('.kode');
      if (ada) {
        if (!b) lab.append((b = el('b', { className: 'kode' })));
        b.textContent = n;
        b.title = 'Huruf ini tertulis di gambar';
      } else if (b) b.remove();
    });
  } catch (e) {
    console.error('ilustrasi', e);
  }
}
function tampilIlus() {
  const box = $('ilus');
  if (!ILUS.urls.length) {
    box.hidden = true;
    return;
  }
  box.hidden = false;
  const tabs = $('ilusTab');
  tabs.innerHTML = '';
  ILUS.info.forEach((x, i) => {
    const b = el('button', { type: 'button', textContent: x.judul, className: i === ILUS.tab ? 'on' : '' });
    b.setAttribute('aria-pressed', i === ILUS.tab ? 'true' : 'false');
    b.addEventListener('click', () => {
      ILUS.tab = i;
      tampilIlus();
    });
    tabs.append(b);
  });
  $('ilusImg').src = ILUS.urls[ILUS.tab];
  $('ilusImg').alt = 'Gambar ' + ILUS.info[ILUS.tab].judul + ' dengan huruf notasi ukuran';
}
function ilusFokus(e) {
  const f = e.target.closest && e.target.closest('[data-fk]');
  if (!f || !f.dataset.n || !ILUS.info.length || !ILUS.ctx) return;
  const n = f.dataset.n;
  if (!(ILUS.info[ILUS.tab] && ILUS.info[ILUS.tab].kode.includes(n))) {
    const i = ILUS.info.findIndex(x => x.kode.includes(n));
    if (i >= 0) ILUS.tab = i;
  }
  tampilIlus();
  // gambar dibuat ulang dengan ukuran yang sedang diisi menyala (kuning-oranye)
  try {
    const { kind, spec, vals } = ILUS.ctx;
    const cc = (w, h) => el('canvas', { width: w, height: h });
    const im = ENGINE.makeImages(kind, spec, vals, cc, ENGINE.browserPng, { notasiOnly: true, hl: n });
    const u = 'data:image/png;base64,' + im.notasi[ILUS.tab].base64;
    $('ilusImg').src = u;
    $('ilusImg').dataset.hl = n;
  } catch (err) {
    console.error('sorotan', err);
  }
}
function ilusLepas() {
  if ($('ilusImg').dataset.hl) {
    delete $('ilusImg').dataset.hl;
    if (ILUS.urls[ILUS.tab]) $('ilusImg').src = ILUS.urls[ILUS.tab];
  }
}
// tampilkan atau sembunyikan isian sesuai sakelarnya; kelompok yang kosong ikut disembunyikan
function applyVis(L) {
  if (!L) return;
  const g = k => {
    const e = document.querySelector('#formInput [data-k="' + k + '"]');
    return e ? e.value.trim() : '';
  };
  document.querySelectorAll('#formInput [data-fk]').forEach(f => {
    const rule = L.vis[f.dataset.fk];
    f.hidden = rule ? !rule(g) : false;
  });
  document.querySelectorAll('#formInput fieldset').forEach(fs => {
    const isi = [...fs.querySelectorAll('[data-fk]')].filter(f => !f.hidden).map(f => f.querySelector('[data-k]'));
    fs.hidden = !isi.length;
    if (!fs.ket) return;
    // ringkasan isi kelompok di bawah judulnya, supaya terbaca tanpa dibuka
    if (isi.some(c => c.classList.contains('bad'))) return fs.ket('Ada isian yang salah', true);
    const teks = isi.filter(c => c.value.trim() !== '').map(c => c.value.trim() + (c.dataset.sat ? ' ' + c.dataset.sat : ''));
    fs.ket(teks.slice(0, 3).join(', ') + (teks.length > 3 ? ', dan lainnya' : ''));
  });
}
function renderInputs(kind, saved) {
  const spec = getSpec(kind);
  saved = saved || {};
  const box = $('formInput');
  box.innerHTML = '';
  const byKey = Object.fromEntries(spec.inputs.map(i => [i.k, i]));
  const L = groupsFor(kind, spec.inputs);
  CUR_LAYOUT = L;
  L.groups.forEach((gr, n) => {
    const grid = el('div', { className: 'grid' });
    gr.keys.forEach(k => grid.append(makeField(byKey[k], saved)));
    box.append(UI.kelompok(gr.t, grid, n === 0));
  });
  applyVis(L);
}
function showRead(c, rd, i) {
  const v = c.value.trim();
  c.classList.remove('bad');
  rd.textContent = '';
  rd.className = 'read';
  if (v === '') return;
  const n = parseNum(v);
  if (isNaN(n)) {
    c.classList.add('bad');
    rd.className = 'read err';
    rd.textContent = 'Bukan angka. Contoh: 1.250 atau 0,25';
    return;
  }
  // titik bisa berarti ribuan atau desimal: tampilkan cara aplikasi membacanya
  if (v.includes('.')) rd.textContent = 'Terbaca: ' + fmtMax(n, 6) + (i.unit && i.unit !== '%' ? ' ' + i.unit : '');
  // nilai jauh di atas bawaan biasanya salah ketik (1.500 dimaksud 1,5), jadi beri peringatan lembut
  if (typeof i.v === 'number' && i.v > 0 && n > i.v * 50 && n >= 100) {
    rd.className = 'read warnr';
    rd.textContent =
      'Terbaca ' +
      fmtMax(n, 6) +
      (i.unit && i.unit !== '%' ? ' ' + i.unit : '') +
      ', jauh di atas biasanya (' +
      fmtMax(i.v, 6) +
      '). Maksud Anda ' +
      fmtMax(n / 1000, 6) +
      '? Tulis dengan koma, misalnya 1,5.';
  }
}
function renderData(kind) {
  const saved = store.get('rab_data', {});
  const box = $('formData');
  box.innerHTML = '';
  PETA = null;
  const LAIN = 'Lainnya (ketik sendiri)';
  const wil = {};
  WILREF = wil;
  const bikin = i => {
    const t = DATA[i];
    const c = el('input', { type: 'text' });
    c.dataset.d = i;
    c.value =
      i === 0
        ? NAMA[kind]
        : saved[i] !== undefined
          ? saved[i]
          : i === 1
            ? 'Bantuan Keuangan Khusus APBD (isi tahun)'
            : i === 6
              ? 'Gresik'
              : '';
    if (i === 0 && saved[0] && saved.kind === kind) c.value = saved[0];
    if (i === PAGU) {
      c.inputMode = 'numeric';
      c.addEventListener('input', schedule);
    }
    if ((i === 3 || i === 5) && Object.keys(WIL).length) {
      // Dropdown: pilihan atau "Lainnya" (ketik sendiri). Nilai tetap disimpan di input tersembunyi c.
      const s = el('select');
      const manual = el('input', { type: 'text', placeholder: i === 5 ? 'Nama kecamatan' : 'Nama desa', hidden: true });
      const isi = (list, cur) => {
        s.innerHTML = '';
        s.append(el('option', { value: '', textContent: i === 5 ? '— Pilih kecamatan —' : '— Pilih desa —' }));
        list.forEach(n => s.append(el('option', { value: n, textContent: n })));
        s.append(el('option', { value: '__lain', textContent: LAIN }));
        const ada = cur && list.includes(cur);
        s.value = ada ? cur : cur ? '__lain' : '';
        manual.hidden = s.value !== '__lain';
        manual.value = s.value === '__lain' ? cur : '';
        c.value = s.value === '__lain' ? manual.value : s.value;
      };
      wil[i] = { s, manual, c, isi };
      c.type = 'hidden';
      s.addEventListener('change', () => {
        manual.hidden = s.value !== '__lain';
        c.value = s.value === '__lain' ? manual.value : s.value;
        if (i === 5) {
          const k = c.value;
          wil[3].isi(WIL[k] || [], '');
          wil[3].c.value = '';
        }
        schedule();
      });
      manual.addEventListener('input', () => {
        c.value = manual.value;
        schedule();
      });
      const wrap = el('div', { className: 'wil' }, [s, manual, c]);
      wrap.id = 'dt_' + i + '_w';
      s.id = 'dt_' + i;
      const lab = el('label', { htmlFor: s.id, textContent: t });
      return el('div', { className: 'field' }, [lab, wrap]);
    }
    return field(
      'dt_' + i,
      t,
      c,
      i === 10 ? 'Contoh: -7.1650, 112.6500 (dipakai untuk peta lokasi di sheet Gambar)' : null,
      i === 0 || i === 1,
    );
  };
  const k3f = () => {
    const c = el('input', { type: 'text', inputMode: 'numeric', placeholder: 'kosong = otomatis (maksimal)' });
    c.dataset.k3 = '1';
    if (saved.k3n) c.value = saved.k3n;
    c.addEventListener('input', schedule);
    return field(
      'dt_k3',
      'Biaya K3 (Rp)',
      c,
      'Isi sendiri nilainya. Batas maksimal: 6% dari jumlah harga atau Rp 5.000.000, mana yang lebih kecil. Kosong = memakai batas maksimal.',
    );
  };
  const wadah = () => el('div', { className: 'grid' });
  const utama = wadah(),
    pejabat = wadah(),
    titik = wadah(),
    lain = wadah();
  [0, 1, 2, 5, 3, 4, 6].forEach(i => utama.append(bikin(i)));
  [7, 8, 9].forEach(i => pejabat.append(bikin(i)));
  [10, 11].forEach(i => titik.append(bikin(i)));
  lain.append(k3f());
  box.append(
    el('div', { className: 'card' }, utama),
    (KET.pejabat = UI.kelompok('Nama pejabat', pejabat, false)),
    (KET.titik = UI.kelompok('Koordinat lokasi', titik, false)),
    (KET.lain = UI.kelompok('Jadwal, K3, dan pembulatan', lain, false)),
  );
  // peta: pilih titik awal/akhir, pratinjau gambar yang akan masuk ke Excel
  const pw = el('div', { className: 'field full petawrap' });
  pw.innerHTML =
    '<p class="hint">Koordinat bisa diketik, atau ditandai di peta. Dipakai untuk halaman Peta Lokasi di sheet Gambar. Perlu internet.</p>' +
    '<div class="row"><button type="button" id="btnPeta" class="btn">Buka peta untuk menandai titik</button><button type="button" id="btnPrevPeta" class="btn">Pratinjau peta untuk Excel</button></div>' +
    '<div id="petaHost" hidden></div><div id="petaPrev" aria-live="polite"></div>';
  titik.append(pw);
  const kd = i => box.querySelector('[data-d="' + i + '"]');
  [10, 11].forEach(i =>
    kd(i).addEventListener('input', () => {
      if (PETA) PETA.sync(false);
    }),
  );
  $('btnPeta').addEventListener('click', async () => {
    const h = $('petaHost');
    if (!h.hidden) {
      h.hidden = true;
      $('btnPeta').textContent = 'Buka peta untuk menandai titik';
      return;
    }
    h.hidden = false;
    $('btnPeta').textContent = 'Tutup peta';
    try {
      if (!window.RABPeta) await muatPeta();
      if (!PETA)
        PETA = window.RABPeta.mount(h, {
          get: dv,
          set: (i, t) => {
            kd(i).value = t;
            schedule(false);
          },
        });
      else {
        PETA.invalidate();
        PETA.sync(true);
      }
    } catch (e) {
      h.hidden = true;
      $('btnPeta').textContent = 'Buka peta untuk menandai titik';
      $('petaPrev').textContent = 'Peta tidak dapat dimuat (periksa internet): ' + e.message;
    }
  });
  $('btnPrevPeta').addEventListener('click', async () => {
    const ka = parseKoord(dv(10)),
      kb = parseKoord(dv(11)),
      out = $('petaPrev');
    out.innerHTML = '';
    if (!ka && !kb) {
      out.textContent = 'Isi atau tandai koordinat dulu. Contoh: -7.1650, 112.6500';
      return;
    }
    out.textContent = 'Mengambil peta...';
    try {
      const r = await renderPeta(ka || kb, ka && kb ? kb : null);
      out.innerHTML = '';
      out.append(
        el('img', { src: 'data:image/png;base64,' + r.base64, alt: 'Pratinjau peta lokasi untuk sheet Gambar', className: 'petaprev' }),
      );
      out.append(el('p', { className: 'hint', textContent: 'Seperti inilah peta di halaman Peta Lokasi (zoom ' + r.zoom + ').' }));
    } catch (e) {
      out.textContent = 'Peta tidak dapat diambil (periksa internet): ' + e.message;
    }
  });
  if (wil[5]) {
    const kec = wil[5].c.value;
    wil[5].isi(Object.keys(WIL), kec);
    const kk = wil[5].c.value;
    wil[3].isi(WIL[kk] || [], wil[3].c.value);
  }
  const sel = el('select');
  BULAT.forEach(t => sel.append(el('option', { value: t, textContent: t })));
  sel.value = saved.bul && BULAT.includes(saved.bul) ? saved.bul : BULAT[0];
  sel.dataset.bul = '1';
  sel.addEventListener('change', schedule);
  lain.append(field('dt_bul', 'Pembulatan total biaya', sel, 'Baris DIBULATKAN di RAB, RAB Swakelola, dan Rekap.'));
  // jadwal pelaksanaan (sheet Jadwal: time schedule per minggu dan Kurva S)
  const jd = el('select');
  ['Ya', 'Tidak'].forEach(t => jd.append(el('option', { value: t, textContent: t })));
  jd.value = saved.jadwal === 'Tidak' ? 'Tidak' : 'Ya';
  jd.dataset.jadwal = '1';
  jd.addEventListener('change', schedule);
  lain.append(
    field(
      'dt_jadwal',
      'Buat sheet Jadwal (time schedule dan Kurva S)',
      jd,
      'Bobot diambil otomatis dari RAB. Minggu mulai dan selesai tiap pekerjaan bisa diubah di Excel (boleh berjalan bersamaan).',
    ),
  );
  const jh = el('input', { type: 'number', min: '1', max: '52', step: '1', inputMode: 'numeric', placeholder: '9' });
  jh.dataset.jminggu = '1';
  jh.value = String(mingguDariIsian(saved));
  jh.addEventListener('input', schedule);
  const kb = el('select');
  ['Ya', 'Tidak'].forEach(t => kb.append(el('option', { value: t, textContent: t })));
  kb.value = saved.kebutuhan === 'Tidak' ? 'Tidak' : 'Ya';
  kb.dataset.kebutuhan = '1';
  kb.addEventListener('change', schedule);
  lain.append(
    field(
      'dt_kebutuhan',
      'Buat jadwal kebutuhan tenaga, material, dan alat per minggu',
      kb,
      'Sheet tambahan "Jadwal Kebutuhan", dihitung dari RAB Swakelola dan sheet Jadwal. Hanya dibuat bila sheet Jadwal dibuat.',
    ),
  );
  lain.append(
    field(
      'dt_jminggu',
      'Durasi pelaksanaan (minggu)',
      jh,
      '1 minggu = 6 hari kerja. Jumlah kolom minggu di sheet Jadwal sama dengan angka ini, maksimal 52 minggu.',
    ),
  );
}
// keterangan singkat di bawah judul kelompok data kegiatan
const KET = {};
function ketData() {
  if (!KET.pejabat) return;
  const ada = i => dv(i).trim() !== '';
  const nama = [7, 8, 9].filter(ada).length;
  KET.pejabat.ket(nama === 3 ? 'Sudah terisi' : nama ? nama + ' dari 3 terisi' : 'Belum diisi');
  const ttk = [10, 11].filter(ada).length;
  KET.titik.ket(ttk === 2 ? 'Titik awal dan akhir terisi' : ttk ? 'Satu titik terisi' : 'Belum diisi, dipakai untuk peta di Excel');
  const k3 = document.querySelector('#formData [data-k3]').value.trim();
  const mg = document.querySelector('#formData [data-jminggu]').value.trim();
  KET.lain.ket((mg ? mg + ' minggu, ' : '') + 'K3 ' + (k3 ? 'diisi sendiri' : 'otomatis'));
}
// errors: daftar isian yang tidak valid (tidak melempar, agar ringkasan tetap jalan)
// nilai isian (teks) bagian yang sedang dibuka, dibaca dari formulir
function strsFromDom() {
  const save = {};
  document.querySelectorAll('#formInput [data-k]').forEach(c => {
    save[c.dataset.k] = c.value.trim();
  });
  return save;
}
// teks isian -> angka/pilihan sesuai spesifikasi; isian salah dikumpulkan di errors
// panjang, jarak (pembagi), dan ukuran lembar tidak boleh 0: hasilnya #DIV/0! atau volume kosong
const WAJIB_ISI = inp => ['L', 'Lb', 'Bj', 'wb', 'wl'].includes(inp.k) || /^Jarak /.test(inp.label);
function valsFrom(spec, strs, errors) {
  const vals = {};
  for (const inp of spec.inputs) {
    let v = String(strs[inp.k] === undefined ? '' : strs[inp.k]).trim();
    if (v === '') {
      if (inp.f) continue;
      v = inp.v;
    }
    const opts = optsOf(inp);
    if (typeof inp.v === 'number' || (inp.f && !opts)) {
      const n = parseNum(v);
      const salah = isNaN(n) ? ' (bukan angka)' : n < 0 ? ' (tidak boleh minus)' : n === 0 && WAJIB_ISI(inp) ? ' (harus lebih dari 0)' : '';
      if (salah) {
        errors.push(inp.label + salah);
        continue;
      }
      v = n;
    } else if (opts && typeof inp.v === 'number') v = parseFloat(v);
    inp.v = v;
    delete inp.f;
    vals[inp.k] = v;
  }
  return vals;
}
function collect(kind) {
  const spec = getSpec(kind);
  const errors = [];
  const save = strsFromDom();
  const vals = valsFrom(spec, save, errors);
  const data = {};
  document.querySelectorAll('#formData [data-d]').forEach(c => {
    data[c.dataset.d] = c.value;
  });
  const bul = document.querySelector('#formData [data-bul]').value;
  store.set('rab_' + kind, save);
  BAG.parts[BAG.active].kind = kind;
  BAG.parts[BAG.active].strs = save;
  bagSimpan();
  const k3n = document.querySelector('#formData [data-k3]').value.trim();
  const jadwal = document.querySelector('#formData [data-jadwal]').value;
  const jminggu = document.querySelector('#formData [data-jminggu]').value.trim();
  const kebutuhan = document.querySelector('#formData [data-kebutuhan]').value;
  store.set('rab_data', Object.assign({}, data, { kind, bul, k3n, jadwal, jminggu, kebutuhan }));
  return { spec, vals, data, bul, k3n, jadwal, jminggu, kebutuhan, errors };
}

// ---------- beberapa bagian (tipe) dalam satu kegiatan ----------
const MAXBAG = 5;
let BAG = { active: 0, parts: [{ kind: 'drainase', label: '', strs: {} }] };
function bagSimpan() {
  store.set('rab_bag', BAG);
}
function bagMuat(kindAwal) {
  const b = store.get('rab_bag', null);
  if (b && Array.isArray(b.parts) && b.parts.length && b.parts.every(p => NAMA[p.kind])) {
    BAG = { active: Math.min(b.active || 0, b.parts.length - 1), parts: b.parts.slice(0, MAXBAG) };
  } else BAG = { active: 0, parts: [{ kind: kindAwal, label: '', strs: store.get('rab_' + kindAwal, {}) }] };
}
const namaBagian = (p, i) => 'Tipe ' + (i + 1) + (p.label ? ': ' + p.label : ': ' + NAMA[p.kind]);
// nama pekerjaan otomatis dari jenis semua bagian (diganti hanya bila isinya masih nama otomatis)
let AUTONAMA = '';
function syncNama() {
  const f = document.querySelector('#formData [data-d="0"]');
  if (!f) return;
  const auto = [...new Set(BAG.parts.map(p => NAMA[p.kind]))].join(' dan ');
  if (!f.value.trim() || f.value === AUTONAMA || Object.values(NAMA).includes(f.value)) f.value = auto;
  AUTONAMA = auto;
}
function bagGambar() {
  const bar = $('bagBar');
  bar.innerHTML = '';
  BAG.parts.forEach((p, i) => {
    const b = el('button', { type: 'button', textContent: 'Tipe ' + (i + 1), className: i === BAG.active ? 'on' : '' });
    b.title = namaBagian(p, i);
    b.setAttribute('aria-pressed', i === BAG.active ? 'true' : 'false');
    b.addEventListener('click', () => bagPindah(i));
    bar.append(b);
  });
  if (BAG.parts.length < MAXBAG) {
    const t = el('button', { type: 'button', textContent: 'Tambah tipe' });
    t.addEventListener('click', bagTambah);
    bar.append(t);
  }
  if (BAG.parts.length > 1) {
    const h = el('button', { type: 'button', textContent: 'Hapus tipe ini' });
    h.addEventListener('click', bagHapus);
    bar.append(h);
  }
  $('bagLabel').value = BAG.parts[BAG.active].label || '';
  $('bagLabelRow').hidden = BAG.parts.length < 2;
  $('bagInfo').textContent =
    BAG.parts.length > 1
      ? 'Jenis dan ukuran diisi per tipe. Data kegiatan dan harga satuan dipakai bersama.'
      : 'Tambah tipe bila kegiatan ini terdiri dari beberapa pekerjaan, misalnya jalan cor dan drainase.';
  $('judulUkuran').textContent = BAG.parts.length > 1 ? 'Ukuran ' + namaBagian(BAG.parts[BAG.active], BAG.active) : 'Jenis dan ukuran';
}
function bagPindah(i) {
  BAG.parts[BAG.active].strs = strsFromDom();
  BAG.active = i;
  const p = BAG.parts[i];
  $('jenis').value = p.kind;
  renderInputs(p.kind, p.strs);
  bagGambar();
  bagSimpan();
  CURRENT = null;
  ILUS.sig = '';
  schedule(true);
}
function bagTambah() {
  if (BAG.parts.length >= MAXBAG) return;
  BAG.parts[BAG.active].strs = strsFromDom();
  BAG.parts.push({ kind: BAG.parts[BAG.active].kind, label: '', strs: {} });
  syncNama();
  bagPindah(BAG.parts.length - 1);
}
function bagHapus() {
  if (BAG.parts.length < 2) return;
  if (!confirm('Hapus ' + namaBagian(BAG.parts[BAG.active], BAG.active) + '? Ukuran yang sudah diisi di tipe ini ikut terhapus.')) return;
  BAG.parts.splice(BAG.active, 1);
  const i = Math.min(BAG.active, BAG.parts.length - 1);
  BAG.active = -1;
  syncNama();
  const p = BAG.parts[i];
  BAG.active = i;
  $('jenis').value = p.kind;
  renderInputs(p.kind, p.strs);
  bagGambar();
  bagSimpan();
  CURRENT = null;
  ILUS.sig = '';
  schedule(true);
}

// ---------- membangun workbook ----------
const cellOf = ref => {
  const m = /!\$?([A-Z]+)\$?(\d+)$/.exec(ref);
  return m[1] + m[2];
};

// ---------- Standar Harga Kabupaten ----------
const NAMA_WIL = ['Gresik Tengah', 'Gresik Selatan', 'Gresik Utara', 'Pulau Bawean'];
function wilStd() {
  if (!STD) return { iB: null, iU: null, aB: null, aU: null };
  const kec = WILREF && WILREF[5] ? WILREF[5].c.value : '';
  const aB = SD.wilayahDari(STD.bahan, kec),
    aU = SD.wilayahDari(STD.upah, kec);
  const pick = (v, a) => (v !== '' && v != null && !isNaN(+v) ? +v : a);
  return { iB: pick(STDS.wb, aB), iU: pick(STDS.wu, aU), aB, aU };
}
const STD_WARNA = {
  merah: 'Lebih mahal dari standar',
  kuning: 'Lebih murah dari standar (> 20%)',
  oranye: 'Jauh lebih murah dari standar (> 40%)',
};
function selisihTeks(st) {
  if (!st) return '';
  const p = st.pct * 100;
  return (p > 0 ? '+' : '') + p.toLocaleString('id-ID', { maximumFractionDigits: 1 }) + '%';
}
function prepare(kind, withImages, extra) {
  const { spec, vals, data, bul, k3n, jadwal, jminggu, kebutuhan, errors } = collect(kind);
  if (errors.length) return { errors };
  const E = ENGINE;
  const cc = (w, h) => el('canvas', { width: w, height: h });
  const images = withImages ? E.makeImages(kind, spec, vals, cc, E.browserPng) : {};
  if (withImages && extra && extra.peta) images.peta = extra.peta;
  let parts = null;
  if (BAG.parts.length > 1) {
    const errs = [];
    parts = BAG.parts.map((p, i) => {
      if (i === BAG.active) return { spec, vals, images, label: p.label || '' };
      const sp = getSpec(p.kind);
      const e = [];
      const v = valsFrom(sp, p.strs || {}, e);
      e.forEach(x => errs.push('Tipe ' + (i + 1) + ' - ' + x));
      return {
        spec: sp,
        vals: v,
        images: withImages && !e.length ? E.makeImages(p.kind, sp, v, cc, E.browserPng) : {},
        label: p.label || '',
      };
    });
    if (errs.length) return { errors: errs };
    if (withImages && images.peta) parts[0].images = Object.assign({}, parts[0].images, { peta: images.peta });
    else if (withImages && extra && extra.peta) parts[0].images.peta = extra.peta;
  }
  const X = E.build(parts ? parts[0].spec : spec, {
    AH: AHm,
    pages: PAGES,
    logo: withImages ? LOGO : null,
    test: false,
    images,
    parts,
    jadwal: jadwal === 'Tidak' ? null : { minggu: batasMinggu(jminggu), kebutuhan: kebutuhan !== 'Tidak' },
  });
  const mdp = X.ws.mdp;
  DATA.forEach((t, i) => {
    const v = data[i];
    if (v !== undefined && v !== '') mdp.getCell('B' + (4 + i)).value = i === PAGU ? parseRupiah(v) || null : v;
  });
  mdp.getCell(cellOf(X.S.bul)).value = bul;
  mdp.getCell(cellOf(X.S.k3n)).value = parseRupiah(k3n) || 0;
  const ev = E.makeEvaluator(X.wb);
  // daftar komponen harga (nama dihitung, karena sebagian nama bergantung ukuran yang dipilih)
  const rows = Object.keys(X.hrow).map(k => {
    const r = X.hrow[k];
    const K = X.KEYS[k];
    const disp = String(ev.get(SH_HS + '!D' + r) || K.disp);
    const sk = K.jenis + '|' + disp.toLowerCase().replace(/\s+/g, ' ').trim();
    return { k, r, sk, disp, jenis: K.jenis, sat: ev.get(SH_HS + '!E' + r) || K.sat, ppnDef: ev.get(SH_HS + '!G' + r), note: K.note };
  });
  const hs = X.ws.hs;
  const { iB, iU } = wilStd();
  for (const h of rows) {
    h.item = STD ? SD.cocok(STD, h.jenis, h.disp) : null;
    h.std = h.item ? SD.hargaStandar(STD, h.item, h.sat, iB, iU) : null;
    if (h.std != null) hs.getCell('W' + h.r).value = h.std;
    if (SAMA[h.sk] && h.std != null) HARGA[h.sk] = h.std;
    else if (SAMA[h.sk]) delete SAMA[h.sk];
  }
  for (const h of rows) {
    if (HARGA[h.sk] != null) hs.getCell('F' + h.r).value = HARGA[h.sk];
    if (PPN[h.sk]) hs.getCell('G' + h.r).value = PPN[h.sk];
  }
  for (const h of rows) {
    if (h.jenis !== 'bahan') continue;
    const o = (LANG.r || {})[h.sk] || {};
    const j = o.j != null && o.j !== '' ? o.j : LANG.g;
    hs.getCell('O' + h.r).value = j > 0 ? j : null;
    if (o.p > 0) hs.getCell('P' + h.r).value = o.p;
    if (o.q !== undefined) hs.getCell('Q' + h.r).value = o.q || null;
  }
  const lsCell = cellOf(X.LS);
  if (HARGA.ls != null) hs.getCell(lsCell).value = HARGA.ls;
  ev.reset();
  return { X, ev, rows, data, spec, k3n, jminggu };
}

// ---------- tabel harga satuan ----------
let CURRENT = null; // hasil prepare terakhir
// kebutuhan komponen = jumlah kolom "Dibulatkan" di RAB Swakelola
const needOf = (P, h) =>
  (P.X.need[h.k] || []).reduce((s, ref) => {
    const v = P.ev.get(ref);
    return s + (typeof v === 'number' ? v : 0);
  }, 0);
const fillNeed = P => {
  P.rows.forEach(h => {
    h.need = needOf(P, h);
  });
};
function renderHarga(P) {
  const box = $('hargaBody');
  box.innerHTML = '';
  const showAll = $('hargaSemua').checked;
  renderStdBox();
  const groups = ['tenaga', 'bahan', 'alat'];
  let hidden = 0;
  for (const jen of groups) {
    const list = P.rows.filter(h => h.jenis === jen);
    const vis = list.filter(h => showAll || h.need > 0);
    hidden += list.length - vis.length;
    if (!vis.length) continue;
    for (const h of vis) box.append(hargaRow(h));
  }
  box.append(hargaRow({ sk: 'ls', disp: 'Pengukuran dan pembersihan lokasi (lump sum)', sat: 'ls', need: 1, ppnDef: null }));
  hitungTab();
  renderLangsir(P);
  $('hargaInfo').textContent = hidden ? hidden + ' komponen tidak dipakai pekerjaan ini, jadi tidak ditampilkan.' : '';
}
// tab Tenaga, Bahan, Alat: jumlah harga yang masih kosong ikut tertulis
let TAB = 'tenaga';
function hitungTab() {
  $('tabelHarga').dataset.tab = TAB;
  document.querySelectorAll('#hargaTab button').forEach(b => {
    const n = document.querySelectorAll('#hargaBody tr.kosong[data-j="' + b.dataset.j + '"]').length;
    b.querySelector('small').textContent = n ? n + ' kosong' : 'Lengkap';
    b.setAttribute('aria-pressed', b.dataset.j === TAB ? 'true' : 'false');
  });
}
// ---------- langsir ----------
const LGC = {}; // sk -> {sel, out}
function simpanLang() {
  store.set('rab_langsir', LANG);
  schedule(false);
}
function renderLangsir(P) {
  const tb = $('lgBody');
  tb.innerHTML = '';
  Object.keys(LGC).forEach(k => delete LGC[k]);
  for (const h of P.rows.filter(x => x.jenis === 'bahan' && x.need > 0)) {
    const o = ((LANG.r = LANG.r || {})[h.sk] = LANG.r[h.sk] || {});
    const num = (key, ph) => {
      const i = el('input', { type: 'text', inputMode: 'numeric', placeholder: ph, autocomplete: 'off' });
      i.value = o[key] != null && o[key] !== '' ? o[key] : '';
      i.setAttribute('aria-label', (key === 'j' ? 'Jarak langsir ' : 'Berat per satuan ') + h.disp);
      i.addEventListener('input', () => {
        const n = parseRupiah(i.value);
        if (i.value.trim() === '' || isNaN(n)) delete o[key];
        else o[key] = n;
        simpanLang();
      });
      if (key === 'p') pin = i;
      return i;
    };
    let pin = null;
    const sel = el('select');
    sel.setAttribute('aria-label', 'Acuan berat isi ' + h.disp);
    const def = String(P.ev.get(SH_HS + '!Q' + h.r) || '');
    sel.append(el('option', { value: '', textContent: '(tanpa acuan)' }));
    LG.BERAT.forEach(b => sel.append(el('option', { value: b[0], textContent: b[0] })));
    sel.value = o.q !== undefined ? o.q : def;
    sel.addEventListener('change', () => {
      o.q = sel.value;
      simpanLang();
    });
    const out = el('td', { className: 'n' });
    LGC[h.sk] = {
      out,
      h,
      get pin() {
        return pin;
      },
    };
    const tr = el('tr', {}, [
      el('td', { textContent: h.disp }),
      el('td', { className: 'c', textContent: h.sat }),
      el('td', {}, num('j', LANG.g > 0 ? String(LANG.g) : '0')),
      el('td', {}, num('p', 'isi (kg)')),
      el('td', {}, sel),
      out,
    ]);
    ['Bahan', 'Satuan', 'Jarak (m)', 'Berat per satuan (kg)', 'Acuan berat isi', 'Langsir (Rp per satuan)'].forEach(
      (t, i) => (tr.children[i].dataset.l = t),
    );
    tb.append(tr);
  }
  tampilLangsir(P);
}
function tampilLangsir(P) {
  for (const sk of Object.keys(LGC)) {
    const { out, h, pin } = LGC[sk];
    const pv = P.ev.get(SH_HS + '!P' + h.r);
    if (pin) pin.placeholder = typeof pv === 'number' && pv > 0 ? 'otomatis ' + fmtMax(pv, 3) : 'isi (kg)';
    const t = P.ev.get(SH_HS + '!T' + h.r),
      v = P.ev.get(SH_HS + '!V' + h.r);
    out.textContent = '';
    if (typeof t === 'number' && t > 0) out.append(rp(t));
    if (v) out.append(el('div', { className: 'warn', textContent: String(v).replace(/^ISI/, 'Isi').replace(' di kolom P', '') }));
  }
}
function hargaRow(h) {
  const id = 'hg_' + h.sk.replace(/[^a-z0-9]/gi, '_');
  const inp = el('input', { type: 'text', inputMode: 'numeric', id, autocomplete: 'off', placeholder: 'isi harga' });
  inp.value = HARGA[h.sk] != null ? fmt(HARGA[h.sk], HARGA[h.sk] % 1 ? 2 : 0) : '';
  inp.setAttribute('aria-label', 'Harga ' + h.disp + ' per ' + h.sat);
  const tdStd = el('td', { className: 'n cstd', textContent: h.std != null ? fmt(h.std, h.std % 1 ? 2 : 0) : '-' });
  const tdSel = el('td', { className: 'n csel' });
  const cbS = el('input', { type: 'checkbox' });
  cbS.checked = !!SAMA[h.sk];
  cbS.disabled = h.std == null;
  cbS.setAttribute('aria-label', 'Samakan dengan Standar Harga Kabupaten: ' + h.disp);
  const tdS = el('td', { className: 'c csm' }, cbS);
  const tr = el('tr', { className: HARGA[h.sk] == null ? 'kosong' : '' }, []);
  tr.dataset.j = h.jenis || 'alat';
  const warna = () => {
    const st = h.std != null && HARGA[h.sk] != null ? SD.status(HARGA[h.sk], h.std) : null;
    tdSel.textContent = selisihTeks(st);
    tdSel.title = st && st.warna ? STD_WARNA[st.warna] : '';
    ['merah', 'kuning', 'oranye'].forEach(c => tr.classList.toggle('sd-' + c, !!st && st.warna === c));
    if (st && st.warna)
      tdSel.textContent += ' ' + { merah: 'di atas standar', kuning: 'di bawah standar', oranye: 'jauh di bawah standar' }[st.warna];
  };
  inp.addEventListener('input', () => {
    const n = parseRupiah(inp.value);
    if (inp.value.trim() === '') delete HARGA[h.sk];
    else if (!isNaN(n)) HARGA[h.sk] = n;
    if (SAMA[h.sk]) {
      delete SAMA[h.sk];
      cbS.checked = false;
      store.set('rab_sama', SAMA);
    }
    store.set('rab_harga', HARGA);
    warna();
    schedule(false);
  });
  inp.addEventListener('blur', () => {
    if (HARGA[h.sk] != null) inp.value = fmt(HARGA[h.sk], HARGA[h.sk] % 1 ? 2 : 0);
  });
  cbS.addEventListener('change', () => {
    if (cbS.checked && h.std != null) {
      SAMA[h.sk] = true;
      HARGA[h.sk] = h.std;
      inp.value = fmt(h.std, h.std % 1 ? 2 : 0);
      store.set('rab_harga', HARGA);
    } else delete SAMA[h.sk];
    store.set('rab_sama', SAMA);
    tr.classList.toggle('kosong', inp.value.trim() === '');
    warna();
    schedule(false);
  });
  let ppnCell = el('td', { className: 'c cp' }, '-');
  if (h.ppnDef) {
    const cb = el('input', { type: 'checkbox' });
    cb.checked = (PPN[h.sk] || h.ppnDef) === 'Ya';
    cb.setAttribute('aria-label', 'Kena PPN: ' + h.disp);
    cb.addEventListener('change', () => {
      const v = cb.checked ? 'Ya' : 'Tidak';
      if (v === h.ppnDef) delete PPN[h.sk];
      else PPN[h.sk] = v;
      store.set('rab_ppn', PPN);
      schedule(false);
    });
    ppnCell = el('td', { className: 'c cp' }, cb);
  }
  const lab = el('label', { htmlFor: id, textContent: h.disp });
  const tdK = el('td', { className: 'n ck', textContent: fmtMax(h.need, 3) });
  tdK.dataset.sat = h.sat;
  tr.append(
    el('td', { className: 'cn' }, lab),
    tdK,
    el('td', { className: 'cs', textContent: h.sat }),
    el('td', { className: 'ch' }, inp),
    ppnCell,
    tdStd,
    tdSel,
    tdS,
  );
  warna();
  return tr;
}
// kotak pilihan wilayah standar + tombol massal
function renderStdBox() {
  const box = $('stdBox');
  box.hidden = $('stdDet').hidden = !STD;
  if (!STD) return;
  const { aB, aU } = wilStd();
  const isi = (id, cur, auto) => {
    const s = $(id);
    s.innerHTML = '';
    s.append(
      el('option', {
        value: '',
        textContent:
          auto != null ? 'Otomatis dari kecamatan (' + NAMA_WIL[auto] + ')' : 'Otomatis dari kecamatan (kecamatan belum dipilih)',
      }),
    );
    NAMA_WIL.forEach((n, i) => s.append(el('option', { value: String(i), textContent: n })));
    s.value = cur === '' || cur == null ? '' : String(cur);
  };
  isi('wlB', STDS.wb, aB);
  isi('wlU', STDS.wu, aU);
}

// ---------- ringkasan ----------
const BUKA = {}; // bagian yang dibuka atau ditutup sendiri oleh pengguna
function renderRingkasan(P) {
  const { X, ev } = P;
  const M = X.META;
  const box = $('ringkasan');
  box.innerHTML = '';
  const isErr = ENGINE.isErr;
  const lengkap = P.rows.every(h => h.need <= 0 || HARGA[h.sk] != null) && HARGA.ls != null;
  const kosong = P.rows.filter(h => h.need > 0 && HARGA[h.sk] == null).length + (HARGA.ls == null ? 1 : 0);
  const g = a => {
    const v = ev.get(a);
    return typeof v === 'number' ? v : NaN;
  };
  const tot = g(M.total);
  const pagu = parseRupiah(P.data[PAGU]);
  // total dan pagu
  const atas = el('div', { className: 'card tumpuk' }, [
    el('div', { className: 'total' }, [
      el('span', { textContent: lengkap ? 'Total biaya' : 'Total sementara' }),
      el('b', { textContent: rp(tot) }),
    ]),
  ]);
  if (!lengkap)
    atas.append(
      el('p', {
        className: 'warn',
        textContent: kosong + ' harga satuan belum diisi dan dihitung Rp 0, jadi total ini masih lebih rendah dari sebenarnya.',
      }),
    );
  if (pagu > 0 && isFinite(tot)) {
    const sisa = pagu - tot,
      pct = (100 * tot) / pagu;
    const isi = el('i');
    isi.style.width = Math.min(100, pct) + '%';
    const teks = el('div', {}, [
      el('p', { className: 'hint', textContent: fmtMax(pct, 1) + '% dari pagu ' + rp(pagu) }),
      el('span', { className: 'meter' + (sisa < 0 ? ' lebih' : '') }, isi),
    ]);
    atas.append(teks);
    if (lengkap || sisa < 0)
      atas.append(
        el('p', {
          className: sisa < 0 ? 'warn' : 'okmsg',
          textContent: sisa < 0 ? 'Melebihi pagu sebesar ' + rp(-sisa) + '.' : 'Sisa pagu ' + rp(sisa) + '.',
        }),
      );
  }
  const k3in = parseRupiah(P.k3n),
    k3mx = Math.min(g(P.X.S.k3p) * g(M.jumlah), g(P.X.S.k3m));
  if (k3in > 0 && isFinite(k3mx) && k3in > k3mx + 0.5)
    atas.append(
      el('p', {
        className: 'warn',
        textContent: 'K3 yang diisi (' + rp(k3in) + ') melebihi batas maksimal ' + rp(k3mx) + '. Dihitung sebesar batas maksimal.',
      }),
    );
  box.append(atas);
  // pekerjaan
  const daftar = el('ul', { className: 'card daftar' });
  for (const it of M.items) {
    const j = ev.get(it.jumlah);
    if (!ev.get(it.vol) && !j) continue; // pilihan yang tidak dipakai
    daftar.append(
      el('li', {}, [
        el('span', {}, [it.nm, el('small', { textContent: fmtMax(ev.get(it.vol), 3) + ' ' + it.sat })]),
        el('b', { className: lengkap ? '' : 'sem', textContent: typeof j === 'number' ? rp(j) : '-' }),
      ]),
    );
  }
  box.append(daftar);
  // rincian biaya
  const dl = el('dl', { className: 'tot' });
  const add = (k, v, strong) => {
    dl.append(el('dt', { textContent: k }), el('dd', { className: strong ? 'strong' : '', textContent: rp(v) }));
  };
  add('Jumlah harga (termasuk pajak)', g(M.jumlah));
  add('di dalamnya PPN', g(M.ppn));
  add('K3', g(M.k3));
  add('Jumlah biaya', g(M.biaya));
  add(lengkap ? 'Dibulatkan' : 'Dibulatkan (sementara)', tot, true);
  const lipat = (kunci, judul, ket, isi, buka) => {
    const d = el('details', { className: 'card', open: BUKA[kunci] !== undefined ? BUKA[kunci] : buka }, [
      el('summary', {}, [el('span', {}, [el('b', { textContent: judul }), el('small', { textContent: ket })]), UI.ikon('down')]),
      el('div', { className: 'dalam' }, isi),
    ]);
    d.querySelector('summary').addEventListener('click', () => (BUKA[kunci] = !d.open));
    return d;
  };
  box.append(lipat('biaya', 'Rincian biaya', 'PPN, K3, dan pembulatan', dl, false));
  // cek spesifikasi
  const ul = el('ul', { className: 'cek' });
  let catatan = 0;
  for (const c of M.checks) {
    const v = ev.get(c.cell);
    const txt = isErr(v) ? v.code : String(v);
    const cls = txt === 'OK' ? 'ok' : c.lvl === 'amber' ? 'amb' : 'bad';
    if (cls !== 'ok') catatan++;
    ul.append(el('li', { className: cls, title: c.note }, [el('span', { className: 'badge', textContent: txt }), ' ' + c.label]));
  }
  box.append(lipat('cek', 'Cek spesifikasi', catatan ? catatan + ' perlu diperiksa' : 'Semua sesuai', ul, catatan > 0));
  const perlu = P.rows.filter(h => h.need > 0).length + 1;
  updateBar(perlu - kosong, perlu, tot, lengkap);
}
// bilah di bawah layar: kemajuan pengisian harga dan total, supaya hasil mengetik harga langsung terlihat
function updateBar(isi, perlu, total, lengkap) {
  $('barHarga').textContent = isi + ' dari ' + perlu + ' harga terisi';
  $('barFill').style.width = Math.round((100 * isi) / perlu) + '%';
  $('barTotal').textContent = isFinite(total) ? (lengkap ? 'Total ' : 'Sementara ') + rp(total) : 'Total -';
  $('hargaCount').textContent = lengkap
    ? 'Semua harga sudah terisi.'
    : isi + ' dari ' + perlu + ' harga sudah terisi. Yang kosong dihitung Rp 0.';
  $('bar').classList.toggle('done', lengkap);
}

// ---------- pembaruan ----------
let timer = null,
  structural = true;
function schedule(struct = true) {
  structural = structural || struct;
  clearTimeout(timer);
  timer = setTimeout(refresh, 350);
  ketData();
}
function refresh() {
  if (!ENGINE) return;
  const kind = $('jenis').value;
  const st = $('ringStatus');
  try {
    const P = prepare(kind, false);
    if (P.errors) {
      st.className = 'status err';
      st.textContent = 'Perbaiki isian: ' + P.errors.join(', ') + '.';
      $('barTotal').textContent = 'Ada isian salah';
      return;
    }
    st.textContent = '';
    st.className = 'status';
    fillNeed(P);
    // perubahan harga saja: jangan gambar ulang tabel harga agar kursor tidak hilang
    if (structural || !CURRENT || CURRENT.kind !== kind) renderHarga(P);
    else {
      document.querySelectorAll('#hargaBody tr').forEach(tr => {
        const i = tr.querySelector('input[type=text]');
        if (i) tr.classList.toggle('kosong', i.value.trim() === '');
      });
      hitungTab();
      tampilLangsir(P);
    }
    renderRingkasan(P);
    P.kind = kind;
    CURRENT = P;
    structural = false;
    updateIlus(kind);
  } catch (e) {
    st.className = 'status err';
    st.textContent = 'Ringkasan gagal dihitung: ' + e.message;
    console.error(e);
  }
}

// ---------- ekspor / impor harga (CSV, dibuka di Excel) ----------
function eksporHarga() {
  const lines = ['jenis;uraian;harga'];
  for (const [k, v] of Object.entries(HARGA)) {
    const [jen, ...rest] = k.split('|');
    lines.push(
      [k === 'ls' ? 'lain' : jen, k === 'ls' ? 'Pengukuran dan pembersihan lokasi' : rest.join('|'), String(v).replace('.', ',')]
        .map(x => '"' + String(x).replace(/"/g, '""') + '"')
        .join(';'),
    );
  }
  const blob = new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv' });
  const a = el('a', { href: URL.createObjectURL(blob), download: 'harga_satuan_rab_desa.csv' });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function imporHarga(file) {
  const rd = new FileReader();
  rd.onload = () => {
    const rows = String(rd.result).replace(/^﻿/, '').split(/\r?\n/).slice(1);
    let n = 0;
    for (const line of rows) {
      const cols = [];
      let cur = '',
        q = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (q) {
          if (ch === '"') {
            if (line[i + 1] === '"') {
              cur += '"';
              i++;
            } else q = false;
          } else cur += ch;
        } else if (ch === '"') q = true;
        else if (ch === ';' || (ch === ',' && !line.includes(';'))) {
          cols.push(cur);
          cur = '';
        } else cur += ch;
      }
      cols.push(cur);
      if (cols.length < 3) continue;
      const harga = parseRupiah(cols[2]);
      if (isNaN(harga)) continue;
      const key = cols[0] === 'lain' ? 'ls' : cols[0].toLowerCase() + '|' + cols[1].toLowerCase().replace(/\s+/g, ' ').trim();
      HARGA[key] = harga;
      n++;
    }
    store.set('rab_harga', HARGA);
    $('hargaInfo').textContent = n + ' harga diimpor.';
    schedule(true);
  };
  rd.readAsText(file);
}

// ---------- unduh ----------
function setBusy(b) {
  const off = b || !ENGINE;
  $('btnBuat').disabled = off;
  $('btnLaporan').disabled = off;
}
const dv = i => {
  const e = document.querySelector('#formData [data-d="' + i + '"]');
  return e ? e.value : '';
};
async function unduh(wb, nama) {
  const buf = await wb.xlsx.writeBuffer();
  const url = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  const a = el('a', { href: url, download: nama });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
// laporan harian, mingguan, bulanan, dan akhir dari RAB yang sedang dibuka
async function buatLaporan() {
  const kind = $('jenis').value;
  const st = $('statusLaporan');
  const mulai = $('lapMulai').value;
  st.className = 'status';
  if (!/^20\d\d-\d\d-\d\d$/.test(mulai)) {
    st.className = 'status err';
    st.textContent = 'Isi dulu tanggal mulai pekerjaan.';
    $('lapMulai').focus();
    return;
  }
  st.textContent = 'Menyusun file laporan...';
  setBusy(true);
  try {
    await new Promise(r => setTimeout(r, 30));
    const P = prepare(kind, false);
    if (P.errors) throw new Error('Periksa isian: ' + P.errors.join(', ') + '.');
    fillNeed(P);
    const kosong = P.rows.filter(h => h.need > 0 && HARGA[h.sk] == null).length + (HARGA.ls == null ? 1 : 0);
    // bobot dihitung dari harga, jadi laporan dari RAB yang belum lengkap pasti salah
    if (kosong)
      throw new Error(
        'masih ada ' + kosong + ' harga kosong di langkah Harga. Bobot pekerjaan dihitung dari harga, jadi lengkapi dulu harganya.',
      );
    const L = ENGINE.laporanDariRAB(P.X, P.ev, {
      data: P.data,
      mulai,
      minggu: batasMinggu(P.jminggu),
      namaGrup: BAG.parts.length > 1 ? 'PEKERJAAN KONSTRUKSI' : 'PEKERJAAN ' + NAMA[kind].toUpperCase(),
      logo: LOGO,
    });
    const nama = 'Laporan_Pelaksanaan_' + (BAG.parts.length > 1 ? 'Kegiatan_' + BAG.parts.length + '_Tipe' : FILE[kind]) + '.xlsx';
    await unduh(L.wb, nama);
    st.textContent =
      'Selesai. File ' + nama + ' sudah diunduh, untuk durasi ' + batasMinggu(P.jminggu) + ' minggu. Mulai dari sheet Petunjuk.';
  } catch (e) {
    st.className = 'status err';
    st.textContent = 'Gagal: ' + e.message;
    console.error(e);
  } finally {
    setBusy(false);
  }
}
async function buat() {
  const kind = $('jenis').value;
  const st = $('status');
  st.className = 'status';
  st.textContent = 'Menyusun file Excel...';
  setBusy(true);
  try {
    await new Promise(r => setTimeout(r, 30));
    const ka = parseKoord(dv(10)),
      kb = parseKoord(dv(11));
    let peta = null,
      petaMsg = '';
    if (ka || kb) {
      st.textContent = 'Mengambil peta dari OpenStreetMap...';
      try {
        peta = await renderPeta(ka || kb, ka && kb ? kb : null);
      } catch (e) {
        console.error(e);
        petaMsg = ' Peta tidak dapat diambil (periksa koneksi internet), jadi halaman Peta Lokasi di sheet Gambar dibiarkan kosong.';
      }
      st.textContent = 'Menyusun file Excel...';
    } else if (dv(10).trim() || dv(11).trim()) petaMsg = ' Koordinat tidak terbaca (contoh: -7.1650, 112.6500), jadi peta tidak dibuat.';
    else petaMsg = ' Koordinat belum diisi, jadi halaman Peta Lokasi di sheet Gambar kosong.';
    const P = prepare(kind, true, { peta });
    if (P.errors) throw new Error('Periksa isian: ' + P.errors.join(', ') + '.');
    await unduh(P.X.wb, 'RAB_' + (BAG.parts.length > 1 ? 'Kegiatan_' + BAG.parts.length + '_Tipe' : FILE[kind]) + '.xlsx');
    fillNeed(P);
    const kosong = P.rows.filter(h => h.need > 0 && HARGA[h.sk] == null).length + (HARGA.ls == null ? 1 : 0);
    st.textContent =
      'Selesai. File RAB_' +
      (BAG.parts.length > 1 ? 'Kegiatan_' + BAG.parts.length + '_Tipe' : FILE[kind]) +
      '.xlsx sudah diunduh.' +
      (kosong ? ' Masih ada harga kosong: lengkapi di sheet Harga Satuan.' : '') +
      petaMsg;
  } catch (e) {
    st.className = 'status err';
    st.textContent = 'Gagal: ' + e.message;
    console.error(e);
  } finally {
    setBusy(false);
  }
}

// ---------- mulai ----------
function muatPeta() {
  return new Promise((res, rej) => {
    const V = window.__V ? '?v=' + window.__V : '';
    document.head.append(el('link', { rel: 'stylesheet', href: 'peta.css' + V }));
    const sc = el('script', { src: 'peta.js' + V });
    sc.onload = res;
    sc.onerror = () => rej(new Error('peta.js tidak dapat dimuat'));
    document.body.append(sc);
  });
}
function loadEngine() {
  return new Promise((res, rej) => {
    if (window.RABEngine) return res(window.RABEngine);
    window.addEventListener('rab-engine-ready', () => res(window.RABEngine), { once: true });
    if (!document.querySelector('script[data-engine]')) {
      const s = el('script', { src: 'engine.js' + (window.__V ? '?v=' + window.__V : '') });
      s.dataset.engine = '1';
      s.onerror = () => rej(new Error('engine.js tidak dapat dimuat'));
      document.body.append(s);
    }
  });
}
async function start() {
  if (window.__started) return;
  window.__started = true;
  const V = window.__V ? '?v=' + window.__V : '';
  const d = await (await fetch('data.json' + V)).json();
  AHm = d.ahsp;
  PAGES = d.pages;
  LOGO = d.logo;
  WIL = d.wilayah || {};
  try {
    STD = await (await fetch('standar.json' + V)).json();
  } catch (e) {
    STD = null;
  }
  const sel = $('jenis');
  Object.keys(NAMA).forEach(k => sel.append(el('option', { value: k, textContent: NAMA[k] })));
  const saved = store.get('rab_data', {});
  bagMuat(saved.kind && NAMA[saved.kind] ? saved.kind : Object.keys(NAMA)[0]);
  sel.value = BAG.parts[BAG.active].kind;
  const show = () => {
    renderData(sel.value);
    renderInputs(sel.value, BAG.parts[BAG.active].strs);
    syncNama();
    bagGambar();
    CURRENT = null;
    schedule(true);
  };
  sel.addEventListener('change', () => {
    // ganti jenis pada tipe yang sedang dibuka: ukuran tipe ini kembali ke bawaan
    BAG.parts[BAG.active].kind = sel.value;
    BAG.parts[BAG.active].strs = {};
    renderInputs(sel.value, {});
    syncNama();
    bagGambar();
    bagSimpan();
    CURRENT = null;
    ILUS.sig = '';
    schedule(true);
  });
  $('bagLabel').addEventListener('input', () => {
    BAG.parts[BAG.active].label = $('bagLabel').value.trim();
    bagSimpan();
    schedule(true);
  });
  $('lgJarak').value = LANG.g > 0 ? LANG.g : '';
  $('lgJarak').addEventListener('input', () => {
    const n = parseRupiah($('lgJarak').value);
    LANG.g = isNaN(n) || n < 0 ? 0 : n;
    simpanLang();
    structural = true;
  });
  $('formInput').addEventListener('focusin', ilusFokus);
  $('formInput').addEventListener('focusout', ilusLepas);
  $('ilusBuka').addEventListener('click', () => {
    $('ilusBig').src = $('ilusImg').src;
    $('ilusDlg').showModal();
  });
  $('ilusTutup').addEventListener('click', () => $('ilusDlg').close());
  $('btnBuat').addEventListener('click', buat);
  $('btnLaporan').addEventListener('click', buatLaporan);
  $('lapMulai').value = store.get('rab_laporan', {}).mulai || '';
  $('lapMulai').addEventListener('change', () => store.set('rab_laporan', { mulai: $('lapMulai').value }));
  $('btnReset').addEventListener('click', () => {
    store.set('rab_' + sel.value, {});
    BAG.parts[BAG.active].strs = {};
    renderInputs(sel.value, {});
    CURRENT = null;
    schedule(true);
  });
  $('hargaSemua').addEventListener('change', () => schedule(true));
  for (const [id, key] of [
    ['wlB', 'wb'],
    ['wlU', 'wu'],
  ])
    $(id).addEventListener('change', () => {
      STDS[key] = $(id).value;
      store.set('rab_stdwil', STDS);
      schedule(true);
    });
  $('btnSama').addEventListener('click', () => {
    if (!CURRENT) return;
    let n = 0;
    for (const h of CURRENT.rows)
      if (h.std != null && (h.need > 0 || $('hargaSemua').checked)) {
        SAMA[h.sk] = true;
        HARGA[h.sk] = h.std;
        n++;
      }
    store.set('rab_sama', SAMA);
    store.set('rab_harga', HARGA);
    $('hargaInfo').textContent = n + ' harga disamakan dengan Standar Harga Kabupaten (baris yang tidak ada di standar tidak diubah).';
    schedule(true);
  });
  $('btnSamaLepas').addEventListener('click', () => {
    SAMA = {};
    store.set('rab_sama', SAMA);
    schedule(true);
  });
  $('btnEkspor').addEventListener('click', eksporHarga);
  $('btnSimpanProyek').addEventListener('click', () => {
    const info = $('infoProyek');
    try {
      collect($('jenis').value); // pastikan isian terakhir ikut tersimpan
    } catch (e) {
      /* isian belum lengkap: tetap simpan apa yang ada */
    }
    try {
      const snap = PR.buat(localStorage, window.__V);
      const blob = new Blob([JSON.stringify(snap)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = PR.namaBerkas(snap);
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        URL.revokeObjectURL(a.href);
        a.remove();
      }, 1000);
      info.textContent = 'Proyek disimpan ke berkas ' + a.download + '. Simpan berkas ini di tempat yang aman.';
    } catch (e) {
      info.textContent = 'Proyek gagal disimpan: ' + e.message;
    }
  });
  $('fileProyek').addEventListener('change', e => {
    const info = $('infoProyek');
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      const r = PR.periksa(String(rd.result));
      if (!r.ok) {
        info.textContent = r.pesan;
        return;
      }
      if (!confirm('Membuka proyek akan MENGGANTI semua isian dan harga yang sekarang tersimpan di browser ini. Lanjutkan?')) return;
      PR.pulihkan(localStorage, r.snap);
      info.textContent = 'Proyek dibuka. Memuat ulang halaman...';
      location.reload();
    };
    rd.onerror = () => {
      info.textContent = 'Berkas tidak bisa dibaca.';
    };
    rd.readAsText(f);
  });
  $('fileImpor').addEventListener('change', e => {
    if (e.target.files[0]) imporHarga(e.target.files[0]);
    e.target.value = '';
  });
  document.querySelectorAll('#hargaTab button').forEach(b =>
    b.addEventListener('click', () => {
      TAB = b.dataset.j;
      hitungTab();
    }),
  );
  hitungTab();
  show();
  UI.langkah({ nama: ['Data kegiatan', 'Jenis dan ukuran', 'Harga satuan', 'Ringkasan'], terakhir: 4, boleh: () => true });
  $('status').textContent = 'Memuat mesin Excel...';
  setBusy(true);
  ENGINE = await loadEngine();
  $('status').textContent = '';
  setBusy(false);
  window.__ready = true;
  refresh();
}
if (typeof document !== 'undefined')
  document.addEventListener('DOMContentLoaded', () => {
    start().catch(e => {
      $('status').className = 'status err';
      $('status').textContent = 'Gagal memuat: ' + e.message;
    });
  });
module.exports = { start, parseNum, parseRupiah };
