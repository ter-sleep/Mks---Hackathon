# Prompt berurutan (Antigravity / Copilot mode Agent)

Aplikasi Vite/React berada di root repositori. Lihat
[pembagian tugas Antigravity](ANTIGRAVITY-HANDOFF.md) dan
[hasil pengujian](TESTING.md) sebelum memilih tugas berikutnya.

Satu prompt, uji, commit, lalu lanjut.
0. Baca AGENTS.md, docs/PRD.md, dan seluruh src. Jangan ubah kode. Laporkan selisih antara PRD dan kode, lalu rencanakan per prompt.
1. Hapus confidence buatan. Tampilkan hanya kategori, temuan, dan status uncertain. Hapus lokasi GPS simulasi: jika GPS gagal atau di luar Makassar, minta warga memilih di peta.
2. Ganti generateSimulatedAiAnalysis dengan Firebase AI Logic (model Gemini Flash terbaru yang tersedia), App Check, keluaran JSON tervalidasi. Jika gagal, laporan tetap tersimpan dengan status uncertain.
3. Pindahkan data dari state React ke Firestore. Foto dikompres di klien (di bawah 700 KB) dan disimpan di dokumen terpisah. Seed data berlabel SIMULASI. tulis Security Rules sekaligus, jangan biarkan database terbuka.
4. Tambah Firebase Auth untuk petugas, lindungi /dashboard, dan tulis Firestore Security Rules. Identitas dan lokasi asli pelapor tidak bisa dibaca publik.
5. Perbaiki triase: radius gabung 100 m dan bisa dikonfigurasi, petugas bisa memisahkan laporan, usia dihitung dari tanggal. Pasang vitest untuk skor, gabung, dan kambuh.
6. Deploy ke Firebase Hosting, uji di ponsel, perbaiki error dan keadaan kosong.
7. Uji semua kriteria F1–F7 di PRD, termasuk foto tidak relevan, foto gelap, GPS ditolak, Gemini gagal, dan akses dashboard tanpa login. Buat tabel hasil di docs/TESTING.md. Jangan tandai lulus kalau belum dijalankan.
8. Perbarui README, halaman Cara Kerja, dan label SIMULASI sesuai kondisi nyata. Buat docs/DEMO.md berisi skenario demo 3 menit dan cadangan jika internet mati.
