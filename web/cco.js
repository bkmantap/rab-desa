'use strict';
// Halaman CCO: membandingkan RAB awal (dari berkas proyek) dengan RAB setelah perubahan ukuran.
const { groupsFor } = require('../src/layout.js');
const PR = require('./proyek.js');
const B = require('./bangun.js');
const CC = require('../src/cco.js');
const { mingguDariIsian } = require('../src/durasi.js');
const { parseKoord, renderPeta } = require('./peta-render.js');

const $ = id => document.getElementById(id);
const el = (tag, props = {}, kids = []) => {
  const e = document.createElement(tag);
  Object.assign(e, props);
  for (const k of [].concat(kids)) if (k != null) e.append(k);
  return e;
};
const fmt = (n, d = 0) =>
  typeof n === 'number' && isFinite(n) ? n.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d }) : '-';
const fmtMax = (n, d = 3) => (typeof n === 'number' && isFinite(n) ? n.toLocaleString('id-ID', { maximumFractionDigits: d }) : '-');
const rp = n => 'Rp ' + fmt(n, 0);

let E = null,
  A = null,
  ST = null, // keadaan RAB awal
  CCS = [], // bagian untuk CCO (salinan yang diubah)
  AWAL = null; // { awal, info }
let timer = 0;
let HOV = {}; // penggantian harga: kunci harga -> teks
const KAM = new Map(); // kunci harga -> {disp, sat, asli}
let HSIG = '';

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

// ---------- pemuatan data ----------
async function muatData() {
  if (A) return;
  const V = window.__V ? '?v=' + window.__V : '';
  const d = await (await fetch('data.json' + V)).json();
  let STD = null;
  try {
    STD = await (await fetch('standar.json' + V)).json();
  } catch (e) {
    STD = null;
  }
  A = { AHm: d.ahsp, PAGES: d.pages, LOGO: d.logo, STD };
  E = await loadEngine();
}

function pagu() {
  return $('cPagu').value.trim();
}

function strAwal(inp, strs) {
  const v = strs[inp.k];
  if (v !== undefined) return String(v);
  if (inp.f) return '';
  return typeof inp.v === 'number' ? String(inp.v).replace('.', ',') : String(inp.v);
}
function sama(a, b) {
  const x = B.parseNum(a),
    y = B.parseNum(b);
  if (!isNaN(x) && !isNaN(y)) return Math.abs(x - y) < 1e-9;
  return String(a).trim() === String(b).trim();
}

// ---------- formulir ukuran ----------
function renderForm() {
  const box = $('formCco');
  box.innerHTML = '';
  CCS.forEach((p, pi) => {
    const spec = B.getSpec(p.kind, A.AHm);
    const L = groupsFor(p.kind, spec.inputs);
    const byKey = Object.fromEntries(spec.inputs.map(i => [i.k, i]));
    const awalStrs = ST.parts[pi].strs;
    const wrap = el('details', { className: 'bagcco', open: pi === 0 });
    const judul = (CCS.length > 1 ? 'Tipe ' + (pi + 1) + ': ' : '') + (p.label || B.NAMA[p.kind]);
    wrap.append(el('summary', {}, [judul, el('span', { className: 'cnt', id: 'cnt' + pi })]));
    const inner = el('div', { className: 'bagisi' });
    L.groups.forEach(gr => {
      const fs = el('fieldset', { className: 'grp' }, [el('legend', {}, gr.t)]);
      const grid = el('div', { className: 'grid' });
      gr.keys.forEach(k => {
        const inp = byKey[k];
        if (!inp) return;
        const unit = inp.unit && inp.unit !== '%' ? ' (' + inp.unit + ')' : inp.unit === '%' ? ' (desimal)' : '';
        const semula = strAwal(inp, awalStrs);
        const o = B.optsOf(inp);
        let c;
        if (o) {
          c = el('select');
          o.forEach(t => c.append(el('option', { value: t, textContent: t })));
          const cur = strAwal(inp, p.strs);
          c.value = cur;
          if (c.selectedIndex < 0) c.value = String(inp.v);
        } else {
          c = el('input', { type: 'text', inputMode: 'decimal', autocomplete: 'off' });
          c.value = strAwal(inp, p.strs);
          if (inp.f) c.placeholder = 'otomatis';
        }
        c.dataset.k = k;
        c.dataset.p = String(pi);
        c.id = 'cc_' + pi + '_' + k;
        const f = el('div', { className: 'field' }, [
          el('label', { htmlFor: c.id, textContent: inp.label + unit }),
          c,
          el('p', { className: 'hint semula', textContent: 'Semula: ' + (semula === '' ? 'otomatis' : semula) }),
        ]);
        f.dataset.fk = k;
        const tandai = () => {
          const ubah = !sama(c.value, semula);
          f.classList.toggle('diubah', ubah);
          c.classList.toggle('diubah', ubah);
        };
        const onChg = () => {
          const v = c.value.trim();
          CCS[pi].strs[k] = v;
          tandai();
          applyVis(wrap, L);
          hitungJumlah();
          jadwalkan();
        };
        c.addEventListener(o ? 'change' : 'input', onChg);
        tandai();
        grid.append(f);
      });
      fs.append(grid);
      inner.append(fs);
    });
    wrap.append(inner);
    wrap._L = L;
    box.append(wrap);
    applyVis(wrap, L);
  });
  hitungJumlah();
}
function applyVis(wrap, L) {
  const g = k => {
    const e = wrap.querySelector('[data-k="' + k + '"]');
    return e ? e.value.trim() : '';
  };
  wrap.querySelectorAll('[data-fk]').forEach(f => {
    const rule = L.vis[f.dataset.fk];
    f.hidden = rule ? !rule(g) : false;
  });
  wrap.querySelectorAll('fieldset').forEach(fs => {
    fs.hidden = ![...fs.querySelectorAll('[data-fk]')].some(f => !f.hidden);
  });
}
function hitungJumlah() {
  CCS.forEach((_, pi) => {
    const n = document.querySelectorAll('#formCco [data-p="' + pi + '"].diubah').length;
    const e = $('cnt' + pi);
    if (e) e.textContent = n ? n + ' ukuran diubah' : '';
  });
}

