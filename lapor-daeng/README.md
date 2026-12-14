# Lapor Daeng
Triase laporan sampah dan drainase untuk petugas. Makassar Hackathon 2026, track Public Services.

## Status
Prototipe antarmuka. Data dan login masih **SIMULASI**: data hilang saat halaman dimuat ulang. Foto asli dapat dianalisis apabila Firebase AI Logic dan App Check sudah disiapkan. Foto contoh tidak dikirim ke Gemini.

Pengecekan lokasi dilakukan di perangkat dengan geometri Kota Makassar yang disederhanakan. Sumber: [geoBoundaries IDN ADM2 (2020)](https://github.com/wmgeolab/geoBoundaries/tree/9469f09/releaseData/gbOpen/IDN/ADM2), data BPS, WFP, dan OCHA ROAP, [CC BY 3.0 IGO](https://creativecommons.org/licenses/by/3.0/igo/). Aplikasi hanya mengambil geometri Kota Makassar dari dataset tersebut.

## Menjalankan
    npm ci
    npm run dev
    npm run build

## Firebase AI Logic
Salin `.env.example` ke `.env.local` dan isi konfigurasi Web App Firebase beserta site key reCAPTCHA Enterprise (bukan API key Gemini). Aktifkan Firebase AI Logic dengan Gemini Developer API dan daftarkan domain aplikasi di App Check. Model bawaan `gemini-3.8-flash` dapat diganti melalui `VITE_GEMINI_FLASH_MODEL` bila ketersediaan model proyek berubah. Tanpa konfigurasi atau saat analisis gagal, aplikasi menandai hasil tidak pasti.

## Rencana
[docs/PRD.md](docs/PRD.md) dan [docs/PROMPTS.md](docs/PROMPTS.md).

## Deklarasi alat
Google Antigravity, GitHub Copilot, Claude. Lengkapi dengan alat yang dipakai membuat prototipe.

## Tim
Muh. Ikram Hamka (Hustler), Divia Vilsya Salsyabila R. (Hipster), Alya Nurul Ain (Hacker)
