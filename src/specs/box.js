'use strict';
const { norm } = require('../names.js');
module.exports = AH => {
  // analisa tambahan (bukan dari SE): komponen bahan dan upah dipecah agar kebutuhan dan harganya terlihat
  AH['CK-SEAL'] = {
    kode: 'CK-SEAL',
    judul: "1 m' sealant sambungan (bahan + pasang)",
    komponen: [
      { jenis: 'bahan', kode: null, uraian: 'Sealant sambungan', satuan: "m'", koef: 1 },
      { jenis: 'tenaga', kode: 'L.01', uraian: 'Pekerja', satuan: 'OH', koef: 0.05 },
    ],
  };
  const rows = [];
  for (let i = 1; i <= 8; i++) {
    const x = AH['8.3.1.' + i];
    const sz = x.judul.match(/Box Culvert (\d+x\d+)x100/)[1];
    const [w_, h_] = sz.split('x');
    const ten = x.komponen.filter(c => c.jenis === 'tenaga');
    const al = x.komponen.find(c => c.jenis === 'alat');
    rows.push([
      '8.3.1.' + i,
      '8.3.2.' + i,
      sz,
      +w_,
      +h_,
      ten[0].koef,
      ten[1].koef,
      ten[2].koef,
      ten[0].satuan,
      x.komponen.find(c => /^lantai kerja/i.test(c.uraian)).koef,
      x.komponen.find(c => /pasir/i.test(c.uraian)).koef,
      x.komponen.find(c => /^box/i.test(c.uraian)).koef,
      al.koef,
      al.uraian.replace(/\s+/g, ' '),
    ]);
  }
  const K_BX = 'bahan|box culvert terpilih',
    K_CR = 'alat|crane truck terpilih';
  const MN = '{met}="Manual"';
  return {
    kind: 'box',
    pekerjaan: 'Jembatan Box Culvert',
    bvTitle: 'BACKUP VOLUME - JEMBATAN BOX CULVERT',
    gbLabel: 'PANJANG BOX CULVERT',
    gbLenKey: 'L',
    detailTitle: 'DETAIL SAMBUNGAN BOX CULVERT',
    codes: [
      '1.3.1.2',
      '2.2.1.4.1',
      '2.2.1.4.2',
      '2.2.1.5.1',
      '1.2.1.1.1',
      '1.2.1.1.2',
      '1.2.1.1.4',
      '1.2.1.1.5',
      '1.2.1.1.6',
      '1.2.1.1.7',
      '1.3.2.2',
      '2.2.2.1.8',
      '2.2.2.1.9',
      '3.13.4',
      '2.2.2.3.6',
      '2.2.1.5.6',
      'CK-SEAL',
    ],
    unitCode: { '3.13.4': "m'", '2.2.2.3.6': "m'", 'CK-SEAL': "m'" },
    rename: [
      [/^pipa besi hitam 3/i, 'Pipa Besi Galvanis 3"'],
      [/^pipa besi hitam 1/i, 'Pipa Besi Galvanis 1"'],
    ],
    tables: [
      {
        id: 'BC',
        title:
          "TABEL KOEFISIEN BOX CULVERT PRACETAK (per 1 m', Lampiran VI Divisi 8.3.1 lantai kerja 10 MPa dan 8.3.2 lantai kerja 7,5 MPa)",
        headers: [
          'Kode (LK 10 MPa)',
          'Kode (LK 7,5 MPa)',
          'Ukuran (cm)',
          'Lebar dalam (cm)',
          'Tinggi dalam (cm)',
          'Pekerja',
          'Tukang batu/tembok',
          'Mandor',
          'Satuan tenaga',
          "Lantai kerja (m3/m')",
          "Urukan pasir (m3/m')",
          "Box culvert (buah/m')",
          "Crane (jam/m')",
          'Jenis crane',
        ],
        rows,
        blue: [5, 6, 7, 9, 10, 11, 12],
      },
    ],
    extraKeys: [
      {
        key: K_BX,
        jenis: 'bahan',
        disp: X => `="Box Culvert "&${X.rep('{uk}')}&"x100 cm"`,
        sat: 'buah',
        note: 'Harga per buah (segmen 1 m) untuk ukuran yang dipilih.',
      },
      {
        key: K_CR,
        jenis: 'alat',
        disp: X => `="Crane truck sesuai ukuran: "&INDEX(${X.T.BC.ref('N')},${X.rep('{idx_u}')})`,
        sat: 'jam',
        note: 'Harga sewa per jam untuk crane sesuai ukuran box (3 ton atau 10 ton).',
      },
    ],
    ppnDefault: ['semen', 'kaso', 'paku', 'pipa besi', 'cat', 'kawat', 'box culvert', 'sealant', 'stros'],
    testPrice: n => {
      const G = [
        ['kepala tukang', 135000],
        ['pekerja', 110000],
        ['tukang', 135000],
        ['mandor', 135000],
        ['batu belah', 235000],
        ['pasir pasang', 300000],
        ['pasir urug', 220000],
        ['sirtu', 250000],
        ['pasir beton', 330000],
        ['kerikil', 380000],
        ['agregat', 380000],
        ['semen', 1250],
        ['air', 40],
        ['box culvert terpilih', 1200000],
        ['crane truck terpilih', 250000],
        ['sealant', 85000],
        ['stang bor', 25000],
        ['auger', 25000],
        ['pipa besi galvanis 3', 80000],
        ['pipa besi galvanis 1', 30000],
        ['cat', 90000],
        ['kawat las', 30000],
        ['molen', 150000],
        ['tanah', 60000],
      ];
      for (const [s, p] of G) if (n.includes(s)) return p;
      return null;
    },
    inputs: [
      {
        k: 'L',
        label: 'Panjang box culvert (searah aliran)',
        v: 8,
        unit: 'm',
        n: 'L',
        note: 'Tiap segmen pracetak 1,00 m. Pada susunan "berjajar searah jalan", isi panjang = lebar jembatan (maks. 6 m).',
      },
      {
        k: 'sus',
        label: 'Susunan box',
        v: 'Searah aliran',
        list: 'Searah aliran,Berjajar searah jalan',
        note: 'Searah aliran: satu lajur (gorong-gorong). Berjajar searah jalan: beberapa sel sejajar di bawah dek (seperti gambar spek).',
      },
      {
        k: 'nb',
        label: 'Jumlah box berjajar (susunan searah jalan)',
        v: 2,
        unit: 'buah',
        n: 'Nb',
        note: 'Dipakai hanya bila susunan = berjajar searah jalan.',
      },
      {
        k: 'uk',
        label: 'Ukuran box culvert (lebar x tinggi dalam, cm)',
        v: '100x100',
        opts: rows.map(r => r[2]),
        list: X => X.T.BC.ref('C'),
        note: 'Pilih dari daftar (40x40 sampai 300x300).',
      },
      {
        k: 'mutu',
        label: 'Mutu lantai kerja',
        v: '10 MPa',
        list: '10 MPa,7.5 MPa',
        note: 'Lantai kerja dan pasir urug (bedding) sudah dalam AHSP box culvert.',
      },
      {
        k: 'tw',
        label: 'Tebal dinding / pelat box',
        v: 0.2,
        unit: 'm',
        n: 'Tw',
        note: 'Spek: minimal 200 mm (pelat atas >= 230 mm dan pelat bawah >= 250 mm untuk bentang > 2,5 m). Isi sesuai brosur produk.',
      },
      {
        k: 'tlk',
        label: 'Tebal lantai kerja',
        v: 0.05,
        unit: 'm',
        n: 'Tlk',
        note: 'Acuan AHSP SE: 5 cm. Koefisien AHSP diskalakan menurut tebal yang diisi.',
      },
      { k: 'tps', label: 'Tebal bedding pasir urug', v: 0.1, unit: 'm', n: 'Tps', note: 'Acuan AHSP SE: 10 cm. Spek: 100-150 mm.' },
      {
        k: 'met',
        label: 'Metode beton lantai kerja',
        v: 'Manual',
        list: 'Manual,Semi mekanis (molen)',
        note: 'Manual / Semi mekanis (molen). Galian dan timbunan manual.',
      },
      { k: 'ls', label: 'Lebar timbunan samping (tiap sisi)', v: 0.5, unit: 'm', n: 'Bs', note: 'Juga menentukan lebar galian.' },
      {
        k: 'cov',
        label: 'Tebal timbunan di atas box',
        v: 0,
        unit: 'm',
        n: 'Tt',
        note: 'Bawaan 0 (jembatan). Isi bila ada timbunan di atas box (gorong-gorong). Sirtu dipadatkan (AHSP 1.3.2.2).',
      },
      {
        k: 'rail',
        label: 'Pakai railing',
        v: 'Tidak',
        list: 'Ya,Tidak',
        note: 'Opsional. AHSP 3.13.4 (railing besi pengaman tinggi 1,2 m).',
      },
      { k: 'rl', label: 'Panjang railing', f: '=2*{nbe}*{Bo}', unit: 'm', note: 'Bawaan = 2 sisi x lebar luar box. Boleh diganti angka.' },
      {
        k: 'hw',
        label: 'Pakai headwall',
        v: 'Ya',
        list: 'Ya,Tidak',
        note: 'Spek BKK 5.4: wajib di kedua ujung. Pasangan batu belah 1 PC : 5 Ps.',
      },
      { k: 'hwt', label: 'Tebal headwall', v: 0.3, unit: 'm', n: 'Th' },
      { k: 'hwl', label: 'Lebar headwall', f: '={Bg}', unit: 'm', note: 'Bawaan = lebar galian.' },
      { k: 'hwh', label: 'Tinggi headwall', f: '={Ho}+{cov}', unit: 'm', note: 'Bawaan = tinggi luar box + tebal timbunan atas.' },
      { k: 'ww', label: 'Pakai wingwall', v: 'Ya', list: 'Ya,Tidak', note: 'Spek BKK 5.4: wajib. Pasangan batu belah, 4 buah.' },
      { k: 'wwl', label: 'Panjang wingwall', v: 1.5, unit: 'm', n: 'Pw' },
      { k: 'wwa', label: 'Tinggi wingwall di pangkal', f: '={hwh}', unit: 'm' },
      { k: 'wwb', label: 'Tinggi wingwall di ujung', v: 0.5, unit: 'm' },
      { k: 'wwt', label: 'Tebal wingwall rata-rata', v: 0.3, unit: 'm' },
      {
        k: 'str',
        label: 'Pakai stros (strauss pile) di bawah bedding',
        v: 'Tidak',
        list: 'Ya,Tidak',
        note: 'Opsional. Bor memakai AHSP 2.2.2.3.6 (phi 30 cm, tanah sedang), beton dihitung dari volume silinder.',
      },
      {
        k: 'sd',
        label: 'Diameter stros (phi)',
        v: 0.3,
        unit: 'm',
        n: 'Ød',
        note: 'AHSP bor hanya phi 30 cm: pakai 0,3 m. Isian ini dipakai untuk volume beton.',
      },
      { k: 'sp', label: 'Panjang tiap tiang', v: 3.0, unit: 'm', n: 'Ps' },
      { k: 'sj', label: 'Jarak tiang searah aliran', v: 1.0, unit: 'm' },
      { k: 'sn', label: 'Jumlah tiang tiap baris melintang', v: 2, unit: 'buah' },
    ],
    checks: [
      { label: 'Tebal dinding / pelat >= 200 mm', f: '=IF({tw}>=0.2,"OK","TIDAK SESUAI SPEK")', note: 'Spek BKK 5.4' },
      {
        label: 'Pelat untuk bentang > 2,5 m (>= 250 mm)',
        f: '=IF({Bd}>2.5,IF({tw}>=0.25,"OK","TIDAK SESUAI SPEK"),"OK")',
        note: 'Spek BKK 5.4: pelat atas >= 230 mm, pelat bawah >= 250 mm',
      },
      { label: 'Bedding 100-150 mm', f: '=IF(AND({tps}>=0.1,{tps}<=0.15),"OK","TIDAK SESUAI SPEK")', note: 'Spek BKK 5.4' },
      {
        label: 'Bentang bersih maks. 6 m',
        f: '=IF({nbe}*{Bd}>6,"TIDAK SESUAI SPEK","OK")',
        note: 'Spek BKK 5.4: bentang bersih maksimum 6 m',
      },
      {
        label: 'Lebar jembatan maks. 6 m (susunan berjajar)',
        f: '=IF(AND({sus}="Berjajar searah jalan",{L}>6),"TIDAK SESUAI SPEK","OK")',
        note: 'Panjang box = lebar jembatan, maks. 6 m',
      },
      {
        label: 'Headwall dan wingwall (wajib menurut spek)',
        f: '=IF(AND({hw}="Ya",{ww}="Ya"),"OK","TIDAK SESUAI SPEK")',
        note: 'Spek BKK 5.4: headwall dan wingwall wajib di kedua ujung',
      },
      {
        label: 'Kedalaman galian dan volume dalam rentang AHSP',
        f: '=IF(OR({Dg}>3,{galv}>2000),"DI LUAR RENTANG AHSP","OK")',
        note: 'AHSP galian tersedia sampai 3 m dan volume sampai 2.000 m3',
      },
      {
        label: 'Mutu 7,5 MPa hanya cara manual',
        f: '=IF(AND({mutu}="7.5 MPa",{met}<>"Manual"),"7,5 MPa HANYA CARA MANUAL","OK")',
        note: 'AHSP beton 7,5 MPa semi mekanis tidak tersedia; dipakai cara manual',
      },
      {
        label: 'Sealant dan stros',
        lvl: 'amber',
        f: '=IF(OR({nsm}>0,{str}="Ya"),"HARGA SATUAN LANGSUNG","OK")',
        note: 'Tidak ada AHSP di SE: harga per m sambungan / per m tiang diisi dari survey',
      },
    ],
    calcs: [
      {
        k: 'Bd',
        label: 'Lebar dalam box',
        expr: 'VALUE(LEFT({uk},FIND("x",{uk})-1))/100',
        unit: 'm',
        n: 'B',
        sym: 'dari ukuran box (cm) / 100',
        ang: '="dari ukuran "&{uk}&" cm"',
      },
      {
        k: 'Hd',
        label: 'Tinggi dalam box',
        expr: 'VALUE(MID({uk},FIND("x",{uk})+1,10))/100',
        unit: 'm',
        n: 'H',
        sym: 'dari ukuran box (cm) / 100',
        ang: '="dari ukuran "&{uk}&" cm"',
      },
      {
        k: 'nbe',
        label: 'Jumlah box berjajar yang dipakai',
        expr: 'IF({sus}="Berjajar searah jalan",{nb},1)',
        unit: 'buah',
        n: 'Nbe',
        sym: '1 (searah aliran) atau Nb (berjajar)',
        ang: '="susunan: "&{sus}',
      },
      { k: 'Bo', label: 'Lebar luar box', expr: '{Bd}+2*{tw}', unit: 'm', n: 'Bo' },
      { k: 'Ho', label: 'Tinggi luar box', expr: '{Hd}+2*{tw}', unit: 'm', n: 'Ho' },
      { k: 'Dg', label: 'Kedalaman galian', expr: '{Ho}+{tlk}+{tps}+{cov}', unit: 'm', n: 'Dg' },
      { k: 'Bg', label: 'Lebar galian', expr: '{nbe}*{Bo}+2*{ls}', unit: 'm', n: 'Bg' },
      { k: 'galv', label: 'Volume galian tanah', expr: '{Bg}*{Dg}*{L}', unit: 'm3', n: 'Vg' },
      { k: 'nseg', label: 'Jumlah segmen per box (informasi)', expr: 'ROUNDUP({L}/1,0)', unit: 'buah', n: 'Ns' },
      { k: 'nsm', label: 'Jumlah sambungan antar segmen', expr: '({nseg}-1)*{nbe}', unit: 'buah', n: 'Nj' },
      { k: 'Lseal', label: 'Panjang sealant antar segmen', expr: '{nsm}*2*({Bd}+{Hd})', unit: "m'", n: 'Lsm' },
      { k: 'Lseal2', label: 'Panjang sealant antar box berjajar (atas dan bawah)', expr: '({nbe}-1)*{L}*2', unit: "m'", n: 'Lsb' },
      {
        k: 'idx_u',
        label: 'Baris tabel box culvert terpilih',
        expr: X => `MATCH({uk},${X.T.BC.ref('C')},0)`,
        unit: '',
        n: 'iU',
        sym: 'MATCH pada tabel di Master Koefisien AHSP',
        ang: '="baris ke-"&{@}',
      },
      { k: 'tim', label: 'Volume timbunan kembali sirtu', expr: '{L}*({Bg}*({Ho}+{cov})-{nbe}*{Bo}*{Ho})', unit: 'm3', n: 'Vt' },
      {
        k: 'vlk',
        label: 'Volume lantai kerja (informasi, dalam AHSP)',
        expr: X => `INDEX(${X.T.BC.ref('J')},{idx_u})*{L}*{nbe}*{tlk}/0.05`,
        unit: 'm3',
        n: 'Vlk',
        sym: 'koefisien tabel × L × jumlah box × (tebal / 5 cm)',
        ang: '="hasil: "&FIXED({@},3,TRUE)',
      },
      {
        k: 'vps',
        label: 'Volume pasir urug (informasi, dalam AHSP)',
        expr: X => `INDEX(${X.T.BC.ref('K')},{idx_u})*{L}*{nbe}*{tps}/0.1`,
        unit: 'm3',
        n: 'Vps',
        sym: 'koefisien tabel × L × jumlah box × (tebal / 10 cm)',
        ang: '="hasil: "&FIXED({@},3,TRUE)',
      },
      {
        k: 'hwb',
        label: 'Luas lubang box pada headwall (ukuran luar box)',
        expr: 'MIN({hwl},{nbe}*{Bo})*MIN({hwh},{Ho})',
        unit: 'm2',
        n: 'Al',
      },
      { k: 'hwv', label: 'Volume headwall', expr: '2*({hwl}*{hwh}-{hwb})*{hwt}', wrap: 'IF({hw}="Ya",{E},0)', unit: 'm3', n: 'Vh' },
      { k: 'wwv', label: 'Volume wingwall', expr: '4*(({wwa}+{wwb})/2)*{wwl}*{wwt}', wrap: 'IF({ww}="Ya",{E},0)', unit: 'm3', n: 'Vw' },
      { k: 'rlv', label: 'Panjang railing', expr: '{rl}', wrap: 'IF({rail}="Ya",{E},0)', unit: "m'", n: 'Lr' },
      { k: 'nstr', label: 'Jumlah tiang stros', expr: '(ROUNDUP({L}/{sj},0)+1)*{sn}', wrap: 'IF({str}="Ya",{E},0)', unit: 'buah', n: 'Nt' },
      { k: 'mstr', label: 'Panjang total tiang stros', expr: '{nstr}*{sp}', unit: "m'", n: 'Ms' },
      { k: 'vstr', label: 'Volume beton stros (informasi)', expr: 'PI()/4*{sd}^2*{mstr}', unit: 'm3', n: 'Vs' },
    ],
    format: [
      { cat: 'A', text: 'PEKERJAAN GALIAN DAN TIMBUNAN' },
      {
        item: 1,
        label: 'Galian tanah biasa',
        unit: 'm3',
        key: 'galv',
        lines: [{ sub: 'Galian', dims: { C: '{L}', D: '{Bg}', E: '{Dg}' } }],
      },
      {
        item: 2,
        label: 'Timbunan kembali sirtu (dipadatkan)',
        unit: 'm3',
        key: 'tim',
        lines: [{ sub: 'Galian dikurangi box (sisi dan atas)', dims: { C: '{L}', D: '{Bg}*({Ho}+{cov})-{nbe}*{Bo}*{Ho}' } }],
      },
      { cat: 'B', text: 'PEKERJAAN BOX CULVERT' },
      {
        item: 1,
        label: 'Pasang box culvert pracetak (termasuk lantai kerja dan bedding pasir)',
        unit: "m'",
        key: 'bx',
        lines: [{ sub: 'Panjang x jumlah box', dims: { C: '{L}', F: '{nbe}' } }],
      },
      {
        item: 2,
        label: 'Sealant sambungan antar segmen dan antar box',
        unit: "m'",
        key: 'seal',
        lines: [
          { sub: 'Antar segmen (jumlah sambungan x keliling lubang)', dims: { C: '{Lseal}' } },
          { sub: 'Antar box berjajar', dims: { C: '{Lseal2}' } },
        ],
      },
      { cat: 'C', text: 'PEKERJAAN OPSIONAL' },
      {
        item: 1,
        label: 'Headwall pasangan batu belah 1 PC : 5 Ps',
        unit: 'm3',
        key: 'hw',
        lines: [
          { sub: 'Hulu dan hilir', dims: { C: '{hwl}', D: '{hwt}', E: '{hwh}', F: 'IF({hw}="Ya",2,0)' } },
          {
            sub: 'Dikurangi lubang box (ukuran luar box)',
            dims: { C: 'MIN({hwl},{nbe}*{Bo})', D: '{hwt}', E: 'MIN({hwh},{Ho})', F: 'IF({hw}="Ya",-2,0)' },
          },
        ],
      },
      {
        item: 2,
        label: 'Wingwall pasangan batu belah 1 PC : 5 Ps',
        unit: 'm3',
        key: 'ww',
        lines: [{ sub: '4 wingwall', dims: { C: '{wwl}', D: '{wwt}', E: '({wwa}+{wwb})/2', F: 'IF({ww}="Ya",4,0)' } }],
      },
      {
        item: 3,
        label: 'Railing besi pengaman tinggi 1,2 m',
        unit: "m'",
        key: 'rl',
        lines: [{ sub: 'Panjang railing', dims: { C: '{rl}', F: 'IF({rail}="Ya",1,0)' } }],
      },
      {
        item: 4,
        label: 'Stros (strauss pile) di bawah bedding',
        unit: "m'",
        key: 'str',
        lines: [{ sub: 'Panjang total tiang', dims: { C: '{sp}', F: '{nstr}' } }],
      },
      {
        item: 5,
        label: 'Volume beton stros (informasi, phi)',
        unit: 'm3',
        key: 'vinfo',
        lines: [{ sub: 'Volume beton stros (informasi, phi)', dims: { C: '{sp}', F: '{nstr}', H: '{sd}' } }],
      },
    ],
    eqs: [
      ['galv', 'galv'],
      ['tim', 'tim'],
      ['hw', 'hwv'],
      ['ww', 'wwv'],
      ['rl', 'rlv'],
      ['str', 'mstr'],
      ['vinfo', 'vstr'],
    ],
    dynamic: X => {
      const IDU = X.rep('{idx_u}'),
        JAM = X.S.jam,
        BC = X.T.BC,
        ixb = c => `INDEX(${BC.ref(c)},${IDU})`;
      const M10 = X.rep('{mutu}="10 MPa"');
      const hx = k => [X.HX(k, 'J'), X.HX(k, 'K'), X.HX(k, 'L')];
      const VS_LK = [
        ['AND({mutu}="10 MPa",{met}="Manual")', '2.2.1.4.2'],
        ['{mutu}="10 MPa"', '2.2.1.5.1'],
        [null, '2.2.1.4.1'],
      ];
      const codeB = `IF(${M10},${ixb('A')},${ixb('B')})`;
      const rs = X.blockHead(
        `="AHSP "&${codeB}`,
        `="1 m' Box Culvert "&${X.rep('{uk}')}&"x100 cm dengan lantai kerja f'c "&${X.rep('{mutu}')}`,
        'SE DJBK 47/2026 Lamp. VI CK Divisi 8.3',
      );
      const subs = {},
        comp = [],
        own = {};
      X.blockSection('A', 'Tenaga Kerja');
      let first = X.ahR;
      [
        ['L.01', 'Pekerja', 'F', 'tenaga|pekerja'],
        ['L.02', 'Tukang batu/tembok', 'G', 'tenaga|tukang batu/tembok'],
        ['L.04', 'Mandor', 'H', 'tenaga|mandor'],
      ].forEach(([kode, nm, col, key]) => {
        const r = X.blockRow(nm, kode, 'OH', `=IF(${ixb('I')}="OJ",${ixb(col)}/${JAM},${ixb(col)})`, X.HP(key), hx(key));
        own[key] = 'AHSP!$E$' + r;
        comp.push(r);
      });
      X.blockTotal('Jumlah Harga Tenaga Kerja', first, subs, 'tenaga');
      X.blockSection('B', 'Bahan');
      first = X.ahR;
      const lk = x => X.pick(VS_LK, c => X.arow[c][x]);
      const P = X.arow['1.3.1.2'];
      let r = X.blockRow(`="Lantai kerja f'c "&${X.rep('{mutu}')}`, '', 'm3', `=${ixb('J')}*${X.rep('{tlk}')}/0.05`, lk('D'), [
        lk('ppn'),
        lk('pph15'),
        lk('pph2'),
      ]);
      const lkc = 'AHSP!$E$' + r;
      comp.push(r);
      r = X.blockRow('Urukan pasir urug (bedding)', '', 'm3', `=${ixb('K')}*${X.rep('{tps}')}/0.1`, P.D, [P.ppn, P.pph15, P.pph2]);
      const psc = 'AHSP!$E$' + r;
      comp.push(r);
      r = X.blockRow(X.KEYS[K_BX].disp, '', 'buah', `=${ixb('L')}`, X.HP(K_BX), hx(K_BX));
      own[K_BX] = 'AHSP!$E$' + r;
      comp.push(r);
      X.blockTotal('Jumlah Harga Bahan', first, subs, 'bahan');
      X.blockSection('C', 'Peralatan');
      first = X.ahR;
      r = X.blockRow(X.KEYS[K_CR].disp, '', 'jam', `=${ixb('M')}`, X.HP(K_CR), hx(K_CR));
      own[K_CR] = 'AHSP!$E$' + r;
      comp.push(r);
      X.blockTotal('Jumlah Harga Peralatan', first, subs, 'alat');
      X.BXB = Object.assign({ own, code: codeB, lk: lkc, ps: psc }, X.blockTail(subs, comp, rs));
    },
    items: X => {
      const V = X.VF;
      const GAL = [
        ['AND({Dg}<=1,{galv}<=200)', '1.2.1.1.1'],
        ['{Dg}<=1', '1.2.1.1.2'],
        ['AND({Dg}<=2,{galv}<=200)', '1.2.1.1.4'],
        ['{Dg}<=2', '1.2.1.1.5'],
        ['AND({Dg}<=3,{galv}<=200)', '1.2.1.1.6'],
        [null, '1.2.1.1.7'],
      ];
      const VS_LK = [
        ['AND({mutu}="10 MPa",{met}="Manual")', '2.2.1.4.2'],
        ['{mutu}="10 MPa"', '2.2.1.5.1'],
        [null, '2.2.1.4.1'],
      ];
      const PB = [
        [MN, '2.2.2.1.8'],
        [null, '2.2.2.1.9'],
      ];
      return [
        X.simpleItem('Galian tanah biasa', 'm3', V.galv, GAL),
        X.flatItem('Pasang box culvert pracetak (termasuk lantai kerja dan bedding pasir)', "m'", V.bx, X.BXB, [
          [X.BXB.lk, VS_LK],
          [X.BXB.ps, [[null, '1.3.1.2']]],
        ]),
        X.simpleItem('Timbunan kembali sirtu (dipadatkan)', 'm3', V.tim, [[null, '1.3.2.2']]),
        X.simpleItem('Sealant sambungan antar segmen dan antar box', "m'", V.seal, [[null, 'CK-SEAL']]),
        X.simpleItem('Headwall pasangan batu belah 1 PC : 5 Ps', 'm3', V.hw, PB),
        X.simpleItem('Wingwall pasangan batu belah 1 PC : 5 Ps', 'm3', V.ww, PB),
        X.simpleItem('Railing besi pengaman tinggi 1,2 m', "m'", V.rl, [[null, '3.13.4']]),
        X.sumItem('Stros (strauss pile) di bawah bedding (bor + beton)', "m'", V.str, [
          [null, [[null, '2.2.2.3.6']]],
          ['PI()/4*{sd}^2', [[null, '2.2.1.5.6']]],
        ]),
      ];
    },
  };
};
