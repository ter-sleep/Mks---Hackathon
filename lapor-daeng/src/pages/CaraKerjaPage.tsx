import { Link } from "react-router-dom";
import {
  ArrowDown,
  ArrowRight,
  BarChart3,
  Camera,
  CheckCircle2,
  Layers,
  Lock,
  RotateCcw,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/context/AuthContext";

const FIVE_STEPS = [
  {
    step: "1",
    title: "Lapor",
    subtitle: "foto, teks, lokasi",
    icon: Camera,
    desc: "Warga mengirim laporan cepat dari ponsel dengan foto kondisi lapangan dan titik lokasi.",
  },
  {
    step: "2",
    title: "Analisis Gemini",
    subtitle: "kategori, temuan visual",
    icon: Sparkles,
    desc: "AI membantu merangkum kategori dan temuan visual awal tanpa menebak hal di luar foto.",
  },
  {
    step: "3",
    title: "Gabungkan",
    subtitle: "per titik",
    icon: Layers,
    desc: "Laporan berdekatan pada kategori yang sama otomatis disatukan agar tidak menumpuk di antrean.",
  },
  {
    step: "4",
    title: "Skor prioritas",
    subtitle: "0–100",
    icon: BarChart3,
    desc: "Sistem menghitung skor terbuka dari 5 bobot sehingga alasan urutan langsung terlihat.",
  },
  {
    step: "5",
    title: "Verifikasi petugas",
    subtitle: "ubah status",
    icon: CheckCircle2,
    desc: "Petugas OPD memeriksa bukti, mengoreksi AI bila perlu, lalu menetapkan tindak lanjut.",
  },
];

const THREE_DIFFERENTIATORS = [
  {
    number: "1",
    title: "Gabung laporan",
    icon: Layers,
    body: "Menurut jarak, waktu, dan kategori menjadi satu titik masalah. Sepuluh warga yang memotret selokan yang sama tetap terhitung sebagai satu titik prioritas tinggi—bukan sepuluh tiket terpisah.",
  },
  {
    number: "2",
    title: "Tandai muncul kembali",
    icon: RotateCcw,
    body: "Titik yang dilaporkan lagi setelah berstatus selesai otomatis ditandai Muncul kembali sehingga pola masalah berulang lebih cepat terlihat untuk perbaikan permanen.",
  },
  {
    number: "3",
    title: "Prioritas transparan",
    icon: BarChart3,
    body: "Alasan skor terlihat dan bobot dapat diubah oleh OPD sesuai kebutuhan lapangan (misalnya saat musim hujan vs hari biasa).",
  },
];

export function CaraKerjaPage() {
  const { isOfficer } = useAuth();
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="space-y-3 text-center">
        <div className="inline-flex items-center gap-2">
          <Badge variant="simulasi">Data SIMULASI</Badge>
          <Badge variant="teal">Arsitektur Lapisan Triase</Badge>
        </div>
        <h1 className="mx-auto max-w-3xl font-serif text-3xl font-extrabold tracking-tight text-[#0B3A5B] sm:text-4xl">
          Lima Langkah dari Laporan Warga sampai Keputusan Petugas
        </h1>
        <p className="mx-auto max-w-2xl text-sm text-[#5B6B7B] sm:text-base">
          Lapor Daeng bukan aplikasi aduan baru, melainkan lapisan
          prioritas di atas aduan yang sudah ada untuk membantu petugas layanan
          publik mengambil keputusan lebih cepat dan transparan.
        </p>
      </div>

      {/* Alur horizontal 5 langkah dengan panah */}
      <Card className="border-2 border-[#0B3A5B] bg-white p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-serif text-lg font-bold text-[#0B3A5B]">
            Alur Triase Cerdas
          </h2>
          <Badge variant="simulasi">Data SIMULASI</Badge>
        </div>

        <div className="flex flex-col items-stretch gap-3 lg:flex-row lg:items-center lg:gap-2">
          {FIVE_STEPS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="flex flex-1 flex-col items-center lg:flex-row lg:items-center"
              >
                <div className="flex h-full w-full flex-col rounded-2xl border-2 border-[#0B3A5B]/25 bg-[#EEF3F6] p-4">
                  <div className="flex items-center justify-between">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0B3A5B] text-xs font-bold text-white">
                      {item.step}
                    </span>
                    <Icon className="h-5 w-5 text-[#1A8A7E]" />
                  </div>
                  <h3 className="mt-3 font-serif text-base font-bold text-[#0B3A5B]">
                    {item.title}
                  </h3>
                  <p className="text-xs font-semibold text-[#1A8A7E]">
                    ({item.subtitle})
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-[#5B6B7B]">
                    {item.desc}
                  </p>
                </div>

                {idx < FIVE_STEPS.length - 1 && (
                  <div
                    aria-hidden="true"
                    className="flex shrink-0 items-center justify-center py-1 text-[#0B3A5B] lg:px-1.5 lg:py-0"
                  >
                    <ArrowRight className="hidden h-5 w-5 lg:block" />
                    <ArrowDown className="h-5 w-5 lg:hidden" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      {/* Tiga pembeda dalam 3 kartu bernomor */}
      <section aria-label="Tiga pembeda utama" className="space-y-4">
        <h2 className="font-serif text-2xl font-bold text-[#0B3A5B]">
          Tiga Pembeda Utama
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {THREE_DIFFERENTIATORS.map((diff) => {
            const Icon = diff.icon;
            return (
              <Card
                key={diff.number}
                className="border-2 border-[#0B3A5B] bg-white"
              >
                <CardHeader className="pb-2">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B3A5B] font-serif text-lg font-extrabold text-white">
                      {diff.number}
                    </span>
                    <Icon className="h-5 w-5 text-[#1A8A7E]" />
                  </div>
                  <CardTitle className="text-lg">{diff.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-[#5B6B7B]">
                    {diff.body}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Kartu Batas AI & Kartu Privasi */}
      <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <Card className="border-2 border-[#0B3A5B] bg-[#EEF3F6]">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B3A5B] text-white">
                <ShieldAlert className="h-5 w-5 text-[#F2A900]" />
              </span>
              <CardTitle>Batas AI</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm text-[#0B3A5B]">
            <div className="rounded-xl bg-white p-3">
              <p className="font-semibold">
                • Boleh menjawab &ldquo;tidak pasti&rdquo;
              </p>
              <p className="mt-0.5 text-xs text-[#5B6B7B]">
                Jika foto gelap, kabur, atau ambigu, sistem menandai status{" "}
                <em>Tidak pasti, menunggu verifikasi petugas</em> alih-alih
                memaksa tebakan.
              </p>
            </div>
            <div className="rounded-xl bg-white p-3">
              <p className="font-semibold">
                • Tidak menebak kedalaman air, koordinat, atau penyebab
              </p>
              <p className="mt-0.5 text-xs text-[#5B6B7B]">
                AI hanya mendeskripsikan temuan visual yang terlihat di foto dan
                membantu pengelompokan kategori awal.
              </p>
            </div>
            <div className="rounded-xl bg-white p-3">
              <p className="font-semibold">
                • Petugas dapat mengoreksi semua hasil
              </p>
              <p className="mt-0.5 text-xs text-[#5B6B7B]">
                AI hanya alat bantu. Keputusan akhir, verifikasi lapangan, dan
                koreksi hasil AI selalu berada di tangan petugas berwenang.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-2 border-[#0B3A5B] bg-[#DCEAE5]/60">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1A8A7E] text-white">
                <Lock className="h-5 w-5" />
              </span>
              <CardTitle>Privasi</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm text-[#0B3A5B]">
            <div className="rounded-xl bg-white p-3">
              <p className="font-semibold">
                • Identitas pelapor hanya untuk petugas berwenang
              </p>
              <p className="mt-0.5 text-xs text-[#5B6B7B]">
                Di tampilan daftar dan galeri klaster, pelapor ditampilkan
                secara anonim (misalnya &ldquo;Pelapor 1 dari 4&rdquo;).
              </p>
            </div>
            <div className="rounded-xl bg-white p-3">
              <p className="font-semibold">• Lokasi publik dikaburkan</p>
              <p className="mt-0.5 text-xs text-[#5B6B7B]">
                Dashboard warga hanya menampilkan kategori dan lokasi perkiraan
                pada grid sekitar 1 km. Foto, alamat persis, dan catatan petugas
                tidak ditampilkan.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              <Button asChild size="sm">
                <Link to="/">Coba Halaman Lapor</Link>
              </Button>
              <Button asChild size="sm" variant="navy">
                <Link to={isOfficer ? "/dashboard" : "/peta"}>
                  {isOfficer ? "Buka Dashboard Petugas" : "Buka Dashboard"}
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
