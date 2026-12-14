import React, { useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  Compass,
  Droplets,
  HelpCircle,
  ImagePlus,
  Lock,
  MapPin,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { MiniPickerMap } from "@/components/MiniPickerMap";
import { ReportCamera } from "@/components/ReportCamera";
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
import { analyzePhoto, uncertainAnalysis } from "@/lib/analysis";
import { isFirebaseConfigured } from "@/lib/firebase";
import { isMakassarLocation } from "@/lib/makassar";
import { compressPhoto } from "@/lib/photo";
import { cn } from "@/lib/utils";
import type { IssueCategory } from "@/types/resilience";

export function LaporPage() {
  const { submitCitizenReport } = useResilience();
  const isDemoMode = !isFirebaseConfigured();
  const { showToast } = useToast();
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const [photoUrl, setPhotoUrl] = useState<string>("");
  const [photoName, setPhotoName] = useState<string>("");
  const [isPhotoProcessing, setIsPhotoProcessing] = useState(false);
  const [description, setDescription] = useState<string>("");
  const [coords, setCoords] = useState<[number, number] | null>(null);
  const [address, setAddress] = useState<string>("");
  const [category, setCategory] = useState<IssueCategory | null>(null);
  const [aiPrivacyConsent, setAiPrivacyConsent] = useState(false);

  const [formError, setFormError] = useState<string>("");
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [mapModalOpen, setMapModalOpen] = useState<boolean>(false);
  const [draftCoords, setDraftCoords] = useState<[number, number] | null>(null);
  const [locationMessage, setLocationMessage] = useState("");

  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [submittedResult, setSubmittedResult] =
    useState<SubmitReportResult | null>(null);

  const handlePhoto = async (file: File) => {
    setIsPhotoProcessing(true);
    try {
      setPhotoUrl(await compressPhoto(file));
      setPhotoName(file.name);
      setFormError("");
    } catch (reason) {
      setFormError(
        `${reason instanceof Error ? reason.message : "Foto tidak dapat diproses."}${photoUrl ? " Foto sebelumnya tetap dipilih." : ""}`
      );
    } finally {
      setIsPhotoProcessing(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    void handlePhoto(file);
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
    setCoords(nextCoords);
    setAddress(sourceLabel);
    setFormError("");
    setLocationMessage("");
    showToast({
      title: "Lokasi dipilih",
      description: sourceLabel,
      variant: "info",
    });
  };

  const handleOpenMapModal = (message = "") => {
    setDraftCoords(coords);
    setLocationMessage(message);
    setMapModalOpen(true);
  };

  const handleUseGps = () => {
    setIsLocating(true);
    setFormError("");

    const useManualLocation = (message: string) => {
      setIsLocating(false);
      handleOpenMapModal(message);
    };

    if (!navigator.geolocation) {
      useManualLocation("GPS tidak tersedia. Pilih lokasi kejadian di peta.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      ({ coords: { latitude, longitude } }) => {
        const nextCoords: [number, number] = [latitude, longitude];
        if (!isMakassarLocation(nextCoords)) {
          useManualLocation("GPS berada di luar Kota Makassar. Pilih lokasi kejadian di peta.");
          return;
        }
        setIsLocating(false);
        applyLocation(nextCoords, "Titik GPS perangkat");
      },
      (error) => {
        useManualLocation(
          error.code === error.PERMISSION_DENIED
            ? "Izin GPS ditolak. Pilih lokasi kejadian di peta."
            : "GPS gagal menentukan lokasi. Pilih lokasi kejadian di peta."
        );
      },
      { timeout: 8000, enableHighAccuracy: true }
    );
  };

  const canConfirmMapLocation = draftCoords !== null && isMakassarLocation(draftCoords);

  const handleConfirmMapLocation = () => {
    if (!draftCoords || !canConfirmMapLocation) return;
    setMapModalOpen(false);
    applyLocation(draftCoords, "Titik pilihan di peta");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isPhotoProcessing) {
      setFormError("Tunggu sampai foto selesai diproses.");
      return;
    }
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
    if (!isDemoMode && !aiPrivacyConsent) {
      setFormError("Setujui pengiriman foto ke Gemini sebelum mengirim laporan.");
      return;
    }

    setFormError("");
    setIsAnalyzing(true);

    try {
      const aiAnalysis = photoUrl.startsWith("data:image/svg+xml;")
        ? uncertainAnalysis(category)
        : await analyzePhoto(photoUrl, category);
      const result = await submitCitizenReport({
        photoUrl,
        photoName,
        description,
        coords,
        address,
        district: "Belum ditentukan",
        category,
        aiPrivacyConsent,
      }, aiAnalysis);
      setSubmittedResult(result);
      showToast({
        title: `Laporan ${result.ticketNumber} terkirim`,
        description: result.mergedWithExisting
          ? `Digabung ke titik ${result.pointName}.`
          : `Masuk sebagai titik baru ${result.pointName}.`,
        variant: "success",
      });
    } catch (reason) {
      const message =
        reason instanceof Error ? reason.message : "Laporan gagal disimpan.";
      setFormError(message);
      showToast({
        title: "Laporan belum tersimpan",
        description: message,
        variant: "warning",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleReset = () => {
    setPhotoUrl("");
    setPhotoName("");
    setDescription("");
    setCoords(null);
    setAddress("");
    setLocationMessage("");
    setCategory(null);
    setAiPrivacyConsent(false);
    setFormError("");
    setSubmittedResult(null);
  };

  return (
    <main className="relative isolate mx-auto flex w-full max-w-4xl flex-1 flex-col items-center px-4 py-7 sm:py-10">
      <div className="report-background" aria-hidden="true">
        <svg viewBox="0 0 1440 500" preserveAspectRatio="xMidYMax slice">
          <circle cx="1240" cy="125" r="72" fill="#e9b565" opacity=".38" />
          <path d="M0 372 Q180 325 360 374 T720 374 T1080 374 T1440 374 V500 H0Z" fill="#a5d6cd" />
          <path d="M0 406 Q180 358 360 406 T720 406 T1080 406 T1440 406 V500 H0Z" fill="#70b8ad" opacity=".6" />
          <g fill="#0b5965" opacity=".6">
            <path d="M62 352 H360 L326 379 H105 Z" />
            <path d="M160 344 V190 H165 V344 M244 344 V152 H249 V344" />
            <path d="M154 208 L85 325 L154 325 Z M170 208 L222 325 L170 325 Z" />
            <path d="M238 170 L180 325 L238 325 Z M254 170 L325 325 L254 325 Z" />
            <path d="M280 326 H337 L350 345 H275 Z" />
          </g>
          <path d="M0 450 Q180 415 360 450 T720 450 T1080 450 T1440 450" fill="none" stroke="#f7fcfa" strokeWidth="4" opacity=".65" />
        </svg>
      </div>
      {/* Header halaman */}
      <div className="mb-6 max-w-md text-center">
        <div className="mb-2 inline-flex items-center gap-2">
          <Badge variant={isDemoMode ? "simulasi" : "teal"}>
            {isDemoMode ? "Data SIMULASI" : "Data Warga"}
          </Badge>
          <Badge variant="teal">Lapisan Triase Layanan Publik</Badge>
        </div>
        <h1 className="font-serif text-3xl font-extrabold tracking-tight text-[#0B3A5B] sm:text-4xl">
          Lapor dalam Hitungan Detik
        </h1>
        <p className="mt-2 text-sm text-[#5B6B7B] sm:text-base">
          Foto, lokasi, kirim. Selesai kurang dari 2 menit.
        </p>
      </div>

      <section
        aria-label="Formulir laporan"
        className="w-full max-w-3xl rounded-2xl border border-[#0B3A5B]/20 bg-white p-4 shadow-sm sm:p-6 md:p-7"
      >
        <div className="mb-4 flex items-center justify-between border-b border-[#0B3A5B]/15 pb-3">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#1A8A7E]" />
            <h2 className="font-serif text-base font-bold text-[#0B3A5B]">
              Formulir laporan
            </h2>
          </div>
          <Badge variant={isDemoMode ? "simulasi" : "teal"}>
            {isDemoMode ? "Data SIMULASI" : "Data Warga"}
          </Badge>
        </div>

        {/* Loading skeleton saat proses analisis AI */}
        {isAnalyzing ? (
          <div className="mx-auto max-w-xl space-y-4 py-4" aria-live="polite">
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
          <div className="mx-auto max-w-xl space-y-4" aria-live="polite">
            <div className="rounded-2xl border-2 border-[#1A8A7E] bg-[#E6F4F2] p-4 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-[#1A8A7E]" />
              <p className="mt-2 text-xs font-semibold uppercase tracking-wider text-[#11635A]">
                {isDemoMode ? "Nomor Tiket Simulasi" : "Nomor Tiket"}
              </p>
              <p className="mt-0.5 font-serif text-2xl font-extrabold text-[#0B3A5B]">
                {submittedResult.ticketNumber}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[#0B3A5B]">
                {isDemoMode
                  ? "Laporan simulasi tersimpan sementara di perangkat ini."
                  : "Laporan tersimpan dan menunggu pemeriksaan petugas."}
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
                  <dt className="text-[#5B6B7B]">Kategori</dt>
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
              </dl>

              <p className="mt-3 border-t border-[#0B3A5B]/15 pt-2 text-[11px] italic text-[#5B6B7B]">
                AI hanya alat bantu. Keputusan akhir ada di petugas.
              </p>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <Button asChild size="lg" className="w-full">
                <Link to="/peta">Lihat Peta Warga</Link>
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
          <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-[#C0392B]/50 bg-[#FDECEA] p-3 text-xs font-medium text-[#96281B] md:col-span-2"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {/* 1. Unggah foto */}
            <div className="min-w-0 rounded-2xl bg-[#EEF3F6] p-3.5">
              <div className="mb-2 flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wide text-[#0B3A5B]">
                  1. Foto Laporan <span className="text-[#C0392B]">*</span>
                </label>
                {photoName && (
                  <span className="max-w-[160px] truncate text-[11px] text-[#5B6B7B]">
                    {photoName}
                  </span>
                )}
              </div>

              <input
                ref={galleryInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
                aria-label="Input galeri"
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
                      disabled={isPhotoProcessing}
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
              ) : null}
              <div className="mt-2 grid grid-cols-2 gap-2">
                <ReportCamera disabled={isPhotoProcessing} onPhoto={handlePhoto} />
                <Button
                  type="button"
                  variant="outline"
                  disabled={isPhotoProcessing}
                  onClick={() => galleryInputRef.current?.click()}
                  className="h-auto min-h-11 whitespace-normal px-2 py-2 text-xs"
                >
                  <ImagePlus className="h-4 w-4 shrink-0" />
                  Pilih dari galeri
                </Button>
              </div>
              <p className="mt-2 text-xs text-[#5B6B7B]" aria-live="polite">
                {isPhotoProcessing
                  ? "Memproses foto..."
                  : "JPG, PNG, atau WEBP, maksimal 12 MB. Kamera memerlukan izin browser."}
              </p>

              {/* Tombol cepat foto contoh untuk pengujian demo hackathon */}
              {isDemoMode && <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-medium text-[#5B6B7B]">
                  Contoh cepat:
                </span>
                <button
                  type="button"
                  disabled={isPhotoProcessing}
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
                  disabled={isPhotoProcessing}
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
                  disabled={isPhotoProcessing}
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
              </div>}
            </div>

            {/* 2. Deskripsi singkat */}
            <div className="min-w-0 rounded-2xl bg-[#EEF3F6] p-3.5">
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
            <div className="min-w-0 rounded-2xl bg-[#EEF3F6] p-3.5">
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
                  className="h-auto min-h-10 justify-center whitespace-normal bg-white text-xs"
                >
                  <Compass className="h-4 w-4 text-[#1A8A7E]" />
                  {isLocating ? "Mencari GPS..." : "Gunakan lokasi GPS saya"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleOpenMapModal()}
                  disabled={isLocating}
                  className="h-auto min-h-10 justify-center whitespace-normal bg-white text-xs"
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
                      {coords[0].toFixed(5)},{" "}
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
            <div className="min-w-0 rounded-2xl bg-[#EEF3F6] p-3.5">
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

            {!isDemoMode && (
              <label className="flex items-start gap-2 rounded-xl border border-[#0B3A5B]/20 bg-white p-3 text-xs leading-relaxed text-[#5B6B7B] md:col-span-2">
                <input
                  type="checkbox"
                  checked={aiPrivacyConsent}
                  onChange={(event) => setAiPrivacyConsent(event.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#1A8A7E]"
                />
                <span>
                  Saya setuju foto dikirim ke Google Gemini untuk dianalisis.
                  Jika proyek menggunakan kuota gratis, Google dapat memakai
                  konten untuk meningkatkan layanan. Hindari wajah, pelat nomor,
                  dan informasi pribadi.
                </span>
              </label>
            )}

            {/* Tombol besar teal penuh lebar */}
            <Button type="submit" size="lg" disabled={isLocating || isPhotoProcessing} className="w-full text-base md:col-span-2">
              Kirim laporan
            </Button>

            {/* Catatan privasi kecil */}
            <p className="flex items-start justify-center gap-1.5 pt-1 text-center text-[11px] leading-snug text-[#5B6B7B] md:col-span-2">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0B3A5B]" />
              <span>
                {isDemoMode
                  ? "Mode simulasi tidak menyimpan laporan secara permanen."
                  : "Foto dikirim ke Gemini untuk analisis awal. Peta Warga hanya menampilkan kategori dan lokasi perkiraan, bukan lokasi persis."}{" "}
                Hindari memotret wajah, pelat nomor, dan informasi pribadi.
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
              Ketuk lokasi kejadian di Kota Makassar atau geser pin merah.
            </DialogDescription>
          </DialogHeader>

          {locationMessage && <p role="status" className="text-sm">{locationMessage}</p>}
          <MiniPickerMap
            center={coords ?? MAKASSAR_CENTER}
            coords={draftCoords}
            onChangeCoords={setDraftCoords}
          />

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#EEF3F6] px-3 py-2 text-xs">
            <span aria-live="polite">
              {!draftCoords
                ? "Belum ada pin yang dipilih."
                : canConfirmMapLocation
                  ? `${draftCoords[0].toFixed(5)}, ${draftCoords[1].toFixed(5)}`
                  : "Titik berada di luar Kota Makassar."}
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
            <Button type="button" disabled={!canConfirmMapLocation} onClick={handleConfirmMapLocation}>
              Gunakan titik ini
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
