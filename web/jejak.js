/* Jejak penggunaan alat RAB/CCO untuk BK Mantap.
   Bekerja hanya bila alat dibuka dari BK Mantap (tautan membawa tiket di bagian #t=...).
   Tanpa tiket, skrip ini diam dan tidak mengirim apa pun. Tidak mengubah perhitungan. */
(function () {
  'use strict';
  var EXEC = 'https://script.google.com/macros/s/AKfycbxNYi4QU_hW-1sqJ9BHIyZBIpM86zOVX7fRpj_fum2ORTrWacU3_eBl5OMPgO8HxEtY/exec';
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
  if (!tiket) return;

  function kirim(peristiwa, detail) {
    try {
      var u = EXEC + '?aksi=rab&t=' + encodeURIComponent(tiket) + '&a=' + encodeURIComponent(alat) +
        '&e=' + encodeURIComponent(peristiwa) + '&k=' + encodeURIComponent(String(detail || '').slice(0, 480));
      fetch(u, { mode: 'no-cors', keepalive: true, credentials: 'omit' }).catch(function () {});
    } catch (e) { /* abaikan: pencatatan tidak boleh mengganggu alat */ }
  }

  function teks(id) { var e = document.getElementById(id); return e ? (e.textContent || '').trim() : ''; }
  function nilai(sel) { var e = document.querySelector(sel); return e && e.value ? String(e.value).trim() : ''; }

  // 1. alat dibuka (sekali per tab per alat)
  try {
    var kunci = 'bk_buka_' + alat;
    if (!sessionStorage.getItem(kunci)) { sessionStorage.setItem(kunci, '1'); kirim('buka', ''); }
  } catch (e) { kirim('buka', ''); }

  // 2. file Excel selesai dibuat: dibaca dari pesan "Selesai." pada #status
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
  function pasang() {
    var s = document.getElementById('status');
    if (!s) return;
    new MutationObserver(periksa).observe(s, { childList: true, characterData: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pasang); else pasang();
})();
