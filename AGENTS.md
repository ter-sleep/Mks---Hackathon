# Makassar Resilience AI — aturan untuk agen AI
Produk: alat triase laporan sampah dan drainase untuk petugas (pelengkap Lontara+, bukan aplikasi aduan baru). Spesifikasi: docs/PRD.md.

## Aplikasi yang berjalan
Aplikasi kanonis berada di `lapor-daeng/` dan memakai Vite, React, TypeScript, Tailwind, Firebase (Auth, Firestore, Firebase AI Logic), dan Leaflet + OpenStreetMap. Baca `lapor-daeng/AGENTS.md` sebelum mengubahnya; jangan membuat ulang proyek Next.js.

## Aturan wajib
- UI berbahasa Indonesia, form warga mobile-first.
- Firebase AI Logic di klien dilindungi App Check; jangan menaruh API key Gemini atau kredensial service account di klien. Jangan commit `.env*`, kecuali `.env.example`.
- Keluaran AI berupa JSON tervalidasi (zod), boleh "uncertain", dan selalu bisa dikoreksi petugas.
- AI tidak boleh menebak kedalaman air, koordinat, atau penyebab genangan.
- Data demo diberi label SIMULASI. Jangan mengklaim integrasi dengan Lontara+.
- Cek peran Firebase Auth dan Firestore Security Rules; lokasi/identitas pelapor tidak publik.
- Logika skor dan penggabungan berupa fungsi murni dengan unit test.
- Sebelum selesai: npm run lint, npm test, npm run build.
