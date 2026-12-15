# Lapor Daeng

Lapor Daeng adalah prototipe triase laporan sampah dan drainase untuk petugas, di track Public Services Makassar Hackathon 2026. Aplikasi ini bukan kanal aduan resmi dan tidak terintegrasi dengan Lontara+.

## Status implementasi

- **Tanpa Firebase:** aplikasi berjalan dalam mode lokal **SIMULASI**. Laporan akan hilang saat halaman dimuat ulang; Gemini, login, dan penyimpanan persisten tidak aktif.
- **Dengan Firebase:** Firestore, dokumen foto terpisah, Google Sign-In, pemeriksaan peran petugas, AI Logic, dan Security Rules tersedia. Alur dasar sudah dicoba di Firebase Hosting; lihat [catatan pengujian](docs/TESTING.md) untuk cakupan dan batasannya.
- GPS perangkat ditolak atau di luar batas Kota Makassar? Pelapor harus menaruh pin secara manual di dalam batas kota—tidak ada titik GPS pengganti.
- Skor prioritas tetap heuristik prototipe; temuan AI hanya alat bantu dan bisa berstatus tidak pasti.

## Menjalankan mode simulasi

Jalankan perintah dari root repositori, tempat `package.json` berada.

```sh
npm ci
npm run dev
npm test
npm run build
```

Mode simulasi tidak memerlukan file `.env.local` dan memakai laporan contoh berlabel **SIMULASI**.
Form menyediakan tombol **Ambil foto** dan **Pilih dari galeri** secara
terpisah. **Ambil foto** meminta izin kamera dan menampilkan pratinjau langsung;
tekan **Potret** untuk memakai foto. Kamera web membutuhkan HTTPS atau
`http://localhost`. Jika browser menyediakan lebih dari satu kamera, gunakan
**Ganti kamera** untuk beralih tanpa menutup pratinjau. Jika izin ditolak atau
kamera tidak tersedia, pilih dari galeri. Foto JPG, PNG, atau WEBP maksimal 12 MB.
Nama kondisi dan alamat perkiraan pada contoh menggambarkan skenario simulasi,
bukan bukti kejadian atau alamat yang telah diverifikasi di lapangan.
Saat Firebase belum dikonfigurasi, Peta Warga (`/peta`) menampilkan titik
simulasi. Tautan lama `/pratinjau` dialihkan ke Peta Warga; `/dashboard`
tetap memerlukan login dan peran petugas.

## Menyiapkan Firebase

1. Buat project Firebase, Web App, Firestore Native database, dan aktifkan Google Sign-In.
2. Salin `.env.example` menjadi `.env.local` di root repositori, lalu isi
   konfigurasi Web App. Jika clone lama masih menyimpan konfigurasi di
   `lapor-daeng/.env.local`, salin ke root tanpa menimpa konfigurasi yang sudah ada.
   Namanya harus tepat `.env.local`, bukan `.env.lokal`; restart `npm run dev`
   setelah perubahan. Jangan masukkan API key Gemini atau kredensial service account di frontend.
3. Daftarkan web app di App Check menggunakan reCAPTCHA Enterprise; set site key pada `VITE_RECAPTCHA_SITE_KEY`. Aktifkan enforcement App Check untuk Firebase AI Logic dan Firestore setelah domain didaftarkan.
4. Pasang `firestore.rules` pada project. Setelah petugas pertama masuk dengan Google, buat dokumen `users/{UID}` secara manual melalui Firebase Console dengan field `role: "officer"`. Jangan memberi klien hak mengubah peran.
5. Aktifkan Firebase AI Logic dengan Gemini Developer API dan periksa ketentuan privasi serta kuota yang berlaku untuk project. Model bawaan `gemini-3.8-flash` dapat diganti melalui `VITE_GEMINI_FLASH_MODEL`.
6. Untuk Firebase Hosting, jalankan `npm run build` dari root lalu `npx firebase deploy --only hosting --project <ID_PROJECT_FIREBASE>` setelah masuk ke akun Firebase yang berwenang.