// ---------- perhitungan ----------
function hargaUbah() {
  const out = [];
  for (const sk of Object.keys(HOV)) {
    const n = B.parseRupiah(HOV[sk]);
    const k = KAM.get(sk);
    if (isNaN(n) || !k) continue;
    if (k.asli != null && Math.abs(k.asli - n) < 0.005) continue;
    out.push({ label: k.disp + (k.sat ? ' (' + k.sat + ')' : ''), awal: k.asli, cco: n });
  }
  return out;
}
const buatKanvas = (w, h) => el('canvas', { width: w, height: h });
const kePng = c => ({ base64: c.toDataURL('image/png').split(',')[1], width: c.width, height: c.height });
const ccoOpts = (info, canvas) => ({
  awal: AWAL.awal,
  ukuran: CC.bandingUkuran(AWAL.info, info),
  alasan: $('cAlasan').value.trim(),
  harga: hargaUbah(),
  gambar: canvas ? E.gambarCCO(canvas, kePng, AWAL.info, info.map(p => Object.assign({}, p, { label: p.label || B.NAMA[p.kind] })), CC.bandingUkuran) : [],
});
function hargaTabel(rows) {
  rows.forEach(h => KAM.set(h.sk, { disp: h.disp, sat: h.sat, asli: h.asli }));
  const urut = { bahan: 0, tenaga: 1, alat: 2 };
  const sorted = rows.slice().sort((a, b) => (urut[a.jenis] ?? 3) - (urut[b.jenis] ?? 3) || a.disp.localeCompare(b.disp, 'id'));
  const sig = sorted.map(h => h.sk).join('|');
  if (sig === HSIG) return;
  HSIG = sig;
  const tb = $('tblHarga').querySelector('tbody');
  tb.innerHTML = '';
  sorted.forEach(h => {
    const c = el('input', { type: 'text', inputMode: 'numeric', autocomplete: 'off', value: HOV[h.sk] || '', placeholder: 'tetap' });
    c.setAttribute('aria-label', 'Harga menjadi: ' + h.disp);
    const tr = el('tr', {}, [
      el('td', { textContent: h.disp }),
      el('td', { textContent: h.sat || '' }),
      el('td', { className: 'n', textContent: h.asli == null ? '-' : fmt(h.asli, 0) }),
      el('td', {}, [c]),
    ]);
    tr.dataset.cari = h.disp.toLowerCase();
    const tandai = () => {
      const v = c.value.trim();
      const n = B.parseRupiah(v);
      c.classList.toggle('diubah', v !== '' && !isNaN(n) && (h.asli == null || Math.abs(h.asli - n) > 0.005));
    };
    c.addEventListener('input', () => {
      const v = c.value.trim();
      if (v === '') delete HOV[h.sk];
      else HOV[h.sk] = v;
      tandai();
      hitungHarga();
      jadwalkan();
    });
    tandai();
    tb.append(tr);
  });
  cariHarga();
  hitungHarga();
}
function hitungHarga() {
  const n = document.querySelectorAll('#tblHarga input.diubah').length;
  $('cntHarga').textContent = n ? n + ' harga diubah' : '';
}
function cariHarga() {
  const q = $('cariHarga').value.trim().toLowerCase();
  $('tblHarga')
    .querySelectorAll('tbody tr')
    .forEach(tr => (tr.hidden = q !== '' && !tr.dataset.cari.includes(q)));
}
function isiBar(total, awal) {
  if (total == null) {
    $('barTotal').textContent = 'RAB CCO -';
    $('barHarga').textContent = 'Periksa isian';
    return;
  }
  const sel = total - awal;
  $('barTotal').textContent = 'RAB CCO ' + rp(total);
  $('barHarga').textContent = 'RAB awal ' + rp(awal) + ' \u00b7 selisih ' + (sel > 0 ? '+' : sel < 0 ? '-' : '') + rp(Math.abs(sel));
}
function jadwalkan() {
  clearTimeout(timer);
  setBusy(true);
  timer = setTimeout(hitung, 350);
}
function hitung() {
  if (!AWAL) return;
  const out = $('ringkasan');
  const st = $('ringStatus');
  st.textContent = '';
  st.className = 'status';
  const P = B.bangun(E, A, ST, CCS, {
    pagu: pagu(),
    harga: HOV,
    cco: ccoOpts,
  });
  if (P.errors) {
    isiBar(null);
    st.className = 'status err';
    st.textContent = 'Periksa isian: ' + P.errors.join(', ') + '.';
    out.innerHTML = '';
    GSIG = '';
    clearTimeout(timerG);
    $('gambarCco').innerHTML = '';
    return;
  }
  hargaTabel(P.harga);
  jadwalkanGambar(P.info);
  const M = P.X.META.cco;
  if (!M) {
    out.innerHTML = '<p class="hint">Sheet CCO tidak dapat dibuat untuk isian ini.</p>';
    return;
  }
  const g = c => P.ev.get('CCO!' + c);
  const nm = (c, r) => (typeof g(c + r) === 'number' ? g(c + r) : 0);
  const cekA = g('G' + M.rC),
    cekC = g('R' + M.rC);
  const tambah = nm('I', M.rJ),
    kurang = nm('K', M.rJ);
  const dl = el('dl', { className: 'tot' });
  const baris = (a, b, kuat) => {
    dl.append(el('dt', { textContent: a }), el('dd', { className: kuat ? 'strong' : '', textContent: b }));
  };
  baris('Pagu anggaran', rp(nm('R', M.rP)));
  baris('Total RAB awal (dibulatkan)', rp(nm('G', M.rB)));
  baris('Total RAB CCO (dibulatkan)', rp(nm('R', M.rB)), true);
  baris('Pekerjaan tambah', rp(tambah));
  baris('Pekerjaan kurang', rp(kurang));
  baris('Selisih CCO terhadap pagu', (nm('R', M.rS) > 0 ? '+' : '') + rp(nm('R', M.rS)));
  const selAC = nm('R', M.rB) - nm('G', M.rB);
  isiBar(nm('R', M.rB), nm('G', M.rB));
  const status = el('p', { className: 'okmsg', role: 'status' });
  status.textContent =
    'Selisih RAB awal dan RAB CCO: ' + (selAC > 0 ? 'naik ' : selAC < 0 ? 'turun ' : '') + rp(Math.abs(selAC)) + (selAC === 0 ? ' (tidak ada selisih).' : '.');
  // ukuran baru bisa memakai bahan yang belum pernah diberi harga (misalnya U-Ditch ukuran lain): jangan dihitung Rp 0 diam-diam
  const kosong = P.harga.filter(h => h.need > 0 && h.dipakai == null).map(h => h.disp);
  const hargaKosong = kosong.length
    ? el('p', {
        className: 'warn',
        role: 'alert',
        textContent:
          kosong.length + ' harga belum ada dan dihitung Rp 0: ' + kosong.join(', ') + '. Isi di kartu "Ubah harga satuan" supaya total CCO benar.',
      })
    : null;
  const pagu2 = cekC === 'MELEBIHI PAGU' ? el('p', { className: 'warn', role: 'alert', textContent: 'Perhatian: total RAB CCO melebihi pagu. Kurangi volume atau periksa kembali ukuran dan harga.' }) : null;
  // baris yang berubah
  const rows = [];
  for (let r = M.first; r <= M.last; r++) {
    const ja = nm('G', r),
      jc = nm('R', r),
      va = nm('C', r),
      vc = nm('N', r);
    if (Math.abs(jc - ja) > 0.005 || Math.abs(vc - va) > 1e-7) rows.push({ nama: String(g('B' + r) || ''), sat: String(g('D' + r) || ''), va, vc, sel: jc - ja });
  }
  const tb = el('table', { className: 'tbl' }, [
    el('thead', {}, [el('tr', {}, ['Pekerjaan', 'Sat.', 'Volume awal', 'Volume CCO', 'Selisih biaya (Rp)'].map(t => el('th', { textContent: t })))]),
  ]);
  const tbd = el('tbody');
  rows.forEach(x => {
    tbd.append(
      el('tr', {}, [
        el('td', { textContent: x.nama }),
        el('td', { textContent: x.sat }),
        el('td', { className: 'n', textContent: fmtMax(x.va, 3) }),
        el('td', { className: 'n', textContent: fmtMax(x.vc, 3) }),
        el('td', { className: 'n ' + (x.sel > 0 ? 'tmb' : 'krg'), textContent: (x.sel > 0 ? '+' : '') + fmt(x.sel, 0) }),
      ]),
    );
  });
  tb.append(tbd);
  out.innerHTML = '';
  out.append(dl, status);
  if (hargaKosong) out.append(hargaKosong);
  if (pagu2) out.append(pagu2);
  if (rows.length) out.append(el('h3', { textContent: 'Pekerjaan yang berubah' }), el('div', { className: 'scroll' }, [tb]));
  else out.append(el('p', { className: 'hint', textContent: 'Belum ada perubahan: ukuran sama dengan RAB awal.' }));
  setBusy(false);
}

