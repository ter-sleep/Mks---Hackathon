import { FirebaseError } from "firebase/app";

export function reportSubmissionError(reason: unknown): string {
  if (reason instanceof FirebaseError) {
    if (reason.code === "permission-denied") {
      return "Firebase menolak izin penyimpanan. Laporan belum tersimpan. Administrator perlu mempublikasikan firestore.rules terbaru pada project yang digunakan dan memeriksa konfigurasi App Check. Warga tidak perlu login sebagai petugas.";
    }
    if (reason.code === "unavailable") {
      return "Layanan penyimpanan belum dapat dihubungi. Periksa koneksi internet, lalu coba kirim kembali. Isian dan foto tetap tersedia.";
    }
  }
  return reason instanceof Error ? reason.message : "Laporan gagal disimpan.";
}
