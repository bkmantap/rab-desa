'use strict';
// Tata letak formulir "Ukuran dan pilihan": isian dikelompokkan per bagian pekerjaan.
// - groups: urutan kelompok; isian pertama di kelompok pilihan Ya/Tidak berfungsi sebagai sakelar.
// - vis: isian yang hanya tampil bila sakelarnya aktif. g(k) memberi nilai isian saat ini (teks).
// Isian yang disembunyikan tetap dihitung dengan nilainya (bawaan atau terakhir diisi), jadi tidak ada yang hilang.
// test_all.js memastikan setiap isian spesifikasi muncul di tepat satu kelompok.

const ya = k => g => g(k) === 'Ya';
const dan =
  (...f) =>
  g =>
    f.every(x => x(g));

const LAYOUT = {
  drainase: {
    groups: [
      { t: 'Ukuran saluran', keys: ['L', 'lub', 'gal', 'slope'] },
      { t: 'Dinding pasangan batu', keys: ['td', 'bda', 'bdb'] },
      { t: 'Pondasi', keys: ['tp', 'pa', 'pb'] },
      { t: 'Dasar saluran', keys: ['dasar', 'tcor', 'tpas'] },
      { t: 'Plesteran dan acian dinding', keys: ['pls', 'tl'] },
      { t: 'Pipa PVC 2" (weep hole)', keys: ['pvc', 'jp'] },
      { t: 'Urugan sisi (sirtu)', keys: ['urg', 'ul', 'ut'] },
      { t: 'Cara kerja', keys: ['met', 'jb'] },
    ],
    vis: {
      tcor: g => g('dasar') !== 'Tanah (tanpa cor)',
      tpas: g => g('dasar') !== 'Tanah (tanpa cor)',
      tl: ya('pls'),
      jp: ya('pvc'),
      ul: ya('urg'),
      ut: ya('urg'),
    },
  },
  uditch: {
    groups: [
      { t: 'Ukuran saluran', keys: ['L', 'uk', 'tw', 'slope'] },
      { t: 'Lantai kerja dan pasir urug', keys: ['mutu', 'tlk', 'tps', 'met'] },
      { t: 'Tutup U-Ditch', keys: ['tutup', 'tipe'] },
      { t: 'Urugan sisi (sirtu)', keys: ['urg', 'ul', 'tu'] },
      { t: 'Cara kerja', keys: ['jb'] },
    ],
    vis: { tipe: ya('tutup'), ul: ya('urg'), tu: ya('urg') },
  },
  paving: {
    groups: [
      { t: 'Ukuran jalan', keys: ['L', 'Bj'] },
      { t: 'Paving block', keys: ['tebal', 'mutu', 'met'] },
      { t: 'Urugan sirtu di bawah paving', keys: ['urg', 'lur', 'tur'] },
      { t: 'Bahu jalan', keys: ['bahu', 'bh', 'th'] },
      { t: 'Kanstin', keys: ['sisi', 'kst', 'kup', 'kcs', 'mcor'] },
    ],
    vis: {
      lur: ya('urg'),
      tur: ya('urg'),
      bh: ya('bahu'),
      th: ya('bahu'),
      kst: g => g('sisi') !== 'Tidak ada',
      kup: g => g('sisi') !== 'Tidak ada' && g('kst') !== 'Cor setempat',
      kcs: g => g('sisi') !== 'Tidak ada' && g('kst') === 'Cor setempat',
      mcor: g => g('sisi') !== 'Tidak ada' && g('kst') === 'Cor setempat',
    },
  },
  cor: {
    groups: [
      { t: 'Ukuran jalan dan beton', keys: ['L', 'Bj', 'tbl', 'met', 'jdl'] },
      { t: 'Urugan sirtu', keys: ['urg', 'lur', 'tur'] },
      { t: 'Bahu jalan', keys: ['bahu', 'bh', 'th'] },
      { t: 'Wiremesh', keys: ['wm', 'wt', 'wb', 'wl', 'wb6', 'wb8'] },
      { t: 'Dudukan wiremesh', keys: ['dws', 'dwn', 'dwl', 'dwd'] },
      { t: 'Dowel (sambungan melintang)', keys: ['dow', 'dj', 'dd', 'dp', 'djd', 'dn'] },
      { t: 'Dudukan dowel (tatakan)', keys: ['tat', 'tn', 'tun', 'tul', 'tbj', 'tbp', 'tdd'] },
    ],
    vis: {
      lur: ya('urg'),
      tur: ya('urg'),
      bh: ya('bahu'),
      th: ya('bahu'),
      wt: ya('wm'),
      wb: ya('wm'),
      wl: ya('wm'),
      wb6: dan(ya('wm'), g => g('wt') === 'M6'),
      wb8: dan(ya('wm'), g => g('wt') !== 'M6'),
      dws: ya('wm'),
      dwn: dan(ya('wm'), ya('dws')),
      dwl: dan(ya('wm'), ya('dws')),
      dwd: dan(ya('wm'), ya('dws')),
      dj: ya('dow'),
      dd: ya('dow'),
      dp: ya('dow'),
      djd: ya('dow'),
      dn: ya('dow'),
      tat: ya('dow'),
      tn: dan(ya('dow'), ya('tat')),
      tun: dan(ya('dow'), ya('tat')),
      tul: dan(ya('dow'), ya('tat')),
      tbj: dan(ya('dow'), ya('tat')),
      tbp: dan(ya('dow'), ya('tat')),
      tdd: dan(ya('dow'), ya('tat')),
    },
  },
  tpt: {
    groups: [
      { t: 'Ukuran TPT', keys: ['L', 'td'] },
      { t: 'Dinding pasangan batu', keys: ['bda', 'bdb'] },
      { t: 'Pondasi', keys: ['bt', 'tp', 'pa', 'pb', 'tk'] },
      { t: 'Galian', keys: ['gal', 'rk'] },
      { t: 'Plesteran dan acian topi', keys: ['pls', 'tl'] },
      { t: 'Pipa drain PVC 2"', keys: ['pvc', 'jp', 'jbr'] },
      { t: 'Urugan belakang TPT', keys: ['urg', 'mat', 'lur', 'tur'] },
      { t: 'Cara kerja', keys: ['met', 'jb'] },
    ],
    vis: { tl: ya('pls'), jp: ya('pvc'), jbr: ya('pvc'), mat: ya('urg'), lur: ya('urg'), tur: ya('urg') },
  },
  box: {
    groups: [
      { t: 'Ukuran dan susunan box', keys: ['L', 'uk', 'sus', 'nb'] },
      { t: 'Tebal dan lantai kerja', keys: ['tw', 'mutu', 'tlk', 'tps', 'met'] },
      { t: 'Timbunan', keys: ['ls', 'cov'] },
      { t: 'Railing', keys: ['rail', 'rl'] },
      { t: 'Headwall', keys: ['hw', 'hwt', 'hwl', 'hwh'] },
      { t: 'Wingwall', keys: ['ww', 'wwl', 'wwa', 'wwb', 'wwt'] },
      { t: 'Stros (strauss pile)', keys: ['str', 'sd', 'sp', 'sj', 'sn'] },
    ],
    vis: {
      nb: g => g('sus') === 'Berjajar searah jalan',
      rl: ya('rail'),
      hwt: ya('hw'),
      hwl: ya('hw'),
      hwh: ya('hw'),
      wwl: ya('ww'),
      wwa: ya('ww'),
      wwb: ya('ww'),
      wwt: ya('ww'),
      sd: ya('str'),
      sp: ya('str'),
      sj: ya('str'),
      sn: ya('str'),
    },
  },
  jembatan: {
    groups: [
      { t: 'Ukuran jembatan', keys: ['Lb', 'Bj', 'tmp'] },
      { t: 'Pelat lantai', keys: ['tpl', 'conc', 'tul', 'rp'] },
      { t: 'Gelagar T', keys: ['gel', 'ng', 'bw', 'hg', 'rg'] },
      { t: 'Diafragma', keys: ['dia', 'nd', 'bd', 'hd', 'rdd'] },
      { t: 'Perletakan dan sandaran', keys: ['per', 'jbr', 'rail'] },
      { t: 'Abutment', keys: ['mat', 'met', 'Lab', 'tb', 'la', 'lb'] },
      { t: 'Pondasi dan galian', keys: ['tpn', 'pa', 'pb', 'gal', 'rk'] },
      { t: 'Wingwall', keys: ['ww', 'wwl', 'wwa', 'wwb', 'wwt'] },
      { t: 'Pipa weep hole PVC 2"', keys: ['pvc', 'jp'] },
      { t: 'Urugan belakang abutment (oprit)', keys: ['urg', 'lur', 'tur'] },
      { t: 'Stros (strauss pile)', keys: ['str', 'sd', 'sp', 'sj', 'sn'] },
    ],
    vis: {
      ng: ya('gel'),
      bw: ya('gel'),
      hg: ya('gel'),
      rg: ya('gel'),
      dia: ya('gel'),
      nd: dan(ya('gel'), ya('dia')),
      bd: dan(ya('gel'), ya('dia')),
      hd: dan(ya('gel'), ya('dia')),
      rdd: dan(ya('gel'), ya('dia')),
      jbr: dan(
        g => g('per') === 'Elastomer',
        g => g('gel') !== 'Ya',
      ),
      wwl: ya('ww'),
      wwa: ya('ww'),
      wwb: ya('ww'),
      wwt: ya('ww'),
      jp: ya('pvc'),
      lur: ya('urg'),
      tur: ya('urg'),
      sd: ya('str'),
      sp: ya('str'),
      sj: ya('str'),
      sn: ya('str'),
    },
  },
};

// Kelompok untuk jenis pekerjaan; isian yang belum terdaftar ditaruh di "Lainnya" agar tidak hilang.
function groupsFor(kind, inputs) {
  const L = LAYOUT[kind] || { groups: [], vis: {} };
  const known = new Set(L.groups.flatMap(g => g.keys));
  const have = new Set(inputs.map(i => i.k));
  const groups = L.groups.map(g => ({ t: g.t, keys: g.keys.filter(k => have.has(k)) })).filter(g => g.keys.length);
  const rest = inputs.map(i => i.k).filter(k => !known.has(k));
  if (rest.length) groups.push({ t: 'Lainnya', keys: rest });
  return { groups, vis: L.vis };
}

module.exports = { LAYOUT, groupsFor };
