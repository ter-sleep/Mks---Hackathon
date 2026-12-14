# Hasil Pengujian

Hasil ini hanya memuat pemeriksaan yang benar-benar dijalankan. Pembuatan konfigurasi atau Security Rules tidak dianggap sebagai bukti pengujian runtime.

## Pemeriksaan yang dijalankan

| Pemeriksaan | Hasil | Lingkup |
|---|---|---|
| `npm test` | **Lulus** — 5 tes | Bentuk/ukuran keluaran AI, fallback uncertain, titik Makassar dan luar kota, batas ukuran foto, skor dasar 0–100. |
| `npm run build` | **Lulus** | TypeScript dan Vite production build. |
| Pengiriman laporan lokal di browser | **Lulus, simulasi saja** | Form contoh, GPS ditolak/lokasi luar Makassar, pilihan manual, dan fallback uncertain diperiksa. Tidak memverifikasi Firebase, Gemini, atau penyimpanan persisten. |
| Kompresi foto dan viewport browser | **Lulus, browser simulasi** | Pada viewport 390×844, gambar PNG uji 2.939 KiB terkompresi menjadi JPEG 630 KiB. Ini bukan uji perangkat ponsel fisik. |
| Akses langsung `/dashboard` tanpa konfigurasi/login | **Lulus, browser lokal** | Dialihkan ke `/login`. Pemeriksaan Firestore Security Rules dan akun Firebase tanpa peran tetap belum diuji. |
| `npm run lint` | **Belum dijalankan** | ESLint belum tersedia di dependensi project. |
| Firebase Emulator/Security Rules | **Belum dijalankan** | Butuh Firebase CLI dan emulator; jangan menyimpulkan aturan telah lolos validasi emulator. |
| Uji ponsel fisik dan Firebase Hosting | **Belum dijalankan** | Belum ada project/config Firebase tim atau deployment. |

## Kriteria F1–F7 PRD

| ID | Kriteria | Status bukti saat ini | Yang masih harus diuji |
|---|---|---|---|
| F1 | Form, lokasi, kategori, penyimpanan, dashboard | **Sebagian — form simulasi saja** | Simpan laporan riil ke Firestore, baca ulang setelah refresh, dan lihat oleh petugas. |
| F2 | Gemini JSON dan fallback uncertain | **Sebagian — fallback lokal saja** | Foto relevan/tidak relevan/gelap, respons JSON model, App Check, kegagalan API, dan laporan tetap tersimpan setelah kegagalan. |
| F3 | Gabung berdasarkan jarak/waktu/kategori; petugas memisahkan | **Belum** | Penggabungan Firestore, radius konfigurabel 100 m, dan pemisahan laporan. |
| F4 | Kambuh sesudah titik selesai | **Belum untuk Firebase** | Tutup titik, kirim laporan baru, dan pastikan riwayat/flag kambuh persisten. |
| F5 | Skor 0–100, rincian, bobot terkonfigurasi | **Sebagian** | Unit test saat ini hanya menguji batas 0 dan 100; uji kasus berbobot dan tampilan seluruh rincian. |
| F6 | Dashboard/peta/verifikasi/perubahan status dari database | **Belum** | Firestore sungguhan, status daring/kosong/error, dan refresh lintas sesi petugas. |
| F7 | Login petugas dan perlindungan data/halaman | **Sebagian** — redirect tanpa login diperiksa; Firebase belum dikonfigurasi | Uji akun tanpa role, akun petugas, serta Rules untuk baca/tulis privasi di Firebase Emulator/project. |

**Jangan menandai F1–F7 lulus** sampai skenario kolom terakhir benar-benar dijalankan dan hasil beserta perangkat/project yang dipakai dicatat.
