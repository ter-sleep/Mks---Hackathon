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
| Firebase Emulator/Security Rules | **Terblokir, 15 Desember 2026** | `npm run test:rules` dicoba ulang pada project lokal `demo-lapor-daeng`; unduhan emulator ditolak proxy jaringan (HTTP 403) sebelum tes berjalan. Batch laporan, privasi, batas foto, persetujuan, dan regresi aturan lama belum terverifikasi di emulator. |
| Unit test triase — `npm test -- src/lib/core.test.ts` | **Lulus — 22 tes, 15 Desember 2026** | Suite mencakup skor 0–100, radius gabung bawaan 100 m dan konfigurasi, pemisahan laporan simulasi, penanda kambuh, dan perhitungan usia. Bukan bukti triase end-to-end di Firebase. |
| Batas kecamatan dan popup peta | **Sebagian, 15 Desember 2026** | `npm test`: 23 lulus, 5 tes Security Rules dilewati tanpa emulator. `npm run build` lulus; lint terblokir karena ESLint tidak tersedia. Interaksi peta di browser dan pemuatan foto di dashboard petugas belum diuji. |
| Uji ponsel fisik dan Firebase Hosting | **Lulus untuk alur dasar — dilaporkan pemilik proyek, 15 Desember 2026** | Pengiriman foto relevan di HP, temuan AI, tiket, dan penelusuran laporan di dashboard petugas. Model HP dan browser tidak dicatat. |
| Foto tidak relevan di Firebase Hosting | **Lulus — bukti tangkapan layar, 15 Desember 2026** | Request utama `generateContent` mendapat HTTP 200; Gemini mengenali tangkapan layar sebagai tidak relevan; hasil **Tidak pasti** dan tiket terbit. |
| Kondisi gagal di Firebase Hosting | **Lulus — dilaporkan pemilik proyek, 15 Desember 2026** | Foto gelap ditandai **Tidak pasti**, lokasi bisa dipilih di peta ketika GPS ditolak, dan laporan tetap tersimpan sebagai **Tidak pasti** ketika request Gemini diblokir di browser uji. |
| Akses publik di Firebase Hosting | **Lulus untuk pemeriksaan UI — dilaporkan pemilik proyek, 15 Desember 2026** | `/dashboard` terkunci tanpa login; Peta Warga hanya menampilkan lokasi perkiraan, tanpa foto, identitas, atau lokasi tepat pelapor. Ini bukan uji akses langsung ke Firestore. |
| Dashboard akun tanpa peran petugas | **Lulus — dilaporkan pemilik proyek, 15 Desember 2026** | Akun yang sudah login tetapi tidak memiliki role `officer` tidak dapat mengakses `/dashboard`. Akses langsung Firestore belum diuji. |
| Persistensi perubahan status laporan | **Lulus — dilaporkan pemilik proyek, 15 Desember 2026** | Status laporan yang diubah petugas tetap tersimpan setelah halaman di-refresh. |
| Arsip selesai dan rekap penanganan | **Belum dijalankan** | Cek perpindahan dari peta dan daftar aktif petugas, penyimpanan setelah refresh, pembukaan kembali dari arsip, dan rekap minggu/bulan/tahun dalam WITA. |
| Filter batas kecamatan dan latar halaman laporan | **Belum dijalankan** | Periksa 15 kecamatan, zoom dan reset peta, serta tampilan desktop dan ponsel. Data batas sudah diperiksa mencakup 15 kecamatan dengan poligon tertutup. |
| Pesan kegagalan pengiriman dan build | **Lulus, 14 Desember 2026** | 21 tes unit dan build berhasil; 4 tes Rules dilewati karena emulator tidak berjalan. Bukan bukti pengiriman ke Firebase nyata. |
| Latar pinisi bersama | **Lulus, browser lokal** | Halaman login pada desktop dan Cara Kerja pada viewport 390×844 menampilkan satu latar yang tidak menangkap klik, tanpa overflow horizontal. Bukan uji ponsel fisik. |

## Kriteria F1–F7 PRD

| ID | Kriteria | Status bukti saat ini | Yang masih harus diuji |
|---|---|---|---|
| F1 | Form, lokasi, kategori, penyimpanan, dashboard | **Sebagian — pengiriman di HP dan pengecekan dashboard dilaporkan lulus** | Verifikasi laporan tetap bisa dibaca setelah refresh. |
| F2 | Gemini JSON dan fallback uncertain | **Lulus untuk skenario yang dijalankan di Hosting** | Foto tidak relevan didukung tangkapan layar; foto relevan, foto gelap, dan laporan tetap tersimpan saat Gemini diblokir dilaporkan lulus. |
| F3 | Gabung berdasarkan jarak/waktu/kategori; petugas memisahkan | **Sebagian — simulasi saja** | Radius lokal bawaan 100 m dapat diubah di `src/lib/triage.ts`; pemisahan juga hanya lokal. Titik contoh lama hanya punya koordinat perkiraan. Penggabungan/pemisahan Firestore dan batas waktu belum ada. |
| F4 | Kambuh sesudah titik selesai | **Sebagian — fungsi simulasi lulus unit test** | Pengiriman Firebase membuat titik baru, jadi belum membuka kembali titik lama atau menyimpan penanda kambuh. Setelah alur Firebase tersedia, uji riwayat dan persistensi penandanya. |
| F5 | Skor 0–100, rincian, bobot terkonfigurasi | **Sebagian** | Skor dan perhitungan hari diuji sebagai fungsi; uji tampilan dan tanggal buka/tutup dengan Firestore nyata. Dokumen lama tanpa tanggal tutup mempertahankan nilai sebelumnya. |
| F6 | Dashboard/peta/verifikasi/perubahan status dari database | **Sebagian — laporan uji terlihat di dashboard petugas dan perubahan status bertahan setelah refresh** | Uji keadaan kosong/error dan refresh lintas sesi petugas. |
| F7 | Login petugas dan perlindungan data/halaman | **Sebagian — tanpa login maupun akun login tanpa peran petugas ditolak di Hosting** | Akses langsung ke Firestore untuk memverifikasi Rules. |

**Jangan menandai F1–F7 lulus** sampai skenario kolom terakhir benar-benar dijalankan dan hasil beserta perangkat/project yang dipakai dicatat.
