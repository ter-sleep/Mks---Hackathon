# Lapor Daeng — aturan untuk agen AI
Produk: alat triase laporan sampah dan drainase untuk petugas (pelengkap Lontara+, bukan aplikasi aduan baru). Spesifikasi: docs/PRD.md.

## Stack
Vite, React, TypeScript strict, Tailwind, Firebase (Auth, Firestore, Hosting), Firebase AI Logic (Gemini), Leaflet.

## Aturan wajib
- UI berbahasa Indonesia, form warga mobile-first.
- Gemini dipanggil lewat Firebase AI Logic dengan App Check; jangan taruh API key Gemini di kode atau env klien.
- Keluaran AI berupa JSON tervalidasi (zod), boleh "uncertain", dan selalu bisa dikoreksi petugas.
- AI tidak boleh menebak kedalaman air, koordinat, atau penyebab genangan.
- Data demo diberi label SIMULASI. Jangan mengklaim integrasi dengan Lontara+.
- Cek peran di server dan security rules; lokasi/identitas pelapor tidak publik.
- Logika skor dan penggabungan berupa fungsi murni dengan unit test.
- Sebelum selesai: npm run lint, npm run build.
