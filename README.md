# Aplikasi RAB Desa (Kabupaten Gresik)

Membuat satu file Excel berisi **Sampul, Master Data Pekerjaan, Master Koefisien AHSP, Harga Satuan, AHSP, RAB, RAB Swakelola, Backup Volume, Gambar, dan Rekap Kebutuhan** dari isian sederhana.
Koefisien: SE Dirjen Bina Konstruksi No. 47/SE/Dk/2026, Lampiran VI (Cipta Karya); langsir material juga memakai Tabel B.2 Permen PUPR 8/2023; analisa tambahan di luar SE (elastomer, sealant) ditandai di sheet AHSP.

Jenis pekerjaan: drainase batu kali, drainase U-ditch, jalan paving, jalan cor beton, TPT/plengsengan, jembatan box culvert, jembatan cor beton.

## Menerbitkan di GitHub Pages (gratis)

1. Buat akun dan repositori baru di github.com (misalnya `rab-desa`).
2. Unggah **seluruh isi folder ini** ke repositori (tombol *Add file > Upload files*).
3. Buka *Settings > Pages*. Pada *Build and deployment*, pilih *Deploy from a branch*, cabang `main`, folder **`/docs`**, lalu *Save*.
4. Tunggu 1-2 menit. Alamat aplikasi: `https://NAMA-AKUN.github.io/rab-desa/`.

Seluruh perhitungan berjalan di browser pengguna. Tidak ada server dan tidak ada data yang dikirim ke mana pun.

## Fitur halaman web

- **Harga satuan di web**: isi harga tenaga, bahan, dan alat langsung di halaman. Harga tersimpan di perangkat (localStorage) dan dipakai lagi untuk jenis pekerjaan lain. Bisa diekspor/impor sebagai CSV (dibuka di Excel) untuk dibagikan antar operator.
- **Ringkasan sebelum unduh**: hasil cek spesifikasi, volume tiap item, dan perkiraan total (dibandingkan dengan pagu). Angka dihitung oleh `src/evaluate.js` dari rumus yang sama dengan file Excel, sehingga selalu sama dengan hasil di Excel.
- **Angka format Indonesia**: `1.250` dibaca 1250, `0,25` dibaca 0,25, `1.250,5` dibaca 1250,5. Bila memakai titik, halaman menampilkan cara angka itu dibaca.
- **Pembulatan total**: Ribuan ke bawah (bawaan), Ratusan ke bawah, atau Tanpa pembulatan. Bisa diubah di halaman atau di sheet Master Data Pekerjaan.
- **Isian dikelompokkan**: ukuran dibagi per bagian pekerjaan (Dinding, Pondasi, Pipa PVC, Urugan, dan seterusnya) dan diberi nomor. Isian lanjutan (misalnya jarak pipa) hanya tampil bila sakelar Ya/Tidak-nya Ya. Pengelompokan ada di `src/layout.js`; `npm test` memastikan tidak ada isian yang terlewat.
- **Bilah bawah**: selalu menampilkan jumlah harga yang sudah terisi dan total sementara, plus tombol Buat Excel. Total sementara menghitung harga kosong sebagai Rp 0.
- **Cepat dibuka**: `app.js` (formulir, ±100 KB) tampil dulu; `engine.js` (mesin Excel, ±1 MB) dimuat sesudahnya.

## Struktur

