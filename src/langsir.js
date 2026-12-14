'use strict';
// Langsir (angkutan horizontal manual) material, mengikuti:
//  - SE DJBK 47/2026 Lampiran VI butir 1.4.1: koefisien angkut 1 m3 tanah lepas per rentang jarak (Pekerja, Mandor)
//  - Permen PUPR 8/2023 butir U.3.6.d (Tabel B.2): berat isi lepas dan tingkat kesulitan material.
//    HSP angkut 1 satuan material = kesulitan x (berat isi material / berat isi tanah biasa 1,10) x HSP angkut 1 m3 tanah lepas.
// Rentang jarak: batas bawah (m), koef Pekerja (OH/m3), koef Mandor (OH/m3)
const JARAK = [
  [0, 0.2104, 0.0105], // s.d. 10 m
  [10, 0.2254, 0.0112],
  [20, 0.2363, 0.0118],
  [30, 0.2505, 0.0125],
  [40, 0.2722, 0.0136],
  [50, 0.344, 0.0172], // >50 s.d. 100 m
  [100, 0.4843, 0.0242],
  [200, 0.6513, 0.0325],
  [300, 0.8475, 0.0423],
  [400, 1.0938, 0.0546],
  [500, 1.3777, 0.0688], // >500 s.d. 600 m
];
const TAMBAH = [0.275, 0.0137]; // 1.4.1.12: setiap tambahan 100 m di atas 600 m (Pekerja, Mandor)
// Tabel B.2: nama, berat isi lepas (ton/m3, nilai tengah tabel), faktor kesulitan
const BERAT = [
  ['Tanah biasa', 1.1, 1],
  ['Tanah berbatu', 1.4, 1],
  ['Tanah gambut', 0.725, 1],
  ['Tanah keras', 1.3, 1],
  ['Tanah lempung', 1.2, 1],
  ['Tanah liat', 1.05, 1],
  ['Tanah organik/humus', 0.9, 1],
  ['Agregat kasar batu pecah/Kerakal', 1.23, 1],
  ['Agregat kasar/split/koral beton', 1.26, 1],
  ['Agregat halus hasil pemecah batu', 1.31, 1],
  ['Batu kali/gunung', 0.965, 1],
  ['Batu belah (kali/gunung)', 0.937, 1],
  ['Pasir beton', 1.37, 1],
  ['Pasir pasang', 1.28, 1],
  ['Pasir uruk', 1.1, 1],
  ['Semen Portland (PC)', 1.28, 0.9],
  ['Pipa Beton pada umumnya', 2.135, 0.9],
  ["Pipa Beton fc' > 25 MPa", 2.4, 0.9],
  ['Pipa Beton (+155 kg besi/m3)', 2.335, 0.9],
  ['Kayu', 0.8, 1],
  ['Plastik', 0.675, 1],
  ['PVC', 0.85, 0.9],
  ['HDPE', 0.75, 0.9],
  ['GIP', 8.0, 0.8],
  ['DCIP', 8.075, 0.8],
  ['Baja Profil/Baja tulangan beton', 7.85, 0.7],
];
// tebakan awal acuan dari nama bahan (pengguna boleh mengganti); kosong bila tidak yakin
const TEBAK = [
  [/batu belah/i, 'Batu belah (kali/gunung)'],
  [/batu kali|batu gunung/i, 'Batu kali/gunung'],
  [/pasir beton/i, 'Pasir beton'],
  [/pasir pasang/i, 'Pasir pasang'],
  [/pasir uru[gk]/i, 'Pasir uruk'],
  [/agregat kasar|kerikil|split|koral/i, 'Agregat kasar/split/koral beton'],
  [/agregat halus/i, 'Agregat halus hasil pemecah batu'],
  [/tanah biasa|tanah/i, 'Tanah biasa'],
  [/semen/i, 'Semen Portland (PC)'],
  [/baja|besi beton|wiremesh|kawat/i, 'Baja Profil/Baja tulangan beton'],
  [/kayu|kaso|papan|dolken|multiplek/i, 'Kayu'],
  [/pvc/i, 'PVC'],
  [/polyt|polit|plastik/i, 'Plastik'],
];
const tebak = nama => {
  for (const [re, v] of TEBAK) if (re.test(nama)) return v;
  return '';
};
module.exports = { JARAK, TAMBAH, BERAT, tebak };
