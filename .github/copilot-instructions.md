# Instruksi proyek
Ikuti `AGENTS.md` dan `docs/PRD.md`. Jangan menulis ulang aplikasi; lanjutkan kode yang ada.
- Aplikasi berada di root repositori dan memakai Vite, React, TypeScript strict, serta Tailwind. Teks antarmuka Bahasa Indonesia.
- Gunakan Firebase AI Logic dengan App Check; jangan simpan API key Gemini atau kredensial service account di klien. Jangan pernah commit secret.
- Validasi semua input, tipe dan ukuran file. Cek peran Firebase Auth dan Firebase Security Rules.
- AI tidak boleh mengarang koordinat, kedalaman air, atau penyebab genangan. Sediakan status uncertain.
- Data contoh wajib berlabel SIMULASI. Jangan buat tombol tanpa fungsi.
- Jangan mengklaim integrasi Lontara+.
- Tulis test untuk skor prioritas dan penggabungan laporan.
- Kerjakan satu fitur per perubahan, lalu jalankan `npm test` dan `npm run build`.
