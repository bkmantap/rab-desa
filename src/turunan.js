'use strict';
// Nilai isian "otomatis" (inp.f) dan hasil hitungan (spec.calcs) sebagai angka, tanpa membuat workbook.
// Dipakai gambar: isian yang dikosongkan pengguna (misalnya tinggi urugan = tinggi TPT) tetap punya nilai.
const { makeEvaluator, isErr } = require('./evaluate.js');

// d: { kunci: nilai } untuk isian yang sudah diisi. Mengembalikan salinan d yang dilengkapi isian otomatis dan hasil hitungan.
function lengkapi(spec, d) {
  const sel = {},
    cells = [];
  const tambah = (k, v) => {
    cells.push(v);
    sel[k] = 'A' + cells.length;
  };
  const calcs = (spec.calcs || []).filter(c => typeof c.expr === 'string' && (c.wrap === undefined || typeof c.wrap === 'string'));
  spec.inputs.forEach(i => tambah(i.k, null));
  calcs.forEach(c => tambah(c.k, null));
  const rep = s => s.replace(/\{(\w+)\}/g, (m, k) => sel[k] || '#');
  const pakai = (k, s) => {
    if (/\{(\w+)\}/.test(s) && [...s.matchAll(/\{(\w+)\}/g)].some(m => m[1] !== 'E' && !sel[m[1]])) return; // bergantung tabel AHSP
    cells[+sel[k].slice(1) - 1] = { formula: rep(s).replace(/^=/, '') };
  };
  spec.inputs.forEach(i => {
    const v = d[i.k];
    if (v !== undefined && v !== '') cells[+sel[i.k].slice(1) - 1] = v;
    else if (typeof i.f === 'string') pakai(i.k, i.f);
  });
  calcs.forEach(c => pakai(c.k, c.wrap ? c.wrap.replace(/\{E\}/g, c.expr) : c.expr));
  const ws = {
    name: 'S',
    rowCount: cells.length,
    findRow: r => ({ findCell: () => (r <= cells.length ? { value: cells[r - 1] } : null) }),
  };
  const ev = makeEvaluator({ eachSheet: f => f(ws) });
  const out = Object.assign({}, d);
  for (const k of Object.keys(sel)) {
    if (out[k] !== undefined && out[k] !== '') continue;
    const v = ev.get('S!' + sel[k]);
    if (v !== null && !isErr(v)) out[k] = v;
  }
  return out;
}
module.exports = { lengkapi };