Laporan asli menyimpan foto (JPEG, maksimum 650 KiB) pada dokumen `reportPhotos` yang terpisah, sedangkan lokasi dan deskripsi ada di `privateReports`. Keduanya dan koleksi `issues` hanya dapat dibaca akun berperan petugas. Peta Warga (`/peta`) tidak memerlukan login dan membaca `publicPoints`, yang hanya menyimpan kategori dan lokasi perkiraan pada grid sekitar 1 km. Pengiriman laporan membutuhkan jaringan.

Di Peta Warga, aktifkan batas semua kecamatan lalu klik wilayah, atau pilih dari daftar untuk memperbesar dan menyaring berdasarkan pusat grid publik. Titik menampilkan label kategori yang bisa disembunyikan. Popup berisi jumlah laporan per kategori dan contoh kondisi, bukan konfirmasi kejadian. Foto contoh dari data bawaan berlabel **SIMULASI** hanya ditampilkan dalam mode simulasi. Foto asli, keterangan warga, dan temuan AI tersedia di popup dashboard petugas setelah login.

Untuk memperbarui aplikasi yang sudah dikonfigurasi, **publikasikan `firestore.rules` versi baru sebelum merilis frontend**: pengiriman baru menulis titik publik dalam batch yang sama. Laporan yang dikirim sebelum pembaruan tidak dipublikasikan otomatis.

### Jika pengiriman ditolak dengan “Missing or insufficient permissions”

Pengiriman warga menulis `issues`, `privateReports`, `reportPhotos`, dan
`publicPoints` dalam satu batch. Jika satu dokumen ditolak, **tidak ada laporan
yang tersimpan**; jangan mengubah database menjadi terbuka atau mewajibkan
warga login sebagai petugas.

1. Di Firebase Console, pilih project yang sama dengan `VITE_FIREBASE_PROJECT_ID`
   di konfigurasi lokal aplikasi.
2. Buka **Firestore Database > Rules**, salin seluruh isi `firestore.rules`
   terbaru dari root repositori, lalu klik **Publish**. Pastikan aturan
   `publicPoints` ikut dipublikasikan. Aturan terbaru juga mencakup pulau-pulau
   dalam peta Makassar yang sebelumnya berada di luar batas penyimpanan.
3. Jika masih ditolak, periksa metrik permintaan **App Check** untuk Firestore
   serta konfigurasi reCAPTCHA/domain yang digunakan, termasuk pengembangan
   lokal. Jangan membagikan token debug atau menonaktifkan perlindungan.
   Untuk `localhost`, pertahankan `VITE_RECAPTCHA_SITE_KEY` dan tambahkan
   `VITE_APPCHECK_DEBUG=true` di `.env.local`. Restart `npm run dev`, buka
   aplikasinya, lalu picu permintaan Firebase, misalnya dengan membuka Peta
   Warga. Daftarkan token dari Console browser di **App Check > Apps >
   Manage debug tokens** untuk Web App yang sama. Jangan masukkan token ke
   kode atau `.env`. Cabut token saat tidak lagi digunakan. Mode ini hanya
   aktif pada alamat loopback di server pengembangan.
4. Muat ulang aplikasi dan kirim sekali lagi. Hanya layar sukses dengan nomor
   tiket yang menandakan laporan tersimpan. Foto dan isian tidak dihapus saat gagal.

Tes aturan dapat dijalankan secara lokal dengan `npm run test:rules`; script
memakai project demo dan tidak menulis ke database produksi. Alat tes memerlukan
Node.js 24.12 atau lebih baru, Java 21 atau lebih baru, dan unduhan emulator
dari layanan Firebase. `npm test` melewati tes aturan jika
emulator tidak berjalan; hasil itu bukan bukti Rules telah lulus.

Latar laut dan kapal pinisi dipakai bersama pada semua halaman, termasuk login,
Cara Kerja, serta dashboard. Ilustrasi dekoratif tidak menangkap klik dan tidak
memakai layanan gambar eksternal.

