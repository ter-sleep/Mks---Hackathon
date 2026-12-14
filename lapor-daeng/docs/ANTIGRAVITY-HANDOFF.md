# Pembagian Tugas — Antigravity Free

Panduan Teknis Lomba (bagian Luaran Wajib Peserta) mensyaratkan penggunaan Google technology dan Antigravity sebagai platform agentic development; ia **tidak** mensyaratkan langganan berbayar. Google menyediakan paket individual gratis, dengan kuota dan pilihan model lebih rendah daripada Google AI Pro/Ultra. Kuota dapat berubah dan Google tidak menjanjikan jumlah prompt tetap; periksa indikator kuota/model yang tersedia langsung di Antigravity sebelum memilih satu tugas.

Sumber: [Google Antigravity Plans](https://antigravity.google/docs/plans), [Pricing](https://antigravity.google/pricing/), serta *Panduan Makassar Hackathon 2026* yang dibagikan tim. Minta panitia mengonfirmasi bila ada interpretasi tambahan tentang paket akun gratis.

## Prompt singkat berurutan

Kerjakan satu prompt, jalankan tes terkait, simpan commit dan catat pemakaian alat. Jangan paste rahasia, kunci Firebase, email/wajah warga, atau foto lapangan asli.

1. **Satu fitur teknis kecil:** “Baca `AGENTS.md`, `docs/PRD.md`, `src/context/ResilienceContext.tsx`, `src/lib/utils.ts`, dan `docs/TESTING.md`. Kerjakan F3/F4/F5 sebagai fungsi triase murni di satu modul: penggabungan radius awal 100 m yang dapat dikonfigurasi, pemisahan satu laporan oleh petugas, kambuh setelah Selesai, dan usia dari tanggal. Tambahkan tes Vitest batas radius, kategori, kasus selesai/kambuh, dan beda tanggal. Jangan menyentuh Auth, Security Rules, foto, atau mengklaim Firebase nyata; jalankan tes dan build, lalu laporkan batasan.”
2. **Keamanan runtime:** “Jalankan Firestore Emulator terhadap `firestore.rules`. Tambah tes akses warga tanpa login, akun bukan petugas, akun ber-role officer, laporan/foto >650 KiB, serta batch atomic tiga dokumen. Ubah Rules hanya jika tes membuktikan masalah; laporkan hasil emulator, jangan mengubah status PASS untuk tes yang tak bisa berjalan.”
3. **Uji perangkat dan deploy:** setelah tim memberikan project ID/domain yang aman melalui konfigurasi lokal, bukan chat/commit, coba tes alur Firebase/Auth/App Check dan build Hosting. Jangan deploy ke project produksi tanpa persetujuan pemilik. Catat tipe ponsel/browser dan pengujian nyata.
4. **Dokumentasi:** perbarui README/Cara Kerja/DEMO agar selaras dengan fitur yang sudah diuji. Isi tabel F1–F7 hanya memakai hasil tes yang dijalankan. Siapkan cadangan presentasi lokal dan dokumentasikan aplikasi serta model/versi yang betul-betul dipakai.

Task 1 dan 2 bisa berjalan di paket gratis dengan prompt pendek, tugas sempit, dan tes lokal. Jika kuota mingguan habis, lanjutkan saat kuota pulih atau kerjakan tes/dokumentasi secara manual—tidak perlu membeli langganan hanya untuk memenuhi penggunaan platform.