| Folder / berkas | Isi |
|---|---|
| `docs/` | Aplikasi jadi (halaman web) yang diterbitkan GitHub Pages |
| `web/` | Kode halaman web: `main.js` (formulir, harga, ringkasan), `engine-entry.js` (bundel mesin) |
| `src/engine.js`, `core.js`, `core2.js`, `out.js`, `gambar.js` | Mesin pembuat Excel (`core.js`: sampul, master data, koefisien; `core2.js`: harga satuan, backup volume; `out.js`: AHSP, RAB, swakelola, rekap) |
| `src/layout.js` | Pengelompokan isian formulir dan aturan tampil per jenis pekerjaan |
| `src/names.js` | Nama sheet dan normalisasi nama komponen (tanpa ExcelJS) |
| `src/evaluate.js` | Penghitung rumus Excel untuk ringkasan di halaman web |
| `src/specs/*.js` | Spesifikasi tiap jenis pekerjaan (isian, rumus volume, pilihan AHSP) |
| `src/draw.js`, `drawings*.js`, `images.js` | Gambar parametris (tampak atas, potongan, detail) |
| `data/` | Data koefisien AHSP yang dipakai, indeks halaman PDF, logo |
| `build_web.js` | Membuat ulang folder `docs/` |
| `run.js` | Membuat contoh file Excel dari terminal (untuk uji) |
| `web_test.js`, `test_all.js`, `test_layout.js` | Uji ujung-ke-ujung halaman web (`npm test` menguji ketujuh jenis) |
| `src/kerja.js`, `kerja_jalan.js`, `kerja_struktur.js` | Gambar kerja 2D hitam putih untuk sheet Gambar (alat gambar + drainase; U-ditch, paving, cor; TPT, box, jembatan) |
| `src/turunan.js` | Nilai isian otomatis dan hasil hitungan untuk gambar |
| `test_gambar.js` | Uji gambar: tidak ada NaN, semua ukuran meter, tulisan tidak keluar lembar |
| `test_font.js` | Mencari font untuk gambar saat uji di Node (atur `FONT_PATH` bila perlu) |

## Mengubah atau menambah jenis pekerjaan

Semua perilaku ada di satu berkas spesifikasi per jenis (`src/specs/<jenis>.js`): daftar isian, rumus volume, tabel Backup Volume, dan analisa yang dipakai.
Untuk membuat ulang halaman web setelah mengubah spesifikasi:

```
npm install
npm run build
npm test
```

lalu unggah ulang folder `docs/` ke GitHub.

## Catatan penting

- Hasil Excel berisi **rumus**. Excel/WPS/Google Sheets menghitungnya saat dibuka. Pratinjau di aplikasi chat mungkin menampilkan sel kosong sebelum dibuka di Excel.
- Harga satuan bisa diisi di halaman web atau di kolom *Harga Survey* sheet *Harga Satuan*. Aplikasi tidak mengisi harga sendiri.
- Analisa bertanda **TURUNAN** (kanstin 15x25, wiremesh M8, dowel besi ulir) bukan dari SE; ganti bila ada koefisien resmi.
- Gambar dibuat dari ukuran yang diisi di formulir. Bila ukuran diubah langsung di Excel, gambar tidak ikut berubah.

## v1.3 – v1.5
- Kecamatan dan desa berupa dropdown (data/wilayah_gresik.json, Kepmendagri 2025, MIT).
- Sheet Gambar: satu halaman per gambar, ditambah halaman Peta Lokasi (satu sheet, 5 halaman A3).
- Ilustrasi bernotasi di atas formulir ukuran; kode huruf pada label isian.
- Peta: pilih titik awal/akhir di peta (Leaflet + OpenStreetMap, dimuat belakangan), lalu peta disusun dari ubin OSM menjadi gambar dengan garis jalur, arah utara, skala, dan atribusi (web/peta-render.js). Perlu internet saat membuat file; bila gagal, file tetap dibuat tanpa peta. Mohon patuhi kebijakan penggunaan ubin OpenStreetMap.

## v1.6 – v1.8
- Gambar: pipa PVC miring di drainase dan TPT, topi uskup di paving; ukuran yang sedang diisi menyala di gambar.
- K3: isian nominal di Data kegiatan, dibatasi nilai terkecil antara 6% x jumlah harga dan Rp 5.000.000 (Master Data: k3n).
- Langsir material (src/langsir.js): koefisien SE DJBK 47/2026 Lampiran VI butir 1.4.1 dan Tabel B.2 Permen PUPR 8/2023 U.3.6.d; kolom O-V di sheet Harga Satuan; harga akhir bahan = harga + langsir (tanpa pajak).

