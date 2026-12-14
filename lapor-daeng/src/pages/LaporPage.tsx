import React, { useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Compass,
  Droplets,
  HelpCircle,
  Lock,
  MapPin,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { MiniPickerMap } from "@/components/MiniPickerMap";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { SubmitReportResult, useResilience } from "@/context/ResilienceContext";
import { MAKASSAR_CENTER } from "@/data/mockIssues";
import { MOCK_PHOTOS } from "@/data/mockPhotos";
import { cn, formatConfidenceLabel } from "@/lib/utils";
import type { IssueCategory } from "@/types/resilience";

function inferMakassarLocation(coords: [number, number]): {
  address: string;
  district: string;
} {
  const [lat, lng] = coords;
  if (lat > -5.125 && lng > 119.47) {
    return {
      address: "Sekitar Jl. Perintis Kemerdekaan, Daya",
      district: "Biringkanaya",
    };
  }
  if (lng > 119.465 && lat <= -5.145) {
    return {
      address: "Sekitar Jl. Antang Raya",
      district: "Manggala",
    };
  }
  if (lat < -5.168 && lng < 119.44) {
    return {
      address: "Sekitar Jl. Sultan Alauddin",
      district: "Tamalate",
    };
  }
  if (lat < -5.158 && lng >= 119.44) {
    return {
      address: "Sekitar Jl. Hertasning / Rappocini",
      district: "Rappocini",
    };
  }
  if (lng < 119.42 && lat > -5.148) {
    return {
      address: "Sekitar Jl. Pasar Terong / Ujung Pandang",
      district: "Makassar",
    };
  }
  if (lng < 119.42 && lat <= -5.148) {
    return {
      address: "Sekitar Jl. Cendrawasih",
      district: "Mariso",
    };
  }
  return {
    address: "Sekitar Jl. Pengayoman, Panakkukang",
    district: "Panakkukang",
  };
}

export function LaporPage() {
  const { submitCitizenReport } = useResilience();
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [photoUrl, setPhotoUrl] = useState<string>("");
  const [photoName, setPhotoName] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [coords, setCoords] = useState<[number, number] | null>(null);
  const [address, setAddress] = useState<string>("");
  const [district, setDistrict] = useState<string>("");
  const [category, setCategory] = useState<IssueCategory | null>(null);

  const [formError, setFormError] = useState<string>("");
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [mapModalOpen, setMapModalOpen] = useState<boolean>(false);
  const [draftCoords, setDraftCoords] =
    useState<[number, number]>(MAKASSAR_CENTER);

  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [submittedResult, setSubmittedResult] =
    useState<SubmitReportResult | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setFormError("Mohon unggah berkas foto (JPG, PNG, atau WEBP).");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPhotoUrl(reader.result);
        setPhotoName(file.name);
        setFormError("");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSelectSamplePhoto = (
    url: string,
    name: string,
    suggestedCategory?: IssueCategory
  ) => {
    setPhotoUrl(url);
    setPhotoName(name);
    if (!category && suggestedCategory) {
      setCategory(suggestedCategory);
    }
    setFormError("");
  };

  const applyLocation = (nextCoords: [number, number], sourceLabel: string) => {
    const info = inferMakassarLocation(nextCoords);
    setCoords(nextCoords);
    setAddress(info.address);
    setDistrict(info.district);
    setFormError("");
    showToast({
      title: "Lokasi dipilih",
      description: `${info.address} (${info.district}) via ${sourceLabel}.`,
      variant: "info",
    });
  };

  const handleUseGps = () => {
    setIsLocating(true);
    setFormError("");

    const fallbackSimulasiGps = () => {
      // Simulasi titik di Jl. Pengayoman agar mudah diuji penggabungan klaster
      const simCoords: [number, number] = [-5.1544, 119.4421];
      setTimeout(() => {
        setIsLocating(false);
        applyLocation(simCoords, "GPS Simulasi Makassar");
      }, 450);
    };

    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = Number(pos.coords.latitude.toFixed(5));
          const lng = Number(pos.coords.longitude.toFixed(5));
          // Jika perangkat berada di luar Makassar saat demo, gunakan simulasi area Makassar
          const inMakassarBox =
            lat > -5.25 && lat < -5.05 && lng > 119.35 && lng < 119.56;
          setIsLocating(false);
          if (inMakassarBox) {
            applyLocation([lat, lng], "GPS Perangkat");
          } else {
            applyLocation([-5.1544, 119.4421], "GPS Simulasi Makassar");
          }
        },
        () => {
          fallbackSimulasiGps();
        },
        { timeout: 1500 }
      );
    } else {
      fallbackSimulasiGps();
    }
  };

  const handleOpenMapModal = () => {
    setDraftCoords(coords ?? [-5.1542, 119.4418]);
    setMapModalOpen(true);
  };

  const handleConfirmMapLocation = () => {
    setMapModalOpen(false);
    applyLocation(draftCoords, "Pin Peta");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!photoUrl) {
      setFormError(
        "Foto kondisi lapangan wajib diunggah agar petugas dapat memverifikasi."
      );
      return;
    }
    if (!coords) {
      setFormError(
        "Lokasi kejadian wajib diisi menggunakan GPS atau pilih di peta."
      );
      return;
    }
    if (!category) {
      setFormError(
        "Pilih salah satu kategori laporan: Sampah, Drainase, atau Lainnya."
      );
      return;
    }

    setFormError("");
    setIsAnalyzing(true);

    window.setTimeout(() => {
      const result = submitCitizenReport({
        photoUrl,
        photoName,
        description,
        coords,
        address,
        district,
        category,
      });
      setIsAnalyzing(false);
      setSubmittedResult(result);
      showToast({
        title: `Laporan ${result.ticketNumber} terkirim`,
        description: result.mergedWithExisting
          ? `Digabung ke titik ${result.pointName} (Data SIMULASI).`
          : `Masuk sebagai titik baru ${result.pointName} (Data SIMULASI).`,
        variant: "success",
      });
    }, 1050);
  };

  const handleReset = () => {
    setPhotoUrl("");
    setPhotoName("");
    setDescription("");
    setCoords(null);
    setAddress("");
    setDistrict("");
    setCategory(null);
    setFormError("");
    setSubmittedResult(null);
  };

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center px-4 py-7 sm:py-10">
      {/* Header halaman */}
      <div className="mb-6 max-w-md text-center">
        <div className="mb-2 inline-flex items-center gap-2">
          <Badge variant="simulasi">Data SIMULASI</Badge>
          <Badge variant="teal">Lapisan Triase Layanan Publik</Badge>
        </div>
        <h1 className="font-serif text-3xl font-extrabold tracking-tight text-[#0B3A5B] sm:text-4xl">
          Lapor dalam Hitungan Detik
        </h1>
        <p className="mt-2 text-sm text-[#5B6B7B] sm:text-base">
          Foto, lokasi, kirim. Selesai kurang dari 2 menit.
        </p>
      </div>

      {/* Kartu bingkai ponsel maks ±420px */}
      <section
        aria-label="Formulir Lapor Ponsel"
        className="w-full max-w-[420px] rounded-[30px] border-[3px] border-[#0B3A5B] bg-white p-4 shadow-[0_14px_36px_rgba(11,58,91,0.12)] sm:p-5"
      >
        {/* Top bar gaya ponsel */}
        <div className="mb-4 flex items-center justify-between border-b border-[#0B3A5B]/15 pb-3">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#1A8A7E]" />
            <h2 className="font-serif text-base font-bold text-[#0B3A5B]">
              Lapor (ponsel)
            </h2>
          </div>
          <Badge variant="simulasi">Data SIMULASI</Badge>
        </div>

        {/* Loading skeleton saat proses analisis AI */}
        {isAnalyzing ? (
          <div className="space-y-4 py-4" aria-live="polite">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0B3A5B]">
              <Sparkles className="h-4 w-4 animate-spin text-[#1A8A7E]" />
              <span>Menyimpan tiket & menjalankan Analisis AI...</span>
            </div>
            <Skeleton className="h-24 w-full rounded-2xl" />
            <Skeleton className="h-32 w-full rounded-2xl" />
            <Skeleton className="h-10 w-2/3 rounded-xl" />
          </div>
        ) : submittedResult ? (
          /* Layar sukses setelah kirim */
          <div className="space-y-4" aria-live="polite">
            <div className="rounded-2xl border-2 border-[#1A8A7E] bg-[#E6F4F2] p-4 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-[#1A8A7E]" />
              <p className="mt-2 text-xs font-semibold uppercase tracking-wider text-[#11635A]">
                Nomor Tiket Simulasi
              </p>
              <p className="mt-0.5 font-serif text-2xl font-extrabold text-[#0B3A5B]">
                {submittedResult.ticketNumber}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[#0B3A5B]">
                Terima kasih, laporan Anda akan digabungkan dengan laporan lain
                di titik yang sama.
              </p>
              <p className="mt-2 rounded-lg bg-white/80 px-3 py-1.5 text-xs font-medium text-[#0B3A5B]">
                {submittedResult.mergedWithExisting
                  ? `Digabungkan ke klaster: ${submittedResult.pointName}`
                  : `Terdaftar sebagai titik klaster baru: ${submittedResult.pointName}`}
              </p>
            </div>

            {/* Kartu kecil Analisis AI */}
            <div className="rounded-2xl border-2 border-[#0B3A5B]/25 bg-[#EEF3F6] p-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-[#1A8A7E]" />
                  <h3 className="font-serif text-sm font-bold text-[#0B3A5B]">
                    Analisis AI
                  </h3>
                </div>
                {submittedResult.aiAnalysis.isUncertain ? (
                  <Badge variant="muted">
                    Tidak pasti, menunggu verifikasi petugas
                  </Badge>
                ) : (
                  <Badge variant="teal">Ringkasan awal</Badge>
                )}
              </div>

              <dl className="space-y-2 text-xs">
                <div className="flex items-center justify-between border-b border-[#0B3A5B]/10 pb-1.5">
                  <dt className="text-[#5B6B7B]">Kategori terdeteksi</dt>
                  <dd className="font-bold text-[#0B3A5B]">
                    {submittedResult.aiAnalysis.category}
                  </dd>
                </div>
                <div className="border-b border-[#0B3A5B]/10 pb-1.5">
                  <dt className="text-[#5B6B7B]">Temuan visual</dt>
                  <dd className="mt-0.5 font-medium text-[#0B3A5B]">
                    {submittedResult.aiAnalysis.visualFinding}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-[#5B6B7B]">Tingkat keyakinan</dt>
                  <dd className="font-bold text-[#0B3A5B]">
                    {formatConfidenceLabel(
                      submittedResult.aiAnalysis.confidence
                    )}
                  </dd>
                </div>
              </dl>

              <p className="mt-3 border-t border-[#0B3A5B]/15 pt-2 text-[11px] italic text-[#5B6B7B]">
                AI hanya alat bantu. Keputusan akhir ada di petugas.
              </p>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <Button asChild size="lg" className="w-full">
                <Link to="/dashboard">Lihat di Dashboard Petugas</Link>
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleReset}
                className="w-full"
              >
                <RefreshCw className="h-4 w-4" />
                Kirim laporan lain
              </Button>
            </div>
          </div>
        ) : (
          /* Formulir berurutan dalam kotak #EEF3F6 */
          <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-[#C0392B]/50 bg-[#FDECEA] p-3 text-xs font-medium text-[#96281B]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {/* 1. Unggah foto */}
            <div className="rounded-2xl bg-[#EEF3F6] p-3.5">
              <div className="mb-2 flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wide text-[#0B3A5B]">
                  1. Unggah Foto <span className="text-[#C0392B]">*</span>
                </label>
                {photoName && (
                  <span className="max-w-[160px] truncate text-[11px] text-[#5B6B7B]">
                    {photoName}
                  </span>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileChange}
                className="hidden"
                aria-label="Pilih foto laporan"
              />

              {photoUrl ? (
                <div className="relative overflow-hidden rounded-xl border border-[#0B3A5B]/25 bg-white">
                  <img
                    src={photoUrl}
                    alt="Pratinjau foto laporan"
                    className="h-44 w-full object-cover"
                  />
                  <div className="absolute right-2 top-2 flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="rounded-lg bg-[#0B3A5B]/90 px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#0B3A5B]"
                    >
                      Ganti
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoUrl("");
                        setPhotoName("");
                      }}
                      className="rounded-lg bg-[#C0392B]/90 p-1 text-white hover:bg-[#C0392B]"
                      aria-label="Hapus foto"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#0B3A5B]/35 bg-white/80 px-4 py-6 text-center transition-colors hover:border-[#1A8A7E] hover:bg-white"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#DCEAE5] text-[#0B3A5B]">
                    <Camera className="h-6 w-6" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[#0B3A5B]">
                      Ketuk untuk ambil atau unggah foto
                    </p>
                    <p className="text-xs text-[#5B6B7B]">
                      JPG/PNG dari kamera atau galeri ponsel
                    </p>
                  </div>
                </button>
              )}

              {/* Tombol cepat foto contoh untuk pengujian demo hackathon */}
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-medium text-[#5B6B7B]">
                  Contoh cepat:
                </span>
                <button
                  type="button"
                  onClick={() =>
                    handleSelectSamplePhoto(
                      MOCK_PHOTOS.drainaseTersumbat,
                      "contoh-drainase.svg",
                      "Drainase"
                    )
                  }
                  className="rounded-full border border-[#0B3A5B]/25 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#0B3A5B] hover:bg-[#DCEAE5]"
                >
                  Saluran mampet
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleSelectSamplePhoto(
                      MOCK_PHOTOS.sampahMenumpuk,
                      "contoh-sampah.svg",
                      "Sampah"
                    )
                  }
                  className="rounded-full border border-[#0B3A5B]/25 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#0B3A5B] hover:bg-[#DCEAE5]"
                >
                  Tumpukan sampah
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleSelectSamplePhoto(
                      MOCK_PHOTOS.fotoKabur,
                      "foto-kabur-malam.svg"
                    )
                  }
                  className="rounded-full border border-[#0B3A5B]/25 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#5B6B7B] hover:bg-[#DCEAE5]"
                >
                  Foto minim cahaya
                </button>
              </div>
            </div>

            {/* 2. Deskripsi singkat */}
            <div className="rounded-2xl bg-[#EEF3F6] p-3.5">
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="deskripsi-laporan"
                  className="text-xs font-bold uppercase tracking-wide text-[#0B3A5B]"
                >
                  2. Deskripsi Singkat (opsional)
                </label>
                <span className="text-xs font-medium text-[#5B6B7B]">
                  {description.length}/200
                </span>
              </div>
              <Textarea
                id="deskripsi-laporan"
                rows={2}
                maxLength={200}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Contoh: Mulut saluran penuh plastik di depan ruko, air mulai menggenang."
                className="min-h-[68px] resize-none text-sm"
              />
            </div>

            {/* 3. Lokasi */}
            <div className="rounded-2xl bg-[#EEF3F6] p-3.5">
              <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-[#0B3A5B]">
                3. Lokasi Kejadian <span className="text-[#C0392B]">*</span>
              </label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleUseGps}
                  disabled={isLocating}
                  className="h-10 justify-center bg-white text-xs"
                >
                  <Compass className="h-4 w-4 text-[#1A8A7E]" />
                  {isLocating ? "Mencari GPS..." : "Gunakan lokasi GPS saya"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleOpenMapModal}
                  className="h-10 justify-center bg-white text-xs"
                >
                  <MapPin className="h-4 w-4 text-[#C0392B]" />
                  Pilih di peta
                </Button>
              </div>

              {coords ? (
                <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-[#1A8A7E]/40 bg-white p-2.5 text-xs">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#1A8A7E]" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-[#0B3A5B]">{address}</p>
                    <p className="text-[#5B6B7B]">
                      Kec. {district} • {coords[0].toFixed(5)},{" "}
                      {coords[1].toFixed(5)}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="mt-2 text-xs text-[#5B6B7B]">
                  Belum ada titik lokasi dipilih.
                </p>
              )}
            </div>

            {/* 4. Kategori */}
            <div className="rounded-2xl bg-[#EEF3F6] p-3.5">
              <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-[#0B3A5B]">
                4. Kategori Masalah <span className="text-[#C0392B]">*</span>
              </label>
              <div
                className="grid grid-cols-3 gap-2"
                role="radiogroup"
                aria-label="Kategori masalah"
              >
                {(
                  [
                    {
                      value: "Sampah",
                      label: "Sampah",
                      icon: Trash2,
                    },
                    {
                      value: "Drainase",
                      label: "Drainase",
                      icon: Droplets,
                    },
                    {
                      value: "Lainnya",
                      label: "Lainnya",
                      icon: HelpCircle,
                    },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = category === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => {
                        setCategory(item.value);
                        setFormError("");
                      }}
                      className={cn(
                        "flex flex-col items-center justify-center gap-1.5 rounded-xl border-2 px-2 py-3 text-xs font-bold transition-all",
                        active
                          ? "border-[#0B3A5B] bg-[#0B3A5B] text-white shadow-xs"
                          : "border-[#0B3A5B]/20 bg-white text-[#0B3A5B] hover:border-[#1A8A7E]"
                      )}
                    >
                      <Icon
                        className={cn(
                          "h-5 w-5",
                          active ? "text-[#1A8A7E]" : "text-[#1A8A7E]"
                        )}
                      />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tombol besar teal penuh lebar */}
            <Button type="submit" size="lg" className="w-full text-base">
              Kirim laporan
            </Button>

            {/* Catatan privasi kecil */}
            <p className="flex items-start justify-center gap-1.5 pt-1 text-center text-[11px] leading-snug text-[#5B6B7B]">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0B3A5B]" />
              <span>
                Identitas Anda hanya terlihat oleh petugas berwenang. Lokasi di
                peta publik dikaburkan.
              </span>
            </p>
          </form>
        )}
      </section>

      {/* Modal peta mini Leaflet dengan pin yang bisa digeser */}
      <Dialog open={mapModalOpen} onOpenChange={setMapModalOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Pilih Lokasi di Peta Makassar</DialogTitle>
            <DialogDescription>
              Geser pin merah atau ketuk titik mana saja di peta untuk menentukan
              lokasi kejadian.
            </DialogDescription>
          </DialogHeader>

          <MiniPickerMap coords={draftCoords} onChangeCoords={setDraftCoords} />

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#EEF3F6] px-3 py-2 text-xs">
            <div>
              <span className="font-semibold text-[#0B3A5B]">
                Perkiraan area:{" "}
              </span>
              <span className="text-[#5B6B7B]">
                {inferMakassarLocation(draftCoords).address} (Kec.{" "}
                {inferMakassarLocation(draftCoords).district})
              </span>
            </div>
            <span className="font-mono font-semibold text-[#0B3A5B]">
              {draftCoords[0].toFixed(5)}, {draftCoords[1].toFixed(5)}
            </span>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setMapModalOpen(false)}
            >
              Batal
            </Button>
            <Button type="button" onClick={handleConfirmMapLocation}>
              Gunakan titik ini
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
