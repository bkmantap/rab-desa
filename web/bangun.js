'use strict';
// Membangun workbook dari "keadaan" proyek (isian yang tersimpan) tanpa menyentuh halaman.
// Dipakai halaman CCO. Logikanya mengikuti prepare() di main.js (harga, PPN, langsir, standar harga).
const SD = require('../src/standar.js');
const { mingguDariIsian } = require('../src/durasi.js');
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
const DATA_N = 12;
const PAGU = 2;
const SH_HS = "'Harga Satuan'";
const MAXBAG = 5;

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
function parseRupiah(s) {
  const raw = String(s == null ? '' : s).replace(/Rp|\s/gi, '');
  if (/^\d+\.\d{1,2}$/.test(raw)) return parseFloat(raw);
  if (/^\d{1,3}(,\d{3}){2,}(\.\d+)?$/.test(raw)) return parseFloat(raw.replace(/,/g, '')); // gaya Inggris: 1,250,000
  const t = raw.replace(/[^\d,]/g, '').replace(',', '.');
  return t === '' ? NaN : parseFloat(t);
}
function optsOf(i) {
  if (i.opts) return i.opts;
  if (typeof i.list === 'string') return i.list.split(',');
  return null;
}
function getSpec(kind, AHm) {
  const S = SPECS[kind];
  if (typeof S === 'function') return S(AHm);
  return Object.assign({}, S, { inputs: S.inputs.map(i => Object.assign({}, i)) });
}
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
const cellOf = ref => {
  const m = /!\$?([A-Z]+)\$?(\d+)$/.exec(ref);
  return m[1] + m[2];
};

// Membaca keadaan dari isi berkas proyek (snap.data: kunci rab_* -> teks JSON).
function keadaanDari(snap) {
  const g = (k, d) => {
    try {
      return snap.data[k] === undefined ? d : JSON.parse(snap.data[k]);
    } catch (e) {
      return d;
    }
  };
  const data = g('rab_data', {});
  const kind0 = data.kind && NAMA[data.kind] ? data.kind : 'drainase';
  const bag = g('rab_bag', null);
  let parts;
  if (bag && Array.isArray(bag.parts) && bag.parts.length && bag.parts.every(p => NAMA[p.kind]))
    parts = bag.parts.slice(0, MAXBAG).map(p => ({ kind: p.kind, label: p.label || '', strs: Object.assign({}, p.strs || {}) }));
  else parts = [{ kind: kind0, label: '', strs: Object.assign({}, g('rab_' + kind0, {})) }];
  return {
    data,
    parts,
    HARGA: g('rab_harga', {}),
    PPN: g('rab_ppn', {}),
    SAMA: g('rab_sama', {}),
    LANG: g('rab_langsir', { g: 0, r: {} }),
    STDS: g('rab_stdwil', { wb: '', wu: '' }),
    LAP: g('rab_laporan', {}),
  };
}