## v1.9
- TPT: pilihan "Bentuk pondasi" (Standar / Berpondasi). Berpondasi = telapak persegi Pb x Tp, dinding di atasnya dengan tapak depan Tk dan tumit belakang; volume memakai luas Pb x Tp; bahan batu kali, AHSP tidak berubah.
- Jalan cor: gambar detail baru berisi denah pembesian (wiremesh, dowel, tatakan, dudukan wiremesh) dan potongan sambungan (asphalt sealant, polythene 125 mikron, sirtu, dowel dibungkus plastik dengan ujung PVC 1 1/2", tulangan melintang 4 Ø8).

## v1.10
- Jalan cor: tatakan dowel kini 1 rangka melebar jalan per sambungan (besi utama + beugel, seperti sloof); isian "Jumlah tatakan per sambungan" dihapus.
- Gambar detail jalan cor ditambah detail C (tatakan dowel) dan D (tatakan/kaki ayam wiremesh).

## v2.0 – beberapa tipe dalam satu kegiatan
- Satu kegiatan boleh terdiri dari 1-5 bagian (tipe), sejenis atau berbeda jenis. Bawaan 1 bagian; bagian tambahan baru diproses setelah ditambahkan.
- Harga Satuan, Master Koefisien, dan AHSP dipakai bersama (gabungan semua bagian). Backup Volume dan Gambar dibuat per bagian ("Backup Volume 1", "Gambar 1", dst.); peta lokasi hanya satu, di Gambar 1.
- RAB satu sheet: blok I = gabungan (volume item sama dijumlahkan, K3 dan pembulatan dihitung dari sini), blok II.x = rincian per bagian; pengguna menyembunyikan baris yang tidak dipakai. RAB Swakelola dan Rekap Kebutuhan memuat semua item (diawali [Tipe n]).
- Kode: src/multi.js; uji: `node run_multi.js out.xlsx tpt:L=20 tpt:L=25,td=1.5`, `BAGIAN=cor,uditch node web_test.js tpt out.xlsx test`.
- Perbaikan: rumus Backup Volume TPT bentuk Berpondasi (#VALUE! pada rumus penjelas luas pondasi).

## v2.1 – satu sheet, tabel gabungan dan tabel per tipe

- Istilah "bagian" diganti **"Tipe"** di seluruh halaman.
- Pemilihan tipe, jenis pekerjaan, dan ukuran kini berada dalam satu bagian ("2. Jenis, tipe, dan ukuran"), jadi tidak perlu menggulir ke atas untuk berganti tipe.
- Bila ada lebih dari satu tipe, sheet **RAB**, **RAB Swakelola**, **Rekap Kebutuhan**, dan **Backup Volume** tetap satu sheet: tabel gabungan semua tipe di atas, lalu satu tabel lengkap per tipe di bawahnya. Pilih tabel yang dipakai dengan menyembunyikan (hide) baris lainnya.
- Backup Volume memuat tabel rekap volume per tipe, lalu tabel rinci tiap tipe.
- Kegiatan dengan satu tipe tidak berubah.

## v2.2 – satu tabel per tipe, langsir otomatis, istilah semi mekanis

- Bila ada lebih dari satu tipe, sheet RAB, RAB Swakelola, Rekap Kebutuhan, dan Backup Volume hanya memuat **dua tabel**: tabel I gabungan semua tipe, dan tabel II rincian tiap tipe **dalam satu tabel** (ada baris jumlah per tipe). K3, pengukuran/pembersihan lokasi, dan pembulatan hanya satu di tiap tabel.
- Pilihan "Molen" diganti **"Semi mekanis (molen)"**; pada paving **"Semi mekanis (stamper)"**.
- Langsir: kolom "Berat per satuan (kg)" terisi otomatis dari acuan Tabel B.2 untuk bahan bersatuan m3 dan kg. Bahan bersatuan lain (buah, lembar, m2, liter, m') harus diisi beratnya manual; sel diberi warna merah muda bila jarak sudah diisi tetapi berat belum. Di halaman web kolom berat menampilkan nilai otomatis.

## v2.3
- Backup Volume gabungan: ditambah tabel "I.b BACKUP VOLUME (FORMAT RAB) GABUNGAN SEMUA TIPE" (tiap item, satu baris per tipe, lalu total).

## v2.4 – Standar Harga Kabupaten
- Data: `data/standar_harga.json` (disalin ke `docs/standar.json`, dimuat belakangan). Sumber Perbup Gresik 28/2026 (HSPK 2027, belum termasuk PPN); sebagian harga hasil koreksi pengguna, sebagian lain internet + 20% (lihat kolom `src`), dan wilayah yang kosong diisi rata-rata (`est`).
- Wilayah bahan dan upah otomatis dari kecamatan (Manyar: upah Kota/Tengah, bahan Utara), boleh diubah di bagian Harga satuan.
- Tabel harga: kolom Standar Kab., Selisih, dan centang Samakan (juga tombol untuk semua). Merah: lebih mahal dari standar. Kuning: lebih murah > 20%. Oranye: lebih murah > 40%. Alat per hari = 7 jam.
- Sheet Harga Satuan: kolom W (Standar Harga Kab.) dan X (Selisih) dengan format bersyarat warna yang sama.
- Belum ada standar: U-Ditch, tutup U-Ditch, box culvert, ijuk, perletakan elastomer, stros, sealant sambungan, pipa besi hitam 1", pasir filler (tidak diberi warna).
- Modul: `src/standar.js`; uji: `STD=1 node web_test.js <jenis> out.xlsx test`.

## v2.5 – standar U-Ditch dan box culvert
- Standar harga U-Ditch (gandar 5 dan 10 ton) dan box culvert (gandar 5, 10, 20 ton) dari Perbup 28/2026, dipakai harga tertinggi. Selatan dan Utara sama dengan Tengah; Bawean memakai data sendiri (sekitar Tengah x 1,1).
- Belum ada standar: tutup U-Ditch (pemetaan ukuran tutup ke U-Ditch di Perbup belum bisa dipastikan), U-Ditch 80x60, 150x100, 140x140, box culvert 300x300.

## v2.6 – standar perkiraan precast dan lain-lain
- Tutup U-Ditch (LD dari regresi harga tutup Perbup terhadap volume beton, HD = LD + 35%), U-Ditch 80x60, 150x100, 140x140 dan box culvert 300x300 (regresi/ekstrapolasi) memakai harga perkiraan. Ditandai pada kolom `src` di `data/standar_harga.json`.
- Ijuk Rp 24.000/kg (internet 20.000 + 20%). Pasir filler = pasir beton. Crane Rp 100.000/jam.
- Pipa besi hitam 1" dan 3" diganti nama menjadi Pipa Besi Galvanis (Perbup SCH-40 per batang 6 m dibagi 6).
- Belum: perletakan elastomer, stros, sealant sambungan (akan dipecah menjadi bahan dan upah).

## v2.7 – elastomer, sealant, dan stros dipecah
- Perletakan elastomer = bahan elastomer 1 buah + Pekerja 0,1 OH (analisa tambahan `CK-ELA`). Sealant sambungan = bahan 1 m' + Pekerja 0,05 OH (`CK-SEAL`). Keduanya di luar SE DJBK 47/2026.
- Stros per m' tiang = pengeboran AHSP 2.2.2.3.6 (phi 30 cm, tanah sedang, manual) + beton silinder (pi/4 x phi^2 per m'), beton ready mix atau campuran semi mekanis 2.2.1.5.6. Panjang tiang diisi pengguna (`sp`).
- Harga standar: elastomer Rp 400.000, sealant Rp 36.000.
- Alat stang bor dan auger belum punya harga standar.

## v2.8 - Sheet Jadwal (time schedule dan Kurva S)
- Formulir web: "Buat sheet Jadwal" (Ya/Tidak) dan "Durasi pelaksanaan (minggu)" (1-52, sejak v2.18; sebelumnya hari kalender).
- Sheet Jadwal (src/jadwal.js) terpisah dari Rekap Kebutuhan, diletakkan setelah RAB. Daftar pekerjaan, volume, dan nilai memakai tabel I RAB (gabungan bila banyak tipe), bobot = nilai / jumlah nilai.
- Minggu mulai dan selesai tiap pekerjaan (sel kuning) diberi usulan awal menurut jenis pekerjaan; boleh diubah, pekerjaan boleh berjalan bersamaan. Bobot dibagi rata pada minggu pelaksanaan.
- Baris rencana per minggu, kumulatif, nilai per minggu (Rp ribu), sel cek jadwal, dan grafik Kurva S dari sel (ikut berubah bila jadwal diubah; ExcelJS tidak membuat grafik bawaan).
- Pengujian: test_jadwal.js (masuk npm test).

## v2.9 - Sheet Jadwal Kebutuhan (tenaga kerja, material, alat per minggu)
- Formulir web: "Buat jadwal kebutuhan tenaga, material, dan alat per minggu" (Ya/Tidak). Hanya dibuat bila sheet Jadwal dibuat.
- Sheet baru "Jadwal Kebutuhan" (src/jadwal_kebutuhan.js), diletakkan setelah Jadwal. Kebutuhan tiap komponen pada tiap pekerjaan (kolom Dibulatkan RAB Swakelola) dibagi rata pada minggu pelaksanaan pekerjaan itu (sheet Jadwal).
- Tabel tenaga (OH, plus perkiraan jumlah pekerja per minggu = OH / hari kerja per minggu; minggu puncak diwarnai), material, dan alat. Kolom cek membandingkan total tiap komponen dengan Rekap Kebutuhan.
- Hanya menambah sheet: sheet yang sudah ada tidak berubah (diuji: seluruh sel 7 jenis dan gabungan tipe identik dengan v2.8).
- Pengujian: test_jadwal.js diperluas (cek total per komponen dan perbandingan sheet lama).

## v2.10 - Simpan/Buka proyek dan uji otomatis
- Kartu "Proyek" di bagian atas halaman: **Simpan proyek (berkas)** menulis semua isian dan harga (kunci `rab_*` di penyimpanan browser) ke satu berkas `.rabdesa.json`; **Buka proyek** memulihkannya (mengganti isian yang ada, setelah konfirmasi). Berkas yang salah ditolak tanpa mengubah apa pun. Kode: `web/proyek.js`.
- Berguna untuk pindah perangkat atau browser, menyimpan beberapa kegiatan, dan memindahkan data setelah alamat situs berganti (penyimpanan browser terikat pada alamat situs).
- Uji: `test_proyek.js` (logika) dan `test_proyek_web.js` (jsdom: simpan, buka, muat ulang), masuk `npm test`.
- GitHub Actions (`.github/workflows/test.yml`): `npm ci`, `npm run build`, pemeriksaan bahwa `docs/` sama dengan hasil build, lalu `npm test` pada setiap push ke main dan pull request.


## v2.11 - Tampilan baru, penanda situs, dan peringatan
- Tampilan web dirapikan: header dengan menu, kartu dan isian lebih lega, tombol dan fokus lebih jelas, tampilan ponsel diperbaiki. Logika dan id elemen tidak berubah.
- Excel: properti file (pembuat dan terakhir diubah oleh) berisi nama instansi (sejak v2.13: DCKPKP Kab. Gresik) dan tautan https://bkmantap.github.io/rab-desa/; footer cetak semua sheet memuat tautan situs dan nomor halaman.
- Kotak "PERHATIAN" di akhir sheet RAB, RAB Swakelola, dan Rekap Kebutuhan: hasil bukan acuan resmi, wajib diverifikasi dinas terkait, kesalahan masih mungkin terjadi.

## v2.12 - Halaman CCO (Contract Change Order)
- Menu baru **CCO** (`cco.html`), terpisah dari halaman RAB. Buka berkas proyek (atau pakai isian terakhir di browser), ubah hanya ukuran yang berubah (nilai semula ditampilkan, kotak yang berubah diberi warna), lihat ringkasan, lalu unduh Excel.
- Pagu dianggap tetap. Ringkasan dan sheet CCO memuat cek pagu: OK bila total dibulatkan tidak melebihi pagu lebih dari 0,01% dan tidak kurang lebih dari 1%.
- Excel: sheet **CCO** (RAB awal, pekerjaan tambah, pekerjaan kurang, RAB CCO, daftar ukuran yang berubah, alasan perubahan, tanda tangan, peringatan) ditambah semua sheet RAB untuk ukuran setelah perubahan. Kolom awal berisi nilai tetap dari RAB awal; kolom CCO berupa rumus ke sheet RAB.
- Sheet lain tidak berubah (diuji sel demi sel). Uji: `test_cco.js` dan `test_cco_web.js`.

## v2.13 - Revisi CCO dan author
- CCO: kartu **Ubah harga satuan (opsional)** (ringkas, tertutup secara bawaan) untuk mengganti harga bahan, upah, atau alat; perubahan harga ikut dihitung sebagai pekerjaan tambah atau kurang dan dicatat di tabel "Perubahan harga satuan" pada sheet CCO.
- CCO: bilah total di bagian bawah halaman (selalu terlihat) berisi total RAB CCO, total RAB awal, dan selisihnya; tombol Buat Excel CCO dipindah ke bilah itu.
- CCO: teks status diganti menjadi "Selisih RAB awal dan RAB CCO". Peringatan pagu hanya muncul bila total CCO melebihi pagu.
- Excel: properti pembuat dan terakhir diubah oleh kini "DCKPKP Kab. Gresik" (sebelumnya "Claude").

## v2.14 - Backup Volume lebih ringkas
- Sheet Backup Volume (RAB maupun CCO) kini menampilkan hanya data kegiatan, rekap volume gabungan (bila 2 tipe atau lebih), cek spesifikasi, dan backup volume format RAB untuk tiap tipe. Blok **Data Input** dan **Rincian Perhitungan Volume** disembunyikan otomatis (dikelompokkan; klik tanda + di tepi kiri lembar untuk membuka). Isi sel dan rumus tidak berubah.

## v2.14.1 - Perbaikan berkas Excel (sheet Backup Volume)
- Perbaikan: pada v2.14 pengaturan baris tersembunyi menghasilkan elemen `outlinePr` dengan urutan yang ditolak Excel, sehingga Excel "memperbaiki" berkas dengan mengosongkan sheet Backup Volume (rumus lain menjadi #VALUE!). Pengaturan itu dihapus; tombol +/- tetap tersedia lewat `outlineLevelRow`.
- Uji baru: urutan elemen `sheetPr` dan `outlineLevelRow` diperiksa langsung pada XML hasil unduhan (satu tipe dan dua tipe).

## v2.15 - Backup Volume gabungan, tanpa tombol pengelompokan, CCO tanpa freeze
- Tabel **I.b Backup Volume (format RAB) gabungan** kini menampilkan dimensi (P, L, T, Jlh, Luas, Lain) tiap baris rincian per tipe, merujuk ke tabel per tipe; total per item tetap sama.
- Baris Data Input dan Rincian Perhitungan tetap tersembunyi, tetapi tanpa pengelompokan baris, jadi tombol "1 2 +" di tepi kiri lembar hilang. Untuk membuka: pilih baris di atas dan di bawahnya, klik kanan, Unhide.
- Sheet CCO tidak lagi memakai freeze panes.

## v2.15.1 - Tanpa freeze panes
- Semua sheet Excel (RAB, RAB Swakelola, AHSP, Backup Volume, Rekap, Jadwal, Jadwal Kebutuhan, CCO) tidak lagi memakai freeze panes; tampilan dibiarkan bebas.

## v2.16 - Gambar kerja drainase dan perbaikan hasil pemeriksaan
- Sheet Gambar pada drainase batu kali: gambar kerja 2D hitam putih, kertas A4 mendatar, ukuran dalam meter, tidak berskala (NTS), dengan arsiran, keterangan bahan, dan kop. Halaman web tetap memakai gambar berwarna; jenis pekerjaan lain belum berubah.
- Gambar mengikuti isian: bagian yang dimatikan (urugan, plester, pipa, kanstin, bahu, wiremesh, dowel, tatakan, elastomer) tidak digambar lagi, tidak ada lagi tulisan "NaN m" bila isian otomatis dikosongkan, dan jumlah dowel sama dengan Backup Volume.
- Drainase: plester dasar tetap dihitung walau dinding tidak diplester.
- Halaman web menolak ukuran negatif, bukan angka, dan nol untuk panjang, lebar, dan jarak.
- CCO: peringatan bila bahan/tenaga/alat yang diperlukan belum berharga (sebelumnya dihitung Rp 0 tanpa pemberitahuan).
- Jarak dilatasi 5,4 di Excel berbahasa Indonesia terbaca sebagai angka.

## v2.17 - Gambar kerja semua jenis dan tiga perbaikan volume
- Sheet Gambar semua jenis pekerjaan memakai gambar kerja 2D hitam putih A4 (meter, NTS, kop). Tata letak A3 berwarna yang lama dihapus; halaman web tetap berwarna.
- Drainase batu kali: lebar galian mencakup urugan sirtu di kedua sisi (Bs + 2 Pb + 2 Bu bila urugan dipakai); panjang bouwplank ikut melebar.
- Box culvert: volume headwall dikurangi lubang sebesar ukuran luar box.
- Jalan cor: jumlah sambungan = jumlah segmen - 1, dipakai untuk dowel dan tatakan dowel; dudukan wiremesh tetap per segmen.
- Berkas proyek lama yang dibuka lagi dihitung dengan rumus baru, sehingga volume item di atas dapat berbeda dari Excel yang sudah dicetak.

## v2.18 - Gambar perubahan CCO dan durasi per minggu
- Halaman CCO: kartu **Gambar perubahan** berisi diagram batang tiap ukuran yang berubah, potongan melintang semula dan menjadi yang ditumpangkan (hijau = bertambah, merah = berkurang), dan pasangan gambar kerja semula/menjadi dengan ukuran yang berubah diberi kotak merah/hijau. Berlaku untuk semua jenis pekerjaan.
- Excel CCO: dua sheet gambar setelah sheet CCO, hanya bila ada ukuran yang berubah. **Gambar CCO** = gambar kerja lengkap dengan kop untuk ukuran baru, tanpa pembanding (tipe yang tidak berubah tetap di sheet Gambar biasa). **Gambar Perubahan** (A4 tegak) = semula dan menjadi. Perubahan harga saja tidak menghasilkan gambar.
- Durasi pelaksanaan diisi langsung dalam **minggu** (1 minggu = 6 hari kerja). Sheet Jadwal menampilkan jumlah minggu, jumlah hari kerja, dan padanan hari kalender. Proyek lama yang menyimpan hari kalender diubah otomatis (dibagi 7, dibulatkan ke atas), sehingga jumlah kolom minggunya tetap sama.
- Uji: `test_banding.js`.

## v2.19 - Laporan pelaksanaan
- Halaman RAB: kartu **5. Laporan pelaksanaan**. Isi tanggal mulai, lalu **Buat Laporan Pelaksanaan** mengunduh satu file Excel berisi laporan harian, mingguan, bulanan (format Lampiran 26 Juklak BK Desa 2027), laporan akhir (format usulan), dan tempat foto dokumentasi. Data proyek, pekerjaan, bobot, rencana minggu, dan bahan diambil dari RAB yang sedang dibuka.
- Yang diisi desa hanya sel kuning; laporan lain berupa rumus. Tombol menolak bila masih ada harga kosong, karena bobot dihitung dari harga.
- Jumlah halaman bulanan mengikuti tanggal mulai saat berkas dibuat. Bila tanggalnya diubah sehingga halaman kurang, "Cek isian" di sheet Petunjuk memberi peringatan.
- Sejak v2.20 tombol yang sama ada di halaman CCO (kartu 6) dan memakai volume dan harga RAB CCO.
- Contoh berisi data rekaan: `node contoh_laporan.js keluaran.xlsx`. Uji: `test_laporan.js` (hitungan, memerlukan LibreOffice) dan `test_laporan_web.js`.
