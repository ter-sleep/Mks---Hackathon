# Prompt berurutan (Antigravity / Copilot mode Agent)
Satu prompt, uji, commit, lalu lanjut.
1. Hapus confidence buatan. Tampilkan hanya kategori, temuan, dan status uncertain. Hapus lokasi GPS simulasi: jika GPS gagal atau di luar Makassar, minta warga memilih di peta.
2. Ganti generateSimulatedAiAnalysis dengan Firebase AI Logic (model Gemini Flash terbaru yang tersedia), App Check, keluaran JSON tervalidasi. Jika gagal, laporan tetap tersimpan dengan status uncertain.
3. Pindahkan data dari state React ke Firestore. Foto dikompres di klien (di bawah 700 KB) dan disimpan di dokumen terpisah. Seed data berlabel SIMULASI.
4. Tambah Firebase Auth untuk petugas, lindungi /dashboard, dan tulis Firestore Security Rules. Identitas dan lokasi asli pelapor tidak bisa dibaca publik.
5. Perbaiki triase: radius gabung 100 m dan bisa dikonfigurasi, petugas bisa memisahkan laporan, usia dihitung dari tanggal. Pasang vitest untuk skor, gabung, dan kambuh.
6. Deploy ke Firebase Hosting, uji di ponsel, perbaiki error dan keadaan kosong.