// ---------- gambar perubahan ----------
let timerG = 0,
  GSIG = '';
function fotoKanvas(c, alt, judul, kelas) {
  const src = c.toDataURL('image/png');
  c.width = c.height = 1; // memori kanvas di HP terbatas
  return el('figure', { className: kelas || '' }, [judul ? el('figcaption', { textContent: judul }) : null, el('img', { src, alt })]);
}
function pasangan(p, nama) {
  return el('div', { className: 'pasang' }, [
    fotoKanvas(p.semula, nama + ', ' + p.judul.toLowerCase() + ' semula', 'Semula', 'semula'),
    fotoKanvas(p.menjadi, nama + ', ' + p.judul.toLowerCase() + ' menjadi', 'Menjadi', 'menjadi'),
  ]);
}
// gambar baru dibuat setelah pengguna berhenti mengetik, dan hanya bila ukurannya benar-benar berubah
function jadwalkanGambar(info) {
  const ubah = info.map((p, i) => CC.bandingUkuran([AWAL.info[i]], [p]));
  const sig = JSON.stringify(ubah);
  clearTimeout(timerG);
  if (sig === GSIG) return;
  timerG = setTimeout(() => {
    GSIG = sig;
    try {
      gambarPerubahan(info, ubah);
    } catch (e) {
      console.error(e);
      $('gambarCco').innerHTML = '<p class="warn">Gambar perubahan tidak dapat dibuat untuk isian ini.</p>';
    }
  }, 400);
}
function gambarPerubahan(info, ubah) {
  const box = $('gambarCco');
  box.innerHTML = '';
  if (!ubah.some(u => u.length)) {
    box.append(el('p', { className: 'hint', textContent: 'Belum ada ukuran yang berubah, jadi belum ada gambar perubahan.' }));
    return;
  }
  info.forEach((p, i) => {
    if (!ubah[i].length) return;
    const nama = (info.length > 1 ? 'Tipe ' + (i + 1) + ': ' : '') + (p.label || B.NAMA[p.kind]);
    const h = E.gambarPerubahan(buatKanvas, AWAL.info[i], p, ubah[i], ['melintang']);
    if (!h) return;
    const w = el('div', { className: 'gbagian' }, [info.length > 1 ? el('h3', { textContent: nama }) : null]);
    h.diagram.forEach(c => w.append(fotoKanvas(c, nama + ', perbandingan ukuran yang berubah: ' + ubah[i].map(u => u.label + ' dari ' + u.awal + ' menjadi ' + u.cco).join('; '))));
    if (h.tumpang) w.append(fotoKanvas(h.tumpang, nama + ', potongan melintang semula dan menjadi ditumpangkan', 'Potongan melintang, semula dan menjadi ditumpangkan'));
    h.pandang.forEach(x => w.append(pasangan(x, nama)));
    const b = el('button', { type: 'button', className: 'sec', textContent: 'Tampilkan potongan memanjang, denah, dan detail' });
    b.addEventListener('click', () => {
      const l = E.gambarPerubahan(buatKanvas, AWAL.info[i], p, ubah[i], ['memanjang', 'denah', 'detail']);
      b.remove();
      l.pandang.forEach(x => w.append(el('h3', { textContent: x.judul }), pasangan(x, nama)));
      const sama = l.sama.map(s => s.toLowerCase()).join(', ');
      if (sama) w.append(el('p', { className: 'hint', textContent: 'Tidak ada ukuran tertulis yang berubah pada: ' + sama + '.' }));
    });
    w.append(b);
    box.append(w);
  });
}