// Membangun workbook. parts = [{kind, label, strs}] (boleh berbeda dari st.parts). Mengembalikan {errors} atau {X, ev, info}.
function bangun(E, A, st, parts, o = {}) {
  const errs = [];
  const info = parts.map((p, i) => {
    const spec = getSpec(p.kind, A.AHm);
    const e = [];
    const vals = valsFrom(spec, p.strs || {}, e);
    e.forEach(x => errs.push((parts.length > 1 ? 'Tipe ' + (i + 1) + ' - ' : '') + x));
    return { kind: p.kind, spec, vals, label: p.label || '', images: {} };
  });
  if (errs.length) return { errors: errs };
  if (o.canvas)
    info.forEach(p => {
      p.images = E.makeImages(p.kind, p.spec, p.vals, o.canvas, E.browserPng);
    });
  if (o.peta) info[0].images = Object.assign({}, info[0].images, { peta: o.peta });
  const d = st.data;
  const HARGA = Object.assign({}, st.HARGA),
    SAMA = Object.assign({}, st.SAMA),
    PPN = st.PPN,
    LANG = st.LANG || { g: 0, r: {} };
  const STD = A.STD;
  const X = E.build(info[0].spec, {
    AH: A.AHm,
    pages: A.PAGES,
    logo: o.canvas ? A.LOGO : null,
    test: false,
    images: info[0].images,
    parts: info.length > 1 ? info : null,
    jadwal: d.jadwal === 'Tidak' ? null : { minggu: mingguDariIsian(d), kebutuhan: d.kebutuhan !== 'Tidak' },
    cco: typeof o.cco === 'function' ? o.cco(info, o.canvas) : o.cco || null,
  });
  const mdp = X.ws.mdp;
  for (let i = 0; i < DATA_N; i++) {
    let v = d[String(i)];
    if (i === PAGU && o.pagu !== undefined) v = o.pagu;
    if (v !== undefined && v !== '') mdp.getCell('B' + (4 + i)).value = i === PAGU ? parseRupiah(v) || null : v;
  }
  mdp.getCell(cellOf(X.S.bul)).value = d.bul;
  mdp.getCell(cellOf(X.S.k3n)).value = parseRupiah(d.k3n) || 0;
  const ev = E.makeEvaluator(X.wb);
  const rows = Object.keys(X.hrow).map(k => {
    const r = X.hrow[k];
    const K = X.KEYS[k];
    const disp = String(ev.get(SH_HS + '!D' + r) || K.disp);
    const sk = K.jenis + '|' + disp.toLowerCase().replace(/\s+/g, ' ').trim();
    return { k, r, sk, disp, jenis: K.jenis, sat: ev.get(SH_HS + '!E' + r) || K.sat };
  });
  const hs = X.ws.hs;
  let iB = null,
    iU = null;
  if (STD) {
    const kec = d['5'] || '';
    const aB = SD.wilayahDari(STD.bahan, kec),
      aU = SD.wilayahDari(STD.upah, kec);
    const S = st.STDS || {};
    const pick = (v, a) => (v !== '' && v != null && !isNaN(+v) ? +v : a);
    iB = pick(S.wb, aB);
    iU = pick(S.wu, aU);
  }
  for (const h of rows) {
    const item = STD ? SD.cocok(STD, h.jenis, h.disp) : null;
    const std = item ? SD.hargaStandar(STD, item, h.sat, iB, iU) : null;
    if (std != null) hs.getCell('W' + h.r).value = std;
    if (SAMA[h.sk] && std != null) HARGA[h.sk] = std;
  }
  // harga semula (sebelum diganti) lalu penggantian harga satuan (opsional, dipakai CCO)
  const harga = rows.map(h => ({ sk: h.sk, disp: h.disp, sat: h.sat, jenis: h.jenis, asli: HARGA[h.sk] != null ? HARGA[h.sk] : null }));
  if (o.harga)
    for (const h of rows) {
      const v = o.harga[h.sk];
      if (v === undefined || v === null || String(v).trim() === '') continue;
      const n = parseRupiah(v);
      if (!isNaN(n) && n >= 0) HARGA[h.sk] = n;
    }
  for (const h of rows) {
    if (HARGA[h.sk] != null) hs.getCell('F' + h.r).value = HARGA[h.sk];
    if (PPN[h.sk]) hs.getCell('G' + h.r).value = PPN[h.sk];
  }
  for (const h of rows) {
    if (h.jenis !== 'bahan') continue;
    const x = (LANG.r || {})[h.sk] || {};
    const j = x.j != null && x.j !== '' ? x.j : LANG.g;
    hs.getCell('O' + h.r).value = j > 0 ? j : null;
    if (x.p > 0) hs.getCell('P' + h.r).value = x.p;
    if (x.q !== undefined) hs.getCell('Q' + h.r).value = x.q || null;
  }
  if (HARGA.ls != null) hs.getCell(cellOf(X.LS)).value = HARGA.ls;
  ev.reset();
  // kebutuhan tiap komponen dan harga yang benar-benar dipakai (untuk peringatan harga kosong di halaman CCO)
  const perK = Object.fromEntries(rows.map(h => [h.sk, h.k]));
  harga.forEach(h => {
    h.dipakai = HARGA[h.sk] != null ? HARGA[h.sk] : null;
    h.need = ((X.need || {})[perK[h.sk]] || []).reduce((a, ref) => a + (typeof ev.get(ref) === 'number' ? ev.get(ref) : 0), 0);
  });
  return { X, ev, info, harga };
}

module.exports = { SPECS, NAMA, getSpec, valsFrom, optsOf, parseNum, parseRupiah, keadaanDari, bangun };
