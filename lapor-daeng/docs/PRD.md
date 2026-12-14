# PRD MVP

## Pengguna
Utama: petugas (command center, DLH, PU, kecamatan). Pendukung: warga, RT/RW.

## Kebutuhan dan kriteria selesai
| ID | Fitur | Selesai bila |
|---|---|---|
| F1 | Form lapor: foto, teks, lokasi GPS/manual, kategori | Laporan tersimpan dan muncul di dashboard |
| F2 | Analisis Gemini, keluaran JSON | Ada status uncertain; kegagalan API tidak menghilangkan laporan |
| F3 | Gabung laporan per titik (jarak, waktu, kategori) | Laporan berdekatan menjadi satu titik; petugas bisa memisahkan |
| F4 | Penanda kambuh | Laporan baru pada titik berstatus selesai ditandai |
| F5 | Skor prioritas 0-100 | Rincian komponen terlihat, bobot di satu file konfigurasi |
| F6 | Dashboard, peta, verifikasi, ubah status | Data dari database, bukan angka statis |
| F7 | Login petugas | Halaman admin dan data tidak bisa diakses tanpa peran petugas |

## Skor awal (asumsi)
35% keparahan terkonfirmasi, 25% pelapor berbeda, 15% kambuh, 15% usia laporan, 10% dekat fasilitas publik.

## Di luar MVP
Prediksi banjir, IoT, integrasi Lontara+ (menunggu izin).

## Urutan kerja
Ikuti docs/PROMPTS.md. Aturan akses data dipasang sejak awal.
