# Makassar Resilience AI — aturan untuk agen AI
Produk: alat triase laporan sampah dan drainase untuk petugas (pelengkap Lontara+, bukan aplikasi aduan baru). Spesifikasi: docs/PRD.md.

## Stack
Next.js (App Router), TypeScript strict, Tailwind, Firebase (Auth, Firestore, Storage), Gemini API, Leaflet + OpenStreetMap.

## Aturan wajib
- UI berbahasa Indonesia, form warga mobile-first.
- GEMINI_API_KEY hanya dipakai di server. Jangan commit .env*, kecuali .env.example.
- Keluaran AI berupa JSON tervalidasi (zod), boleh "uncertain", dan selalu bisa dikoreksi petugas.
- AI tidak boleh menebak kedalaman air, koordinat, atau penyebab genangan.
- Data demo diberi label SIMULASI. Jangan mengklaim integrasi dengan Lontara+.
- Cek peran di server dan security rules; lokasi/identitas pelapor tidak publik.
- Logika skor dan penggabungan berupa fungsi murni dengan unit test.
- Sebelum selesai: npm run lint, npm test, npm run build.
