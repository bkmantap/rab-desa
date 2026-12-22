/* Penjaga akses dan jejak penggunaan alat RAB/CCO untuk BK Mantap.
   - Alat hanya dapat dipakai bila dibuka dari BK Mantap (tautan membawa tiket di bagian #t=...).
   - Tiket diperiksa ke BK Mantap; tiket tidak ada atau tidak berlaku -> halaman ditutup dengan petunjuk masuk.
   - Bila BK Mantap tidak dapat dihubungi (jaringan/gangguan), alat tetap dibuka agar pekerjaan tidak terhenti.
   - Peristiwa penting (alat dibuka, file Excel selesai dibuat) dikirim ke BK Mantap untuk log.
   Tidak mengubah perhitungan. Catatan: alat ini statis, jadi penjagaan ini bukan pengamanan data. */
(function () {
  'use strict';
  var EXEC = 'https://script.google.com/macros/s/AKfycbxNYi4QU_hW-1sqJ9BHIyZBIpM86zOVX7fRpj_fum2ORTrWacU3_eBl5OMPgO8HxEtY/exec';
  var MASUK = 'https://bkmantap.github.io/masuk/';
  var cco = /cco\.html$/.test(location.pathname);
  var alat = cco ? 'CCO' : 'RAB Desa';
  var tiket = '';
  try {
    var m = /[#&]t=([a-f0-9]{16,40})/.exec(location.hash || '');
    if (m) {
      tiket = m[1];
      sessionStorage.setItem('bk_tiket', tiket);
      history.replaceState(null, '', location.pathname + location.search); // buang tiket dari alamat
    } else {
      tiket = sessionStorage.getItem('bk_tiket') || '';
    }
  } catch (e) { /* abaikan */ }

  var lapis = null;
  function buatLapis(judul, isi, tombol) {
    if (lapis) lapis.remove();
    lapis = document.createElement('div');
    lapis.setAttribute('role', 'alertdialog');
    lapis.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#FAFAFA;display:flex;align-items:center;justify-content:center;padding:20px;font-family:Inter,Segoe UI,system-ui,sans-serif;color:#18181B';
    var kartu = document.createElement('div');
    kartu.style.cssText = 'max-width:440px;width:100%;background:#fff;border:1px solid #E4E4E7;border-radius:16px;padding:28px 24px;text-align:center;box-shadow:0 12px 32px rgba(0,0,0,.10)';
    var h = document.createElement('h1');
    h.textContent = judul;
    h.style.cssText = 'margin:0 0 8px;font-size:1.25rem;font-family:"Plus Jakarta Sans",Inter,system-ui,sans-serif';
    var p = document.createElement('p');
    p.textContent = isi;
    p.style.cssText = 'margin:0;color:#52525B;line-height:1.55;font-size:.95rem';
    kartu.appendChild(h); kartu.appendChild(p);
    if (tombol) {
      var a = document.createElement('a');
      a.href = MASUK; a.textContent = tombol;
      a.style.cssText = 'display:inline-block;margin-top:20px;padding:12px 22px;border-radius:12px;background:#2563EB;color:#fff;text-decoration:none;font-weight:700';
      kartu.appendChild(a);
    }
    lapis.appendChild(kartu);
    document.body.appendChild(lapis);
  }
  function tutupLapis() { if (lapis) { lapis.remove(); lapis = null; } }

  function kirim(peristiwa, detail) {
    if (!tiket) return;
    try {
      var u = EXEC + '?aksi=rab&t=' + encodeURIComponent(tiket) + '&a=' + encodeURIComponent(alat) +
        '&e=' + encodeURIComponent(peristiwa) + '&k=' + encodeURIComponent(String(detail || '').slice(0, 480));
      fetch(u, { mode: 'no-cors', keepalive: true, credentials: 'omit' }).catch(function () {});
    } catch (e) { /* abaikan: pencatatan tidak boleh mengganggu alat */ }
  }

  function teks(id) { var e = document.getElementById(id); return e ? (e.textContent || '').trim() : ''; }
  function nilai(sel) { var e = document.querySelector(sel); return e && e.value ? String(e.value).trim() : ''; }

  function mulaiJejak() {
    // alat dibuka (sekali per tab per alat)
    try {
      var kunci = 'bk_buka_' + alat;
      if (!sessionStorage.getItem(kunci)) { sessionStorage.setItem(kunci, '1'); kirim('buka', ''); }
    } catch (e) { kirim('buka', ''); }
    // file Excel selesai dibuat: dibaca dari pesan "Selesai." pada #status
    var sudah = false;
    function periksa() {
      var t = teks('status');
      if (/^Selesai\./.test(t)) {
        if (sudah) return;
        sudah = true;
        var b = /(\S+\.xlsx)/.exec(t);
        var jenis = document.getElementById('jenis');
        var jt = jenis && jenis.selectedOptions && jenis.selectedOptions[0] ? jenis.selectedOptions[0].textContent.trim() : '';
        var d = [];
        if (nilai('[data-d="0"]')) d.push('kegiatan=' + nilai('[data-d="0"]'));
        if (jt) d.push('jenis=' + jt);
        if (b) d.push('berkas=' + b[1]);
        if (teks('barTotal')) d.push(teks('barTotal'));
        kirim(cco ? 'buat_cco' : 'buat_excel', d.join('; '));
      } else {
        sudah = false;
      }
    }
    var s = document.getElementById('status');
    if (s) new MutationObserver(periksa).observe(s, { childList: true, characterData: true, subtree: true });
  }

  function periksaTiket(selesai) {
    var cb = 'bkCek' + Math.random().toString(36).slice(2, 10), done = false, sc, tmr;
    function akhir(hasil) {
      if (done) return;
      done = true;
      clearTimeout(tmr);
      try { delete window[cb]; } catch (e) { window[cb] = undefined; }
      window.removeEventListener('error', galat, true);
      if (sc && sc.parentNode) sc.parentNode.removeChild(sc);
      selesai(hasil);
    }
    function galat(ev) { // respons bukan skrip yang benar (mis. BK Mantap sedang gangguan): jangan menghalangi pengguna
      if (ev && ev.target === sc) akhir('gangguan');
    }
    window[cb] = function (r) { akhir(r && r.ok ? 'ok' : 'tolak'); };
    window.addEventListener('error', galat, true);
    sc = document.createElement('script');
    sc.src = EXEC + '?aksi=rab&e=cek&t=' + encodeURIComponent(tiket) + '&cb=' + cb;
    sc.onerror = function () { akhir('gangguan'); };
    document.head.appendChild(sc);
    tmr = setTimeout(function () { akhir('gangguan'); }, 8000);
  }

  function jalan() {
    if (!tiket) {
      buatLapis('Buka dari BK Mantap', 'Alat ini hanya dapat dipakai bila dibuka dari BK Mantap. Masuk dengan akun Desa Anda, lalu buka menu Perencanaan Desa dan pilih RAB Desa atau CCO.', 'Buka BK Mantap');
      return;
    }
    buatLapis('Memeriksa akses...', 'Mohon tunggu sebentar.', '');
    periksaTiket(function (hasil) {
      if (hasil === 'tolak') {
        try { sessionStorage.removeItem('bk_tiket'); } catch (e) { /* abaikan */ }
        tiket = '';
        buatLapis('Sesi sudah berakhir', 'Akses dari BK Mantap sudah tidak berlaku. Masuk kembali ke BK Mantap, lalu buka alat ini dari menu Perencanaan Desa.', 'Buka BK Mantap');
        return;
      }
      tutupLapis();
      mulaiJejak();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', jalan); else jalan();
})();