// ---------- sumber data ----------
async function mulai(snap) {
  const m = $('infoMuat');
  m.className = 'hint';
  m.textContent = 'Memuat mesin perhitungan...';
  try {
    await muatData();
    ST = B.keadaanDari(snap);
    CCS = ST.parts.map(p => ({ kind: p.kind, label: p.label, strs: Object.assign({}, p.strs) }));
    HOV = {};
    HSIG = '';
    GSIG = '';
    KAM.clear();
    $('cPagu').value = ST.data['2'] || '';
    $('cAlasan').value = '';
    $('lapMulai').value = ST.LAP.mulai || '';
    $('statusLaporan').textContent = '';
    const Pa = B.bangun(E, A, ST, ST.parts, { pagu: pagu() });
    if (Pa.errors) throw new Error('Isian RAB awal tidak terbaca: ' + Pa.errors.join(', '));
    AWAL = { awal: CC.ambilAwal(Pa.X, Pa.ev), info: Pa.info };
    Pa.harga.forEach(h => KAM.set(h.sk, { disp: h.disp, sat: h.sat, asli: h.asli }));
    const d = ST.data;
    const il = $('infoProyek');
    il.innerHTML = '';
    [
      ['Pekerjaan', d['0']],
      ['Lokasi', [d['4'], d['3'], d['5']].filter(Boolean).join(', ')],
      ['RAB awal (dibulatkan)', rp(AWAL.awal.total)],
    ].forEach(([a, b]) => il.append(el('dt', { textContent: a }), el('dd', { textContent: b || '-' })));
    il.hidden = false;
    m.className = 'okmsg';
    m.textContent = 'Data RAB awal terbaca (' + ST.parts.length + ' tipe).';
    $('isi').hidden = false;
    renderForm();
    hitung();
  } catch (e) {
    console.error(e);
    m.className = 'warn';
    m.textContent = 'Gagal: ' + e.message;
  }
}
function dariBerkas(file) {
  const m = $('infoMuat');
  const rd = new FileReader();
  rd.onerror = () => {
    m.className = 'warn';
    m.textContent = 'Berkas tidak dapat dibaca.';
  };
  rd.onload = () => {
    const r = PR.periksa(String(rd.result));
    if (!r.ok) {
      m.className = 'warn';
      m.textContent = r.pesan;
      return;
    }
    mulai(r.snap);
  };
  rd.readAsText(file);
}
function dariBrowser() {
  let snap;
  try {
    snap = PR.buat(localStorage, window.__V || '');
  } catch (e) {
    snap = null;
  }
  const m = $('infoMuat');
  if (!snap || !snap.data.rab_data) {
    m.className = 'warn';
    m.textContent = 'Belum ada isian RAB di browser ini. Susun RAB di halaman RAB lebih dulu, atau buka berkas proyek.';
    return;
  }
  mulai(snap);
}

