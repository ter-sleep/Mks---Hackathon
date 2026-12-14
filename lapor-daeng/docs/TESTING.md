# Hasil Pengujian

Hasil ini hanya memuat pemeriksaan yang benar-benar dijalankan. Pembuatan konfigurasi atau Security Rules tidak dianggap sebagai bukti pengujian runtime.

## Pemeriksaan yang dijalankan

| Pemeriksaan | Hasil | Lingkup |
|---|---|---|
| `npm test` | **Lulus** — 10 tes | Validasi AI, fallback uncertain, lokasi, batas foto, skor, data simulasi, radius gabung, pemisahan simulasi, kambuh, dan perhitungan hari. |
| `npm run build` | **Lulus** | TypeScript dan Vite production build. |
| Rekap penyelesaian — `npm test -- src/lib/core.test.ts` | **Lulus — 16 tes, 14 Desember 2026** | Termasuk 3 tes baru untuk batas minggu/bulan/tahun WITA, penyelesaian berulang dan titik dibuka kembali, serta data lama tanpa tanggal. |
| Arsip selesai dan rekap — build | **Lulus, 14 Desember 2026** | TypeScript dan Vite production build. Tampilan arsip, perubahan status dengan Firebase nyata, dan refresh lintas sesi belum diuji di browser. |
| Pengiriman laporan lokal di browser | **Lulus, simulasi saja** | Form contoh, GPS ditolak/lokasi luar Makassar, pilihan manual, dan fallback uncertain diperiksa. Tidak memverifikasi Firebase, Gemini, atau penyimpanan persisten. |
| Kompresi foto dan viewport browser | **Lulus, browser simulasi** | Pada viewport 390×844, gambar PNG uji 2.939 KiB terkompresi menjadi JPEG 630 KiB. Ini bukan uji perangkat ponsel fisik. |
| Ganti kamera | **Lulus, browser dengan stream sintetis** | Kamera belakang ke depan dan sebaliknya, pemulihan saat perpindahan gagal, pemotretan, pelepasan stream, dan tombol tersembunyi ketika hanya satu kamera. Belum diuji di ponsel fisik. |
| Akses langsung `/dashboard` tanpa konfigurasi/login | **Lulus, browser lokal** | Dialihkan ke `/login`. Pemeriksaan Firestore Security Rules dan akun Firebase tanpa peran tetap belum diuji. |
| Pratinjau dan pemisahan simulasi | **Historis, browser lokal** | Pemisahan diuji pada pratinjau petugas yang lama. Setelah perubahan akses, `/pratinjau` dialihkan ke `/peta`; pengalihan baru belum diuji di browser. |
| `npm run lint` | **Belum dijalankan** | ESLint belum tersedia di dependensi project. |
| Firebase Emulator/Security Rules | **Terblokir, 14 Desember 2026** | `npm run test:rules` dicoba; unduhan emulator ditolak proxy jaringan (403). Tes batch empat dokumen tanpa login, privasi, batas foto, persetujuan, dan Rules lama belum dijalankan. |
| Uji ponsel fisik dan Firebase Hosting | **Belum dijalankan** | Belum ada project/config Firebase tim atau deployment. |
| Arsip selesai dan rekap penanganan | **Belum dijalankan** | Cek perpindahan dari peta dan daftar aktif petugas, penyimpanan setelah refresh, pembukaan kembali dari arsip, dan rekap minggu/bulan/tahun dalam WITA. |
| Filter batas kecamatan dan latar halaman laporan | **Belum dijalankan** | Periksa 15 kecamatan, zoom dan reset peta, serta tampilan desktop dan ponsel. Data batas sudah diperiksa mencakup 15 kecamatan dengan poligon tertutup. |
| Pesan kegagalan pengiriman dan build | **Lulus, 14 Desember 2026** | 21 tes unit dan build berhasil; 4 tes Rules dilewati karena emulator tidak berjalan. Bukan bukti pengiriman ke Firebase nyata. |
| Latar pinisi bersama | **Lulus, browser lokal** | Halaman login pada desktop dan Cara Kerja pada viewport 390×844 menampilkan satu latar yang tidak menangkap klik, tanpa overflow horizontal. Bukan uji ponsel fisik. |

## Kriteria F1–F7 PRD

| ID | Kriteria | Status bukti saat ini | Yang masih harus diuji |
|---|---|---|---|
| F1 | Form, lokasi, kategori, penyimpanan, dashboard | **Sebagian — form simulasi saja** | Simpan laporan riil ke Firestore, baca ulang setelah refresh, dan lihat oleh petugas. |
| F2 | Gemini JSON dan fallback uncertain | **Sebagian — fallback lokal saja** | Foto relevan/tidak relevan/gelap, respons JSON model, App Check, kegagalan API, dan laporan tetap tersimpan setelah kegagalan. |
| F3 | Gabung berdasarkan jarak/waktu/kategori; petugas memisahkan | **Sebagian — simulasi saja** | Radius lokal bawaan 100 m dapat diubah di `src/lib/triage.ts`; pemisahan juga hanya lokal. Titik contoh lama hanya punya koordinat perkiraan. Penggabungan/pemisahan Firestore dan batas waktu belum ada. |
| F4 | Kambuh sesudah titik selesai | **Belum untuk Firebase** | Tutup titik, kirim laporan baru, dan pastikan riwayat/flag kambuh persisten. |
| F5 | Skor 0–100, rincian, bobot terkonfigurasi | **Sebagian** | Skor dan perhitungan hari diuji sebagai fungsi; uji tampilan dan tanggal buka/tutup dengan Firestore nyata. Dokumen lama tanpa tanggal tutup mempertahankan nilai sebelumnya. |
| F6 | Dashboard/peta/verifikasi/perubahan status dari database | **Belum** | Firestore sungguhan, status daring/kosong/error, dan refresh lintas sesi petugas. |
| F7 | Login petugas dan perlindungan data/halaman | **Sebagian** — redirect tanpa login diperiksa; Firebase belum dikonfigurasi | Uji akun tanpa role, akun petugas, serta Rules untuk baca/tulis privasi di Firebase Emulator/project. |

**Jangan menandai F1–F7 lulus** sampai skenario kolom terakhir benar-benar dijalankan dan hasil beserta perangkat/project yang dipakai dicatat.