Menu **Dashboard** dan tombol di halaman **Cara Kerja** mengarah ke `/peta`
untuk warga. Hanya akun dengan peran petugas terverifikasi yang melihat
**Dashboard Petugas** dan tautan ke `/dashboard`.

Filter kecamatan pada dashboard petugas menampilkan batas indikatif dan
memusatkan peta, termasuk jika tidak ada laporan. Batas kecamatan berasal dari
data BPS 2020 melalui [BPS/OCHA](https://data.humdata.org/dataset/cod-ab-idn),
tersedia dalam [salinan GeoJSON](https://github.com/bachtiarpanjaitan/geojson-id)
dan dibulatkan untuk tampilan; bukan batas resmi untuk pengukuran. Lisensi data
asal [CC BY 3.0 IGO](https://creativecommons.org/licenses/by/3.0/igo/).
Laporan yang kecamatannya belum ditentukan tidak akan muncul saat filter
kecamatan tertentu dipilih.

Laporan berstatus **Selesai** tidak dihapus: titik hilang dari peta dan daftar
aktif dashboard petugas, lalu tersedia di **Arsip selesai**. Petugas dapat
membuka kembali titik melalui arsip. Peta Warga tidak berubah. Rekap menampilkan laporan dan titik
yang ditangani pada minggu (Senin), bulan, dan tahun kalender berjalan, memakai
WITA. Satu titik dihitung sekali per periode dengan jumlah laporan pada
penyelesaian terakhir dalam periode itu, bukan penilaian per petugas individual.
Tanggal dan jumlah laporan saat penyelesaian disimpan dalam riwayat Firestore;
riwayat tetap dipakai ketika titik muncul kembali. Data lama memakai `closedAt`
jika tersedia; arsip tanpa tanggal valid tidak dihitung dan diberi pemberitahuan.
Mode SIMULASI tetap hanya menyimpan perubahan selama sesi aplikasi.

**Privasi AI:** Firebase AI Logic menghantar foto ke Gemini. Jika menggunakan kuota gratis Gemini Developer API, Google dapat memakai konten untuk peningkatan produk sesuai ketentuan API-nya. Form meminta persetujuan terlebih dahulu; jangan unggah wajah, pelat nomor, atau informasi pribadi.

## Pemeriksaan dan batasan yang belum dipenuhi

Lihat [PRD](docs/PRD.md) dan [urutan pengerjaan](docs/PROMPTS.md) untuk ruang lingkup. [Catatan pengujian](docs/TESTING.md) membedakan alur yang sudah diuji di Hosting dari pengujian Firestore Security Rules di emulator yang belum terverifikasi. Lihat [skenario demo](docs/DEMO.md) untuk cadangan jaringan dan [pembagian tugas Antigravity](docs/ANTIGRAVITY-HANDOFF.md) untuk pekerjaan berikutnya.

## Teknologi dan atribusi

Vite, React, TypeScript, Leaflet/OpenStreetMap, Firebase, Firebase AI Logic, Zod, dan Vitest. Batas administratif Makassar berasal dari [geoBoundaries IDN ADM2 (2020)](https://github.com/wmgeolab/geoBoundaries/tree/9469f09/releaseData/gbOpen/IDN/ADM2), data BPS, WFP, dan OCHA ROAP, berlisensi [CC BY 3.0 IGO](https://creativecommons.org/licenses/by/3.0/igo/).

**Asisten AI pengembangan yang dipakai dalam sesi ini:** GitHub Copilot. Panduan lomba mewajibkan penggunaan Antigravity sebagai platform agentic; catat dan deklarasikan penggunaan Antigravity yang benar-benar dilakukan tim, bukan penggunaan yang baru direncanakan.

## Tim

Muh. Ikram Hamka (Hustler), Divia Vilsya Salsyabila R. (Hipster), Alya Nurul Ain (Hacker)
