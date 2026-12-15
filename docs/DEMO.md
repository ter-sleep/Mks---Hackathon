# Demo 3 Menit — Lapor Daeng

## Sebelum mulai

- Gunakan data SIMULASI, bukan laporan warga sungguhan. Pastikan penanda SIMULASI terlihat.
- Siapkan browser di `/`, GPS aktif di area Makassar, atau siap memilih pin secara manual. Jangan mendemokan GPS simulasi.
- Pilih salah satu foto contoh, kategori, lalu jelaskan bahwa temuan visual menunggu verifikasi petugas.
- Pastikan `npm run dev` sudah terbuka. Jangan mengklaim login, Firestore, Gemini, penggabungan, atau deployment produksi sudah berjalan jika belum dikonfigurasi.

## Alur presentasi

| Waktu | Tindakan | Pesan |
|---|---|---|
| 0:00–0:25 | Kenalkan masalah dan tampilkan label SIMULASI. | Lapor Daeng adalah prototipe lapisan triase layanan publik, bukan integrasi Lontara+. |
| 0:25–1:05 | Isi laporan: foto contoh, kategori, deskripsi; minta GPS atau pilih pin. | Jika GPS gagal/di luar Makassar, warga memilih sendiri lokasi yang benar. |
| 1:05–1:35 | Kirim laporan dan tampilkan ringkasan/uncertain. | AI bukan penentu; foto gelap atau analisis gagal harus meminta verifikasi manusia. |
| 1:35–2:30 | Tunjukkan dashboard, peta, skor, rincian komponen, dan halaman Cara Kerja. | Petugas memeriksa bukti dan menetapkan status. Bedakan dengan jelas mana yang data contoh. |
| 2:30–3:00 | Tutup dengan batas sistem dan rencana uji. | Status integrasi Firebase, privasi Gemini, dan kriteria F1–F7 merujuk docs/TESTING.md. |

## Jika internet mati

Jalankan server Vite dan buka aplikasi **sebelum** koneksi putus; mode lokal SIMULASI tidak perlu Firebase. Ubin OpenStreetMap, Gemini, Google Sign-In, dan Firestore memerlukan internet sehingga tidak berfungsi tanpa koneksi. Lokasi manual masih dapat dicoba jika UI sudah termuat, tetapi peta dapat tampil tanpa ubin. Jangan menyebut demo offline penuh atau persistensi offline telah diuji. Jika browser/perangkat tak dapat dipertahankan tetap terbuka, gunakan tangkapan layar atau rekaman presentasi yang dibuat dan diperiksa tim sebelumnya; dokumen ini bukan bukti tangkapan layar sudah tersedia.