// ---------- unduh ----------
function setBusy(b) {
  $('btnBuat').disabled = b;
  $('btnLaporan').disabled = b;
}
const namaJenis = () => (CCS.length > 1 ? 'Kegiatan_' + CCS.length + '_Tipe' : CCS[0].kind);
async function unduh(wb, nama) {
  const buf = await wb.xlsx.writeBuffer();
  const url = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  const a = el('a', { href: url, download: nama });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
// laporan harian, mingguan, bulanan, dan akhir dengan volume dan harga RAB CCO
async function buatLaporan() {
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
    const P = B.bangun(E, A, ST, CCS, { pagu: pagu(), harga: HOV, cco: ccoOpts });
    if (P.errors) throw new Error('Periksa isian: ' + P.errors.join(', ') + '.');
    const kosong = P.harga.filter(h => h.need > 0 && h.dipakai == null).map(h => h.disp);
    if (ST.HARGA.ls == null) kosong.push('Pengukuran dan pembersihan lokasi');
    // bobot dihitung dari harga, jadi laporan dari harga yang belum lengkap pasti salah
    if (kosong.length) throw new Error('harga belum ada untuk ' + kosong.join(', ') + '. Bobot pekerjaan dihitung dari harga, jadi lengkapi dulu harganya.');
    const minggu = mingguDariIsian(ST.data);
    const L = E.laporanDariRAB(P.X, P.ev, {
      data: ST.data,
      mulai,
      minggu,
      namaGrup: CCS.length > 1 ? 'PEKERJAAN KONSTRUKSI' : 'PEKERJAAN ' + B.NAMA[CCS[0].kind].toUpperCase(),
      logo: A.LOGO,
      cco: true,
    });
    const nama = 'Laporan_Pelaksanaan_CCO_' + namaJenis() + '.xlsx';
    await unduh(L.wb, nama);
    st.textContent = 'Selesai. File ' + nama + ' sudah diunduh, untuk durasi ' + minggu + ' minggu. Mulai dari sheet Petunjuk.';
  } catch (e) {
    st.className = 'status err';
    st.textContent = 'Gagal: ' + e.message;
    console.error(e);
  } finally {
    setBusy(false);
  }
}
async function buat() {
  const st = $('status');
  st.className = 'status';
  st.textContent = 'Menyusun file Excel...';
  setBusy(true);
  try {
    await new Promise(r => setTimeout(r, 30));
    const d = ST.data;
    const ka = parseKoord(d['10'] || ''),
      kb = parseKoord(d['11'] || '');
    let peta = null,
      petaMsg = '';
    if (ka || kb) {
      st.textContent = 'Mengambil peta dari OpenStreetMap...';
      try {
        peta = await renderPeta(ka || kb, ka && kb ? kb : null);
      } catch (e) {
        petaMsg = ' Peta tidak dapat diambil (periksa koneksi internet), jadi halaman Peta Lokasi dibiarkan kosong.';
      }
      st.textContent = 'Menyusun file Excel...';
    }
    const P = B.bangun(E, A, ST, CCS, {
      pagu: pagu(),
      canvas: buatKanvas,
      peta,
      harga: HOV,
      cco: ccoOpts,
    });
    if (P.errors) throw new Error('Periksa isian: ' + P.errors.join(', ') + '.');
    const nama = 'CCO_' + namaJenis() + '.xlsx';
    await unduh(P.X.wb, nama);
    st.textContent = 'Selesai. File ' + nama + ' sudah diunduh.' + petaMsg;
  } catch (e) {
    st.className = 'status err';
    st.textContent = 'Gagal: ' + e.message;
    console.error(e);
  } finally {
    setBusy(false);
  }
}

function start() {
  $('fileProyek').addEventListener('change', e => {
    const f = e.target.files && e.target.files[0];
    if (f) dariBerkas(f);
    e.target.value = '';
  });
  $('btnPakai').addEventListener('click', dariBrowser);
  $('cPagu').addEventListener('input', jadwalkan);
  $('cAlasan').addEventListener('input', jadwalkan);
  $('btnBuat').addEventListener('click', buat);
  $('btnLaporan').addEventListener('click', buatLaporan);
  $('cariHarga').addEventListener('input', cariHarga);
  $('btnHargaKembali').addEventListener('click', () => {
    HOV = {};
    HSIG = '';
    hitung();
  });
  $('btnKembali').addEventListener('click', () => {
    if (!ST) return;
    CCS = ST.parts.map(p => ({ kind: p.kind, label: p.label, strs: Object.assign({}, p.strs) }));
    renderForm();
    hitung();
  });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
else start();
