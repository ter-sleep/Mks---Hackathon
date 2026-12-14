# Prompt berurutan untuk Copilot Chat (mode Agent)
Satu prompt satu kali jalan; uji dan commit sebelum lanjut.
1. Buat proyek Next.js TypeScript + Tailwind di folder ini tanpa menimpa README, AGENTS.md, docs. Pasang vitest dan zod.
2. Buat tipe Report dan Spot, lalu fungsi murni penggabungan, kambuh, dan skor sesuai docs/PRD.md beserta unit test.
3. Siapkan Firebase client/admin dari env, plus security rules Firestore dan Storage per peran.
4. Buat form lapor mobile-first dengan upload foto, GPS, dan pilih titik di peta.
5. Buat route server analisis Gemini dengan output JSON tervalidasi dan fallback jika gagal.
6. Buat dashboard petugas: login, peta, daftar prioritas, detail, ubah status.
7. Buat seed data SIMULASI.
8. Audit keamanan dan keadaan error; perbaiki temuan; jalankan lint, test, build.
