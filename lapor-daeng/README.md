# Lapor Daeng
Triase laporan sampah dan drainase untuk petugas. Makassar Hackathon 2026, track Public Services.

## Status
Prototipe antarmuka. Analisis AI, data, dan login masih **SIMULASI**: belum ada Gemini maupun database, dan data hilang saat halaman dimuat ulang.

Pengecekan lokasi dilakukan di perangkat dengan geometri Kota Makassar yang disederhanakan. Sumber: [geoBoundaries IDN ADM2 (2020)](https://github.com/wmgeolab/geoBoundaries/tree/9469f09/releaseData/gbOpen/IDN/ADM2), data BPS, WFP, dan OCHA ROAP, [CC BY 3.0 IGO](https://creativecommons.org/licenses/by/3.0/igo/). Aplikasi hanya mengambil geometri Kota Makassar dari dataset tersebut.

## Menjalankan
    npm ci
    npm run dev
    npm run build

## Rencana
[docs/PRD.md](docs/PRD.md) dan [docs/PROMPTS.md](docs/PROMPTS.md).

## Deklarasi alat
Google Antigravity, GitHub Copilot, Claude. Lengkapi dengan alat yang dipakai membuat prototipe.

## Tim
Muh. Ikram Hamka (Hustler), Divia Vilsya Salsyabila R. (Hipster), Alya Nurul Ain (Hacker)
