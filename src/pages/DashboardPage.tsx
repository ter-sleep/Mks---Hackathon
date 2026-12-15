import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowDownUp,
  CheckCircle2,
  Clock,
  FilterX,
  Flame,
  Layers,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";
import { DashboardMap, ScoredIssuePoint } from "@/components/DashboardMap";
import { PointDetailPanel } from "@/components/PointDetailPanel";
import { WeightSettingsDialog } from "@/components/WeightSettingsDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/toast";
import { useResilience } from "@/context/ResilienceContext";
import { MAKASSAR_DISTRICTS } from "@/data/mockIssues";
import { isFirebaseConfigured } from "@/lib/firebase";
import { daysSince } from "@/lib/triage";
import { completionSummary } from "@/lib/completion";
import { calculateIssueScore, cn, formatRecurrenceText, getPriorityMeta } from "@/lib/utils";
import type { IssueStatus } from "@/types/resilience";

export function DashboardPage() {
  const isDemoMode = !isFirebaseConfigured();
  const {
    issues,
    weights,
    updateWeights,
    resetWeights,
    verifyPoint,
    changePointStatus,
    saveOfficerNotes,
    correctAiResult,
    connectionError,
  } = useResilience();
  const { showToast } = useToast();

  const [districtFilter, setDistrictFilter] = useState<string>("Semua");
  const [categoryFilter, setCategoryFilter] = useState<string>("Semua");
  const [statusFilter, setStatusFilter] = useState<string>("Semua");
  const [showArchive, setShowArchive] = useState(false);
  const [onlyRecurring, setOnlyRecurring] = useState<boolean>(false);
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");

  const [selectedPointId, setSelectedPointId] = useState<string | null>(
    "titik-drainase-a"
  );
  const [weightDialogOpen, setWeightDialogOpen] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [now, setNow] = useState(() => Date.now());
  const detailRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setIsLoading(false), 450);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const scoredIssues: ScoredIssuePoint[] = useMemo(() => {
    return issues.map((pt) => {
      if (!pt.openedAt || (pt.status === "Selesai" && !pt.closedAt)) {
        return { ...pt, score: calculateIssueScore(pt.components, weights) };
      }
      const daysOpen = daysSince(pt.openedAt, new Date(pt.closedAt ?? now));
      const components = { ...pt.components, age: Math.min(daysOpen / 4, 1) };
      return {
        ...pt,
        daysOpen,
        components,
        componentReasons: { ...pt.componentReasons, age: `${daysOpen} hari sejak laporan dibuka` },
        score: calculateIssueScore(components, weights),
      };
    });
  }, [issues, weights, now]);

  const filteredIssues = useMemo(() => {
    const list = scoredIssues.filter((pt) => {
      if ((pt.status === "Selesai") !== showArchive) return false;
      if (districtFilter !== "Semua" && pt.district !== districtFilter) {
        return false;
      }
      if (categoryFilter !== "Semua" && pt.category !== categoryFilter) {
        return false;
      }
      if (statusFilter !== "Semua" && pt.status !== statusFilter) {
        return false;
      }
      if (onlyRecurring && !pt.isRecurring) {
        return false;
      }
      return true;
    });

    return list.sort((a, b) =>
      sortOrder === "desc" ? b.score - a.score : a.score - b.score
    );
  }, [
    scoredIssues,
    districtFilter,
    categoryFilter,
    statusFilter,
    onlyRecurring,
    sortOrder,
    showArchive,
  ]);

  const performance = useMemo(
    () => completionSummary(issues, new Date(now)),
    [issues, now]
  );

  // Pastikan pilihan aktif tetap sinkron dengan daftar yang tampil
  useEffect(() => {
    if (filteredIssues.length === 0) {
      setSelectedPointId(null);
      return;
    }
    if (
      !selectedPointId ||
      !filteredIssues.some((pt) => pt.id === selectedPointId)
    ) {
      setSelectedPointId(filteredIssues[0].id);
    }
  }, [filteredIssues, selectedPointId]);

  const selectedPoint = useMemo(
    () => filteredIssues.find((pt) => pt.id === selectedPointId) ?? null,
    [filteredIssues, selectedPointId]
  );

  const summaryStats = useMemo(() => {
    const activeCount = scoredIssues.filter(
      (pt) => pt.status !== "Selesai"
    ).length;
    const highPriorityCount = scoredIssues.filter(
      (pt) => pt.score >= 70 && pt.status !== "Selesai"
    ).length;
    const recurringCount = scoredIssues.filter((pt) => pt.isRecurring && pt.status !== "Selesai").length;
    const pendingVerifyCount = scoredIssues.filter(
      (pt) => pt.status !== "Selesai" && (!pt.verifiedByOfficer || pt.status === "Baru")
    ).length;

    return {
      activeCount,
      highPriorityCount,
      recurringCount,
      pendingVerifyCount,
    };
  }, [scoredIssues]);

  const handleResetFilters = () => {
    setDistrictFilter("Semua");
    setCategoryFilter("Semua");
    setStatusFilter("Semua");
    setOnlyRecurring(false);
  };

  const handleSelectFromRowOrMap = (id: string) => {
    setSelectedPointId(id);
  };

  const handleApplyWeights = (next: typeof weights) => {
    updateWeights(next);
    showToast({
      title: "Bobot skor diperbarui",
      description:
        "Seluruh skor dan urutan prioritas di peta & tabel telah dihitung ulang.",
      variant: "success",
    });
  };

  const handleResetWeights = () => {
    resetWeights();
    showToast({
      title: "Bobot dikembalikan ke bawaan",
      description: "Bobot kembali ke 35% / 25% / 15% / 15% / 10%.",
      variant: "info",
    });
  };

  const hasActiveFilters =
    districtFilter !== "Semua" ||
    categoryFilter !== "Semua" ||
    statusFilter !== "Semua" ||
    onlyRecurring;

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6 sm:px-6">
      {connectionError && (
        <p role="alert" className="rounded-xl border border-[#C0392B]/40 bg-[#FDECEA] p-3 text-sm text-[#96281B]">
          {connectionError}
        </p>
      )}
      {/* Header halaman + Filter di kanan */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border-2 border-[#0B3A5B] bg-white p-4 shadow-xs xl:flex-row xl:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-serif text-2xl font-extrabold text-[#0B3A5B] sm:text-3xl">
                Dashboard Petugas
              </h1>
              <Badge variant={isDemoMode ? "simulasi" : "teal"}>
                {isDemoMode ? "Data SIMULASI" : "Data Warga"}
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-[#5B6B7B] sm:text-sm">
              Lapisan prioritas gabungan aduan sampah &amp; drainase Kota
              Makassar
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setWeightDialogOpen(true)}
            className="ml-0 sm:ml-2"
          >
            <SlidersHorizontal className="h-4 w-4 text-[#1A8A7E]" />
            Atur bobot skor
          </Button>
        </div>

        {/* Filter kanan */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-[150px]">
            <Select value={districtFilter} onValueChange={setDistrictFilter}>
              <SelectTrigger aria-label="Filter Kecamatan">
                <SelectValue placeholder="Kecamatan" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Semua">Semua Kecamatan</SelectItem>
                {MAKASSAR_DISTRICTS.map((kec) => (
                  <SelectItem key={kec} value={kec}>
                    Kec. {kec}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="w-[140px]">
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger aria-label="Filter Kategori">
                <SelectValue placeholder="Kategori" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Semua">Semua Kategori</SelectItem>
                <SelectItem value="Sampah">Sampah</SelectItem>
                <SelectItem value="Drainase">Drainase</SelectItem>
                <SelectItem value="Lainnya">Lainnya</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="w-[145px]">
            <Select
              value={statusFilter}
              onValueChange={(v) => setStatusFilter(v as IssueStatus | "Semua")}
            >
              <SelectTrigger aria-label="Filter Status">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Semua">{showArchive ? "Semua Selesai" : "Semua Status Aktif"}</SelectItem>
                {!showArchive && <>
                  <SelectItem value="Baru">Baru</SelectItem>
                  <SelectItem value="Diverifikasi">Diverifikasi</SelectItem>
                  <SelectItem value="Ditangani">Ditangani</SelectItem>
                </>}
              </SelectContent>
            </Select>
          </div>

          <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#0B3A5B]/25 bg-[#EEF3F6] px-3 py-1.5 text-xs font-semibold text-[#0B3A5B]">
            <Switch
              checked={onlyRecurring}
              onCheckedChange={setOnlyRecurring}
              aria-label="Hanya yang muncul kembali"
            />
            <span>Hanya yang muncul kembali</span>
          </label>
        </div>
      </div>

      {/* Baris 4 kartu ringkasan */}
      <section
        aria-label="Ringkasan titik aktif"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4"
      >
        <div className="rounded-2xl border-2 border-[#0B3A5B]/25 bg-[#EEF3F6] p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#5B6B7B]">
            <span>Total titik aktif</span>
            <Layers className="h-4 w-4 text-[#0B3A5B]" />
          </div>
          <p className="mt-2 font-serif text-3xl font-extrabold text-[#0B3A5B]">
            {summaryStats.activeCount}
          </p>
          <p className="mt-0.5 text-[11px] text-[#5B6B7B]">
            Belum berstatus Selesai
          </p>
        </div>

        <div className="rounded-2xl border-2 border-[#C0392B]/40 bg-[#FDECEA]/65 p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#96281B]">
            <span>Prioritas tinggi (skor ≥ 70)</span>
            <Flame className="h-4 w-4 text-[#C0392B]" />
          </div>
          <p className="mt-2 font-serif text-3xl font-extrabold text-[#C0392B]">
            {summaryStats.highPriorityCount}
          </p>
          <p className="mt-0.5 text-[11px] text-[#96281B]/80">
            Perlu atensi cepat
          </p>
        </div>

        <div className="rounded-2xl border-2 border-[#F2A900]/50 bg-[#FEF6E0]/75 p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#7D5600]">
            <span>Titik muncul kembali</span>
            <RotateCcw className="h-4 w-4 text-[#9A6B00]" />
          </div>
          <p className="mt-2 font-serif text-3xl font-extrabold text-[#0B3A5B]">
            {summaryStats.recurringCount}
          </p>
          <p className="mt-0.5 text-[11px] text-[#7D5600]">
            Muncul lagi setelah Selesai
          </p>
        </div>

        <div className="rounded-2xl border-2 border-[#1A8A7E]/40 bg-[#E6F4F2]/75 p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#11635A]">
            <span>Menunggu verifikasi</span>
            <Clock className="h-4 w-4 text-[#1A8A7E]" />
          </div>
          <p className="mt-2 font-serif text-3xl font-extrabold text-[#0B3A5B]">
            {summaryStats.pendingVerifyCount}
          </p>
          <p className="mt-0.5 text-[11px] text-[#11635A]">
            Perlu cek petugas
          </p>
        </div>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Rekap penanganan petugas</CardTitle>
          <p className="text-sm text-[#5B6B7B]">
            Periode kalender WITA; minggu dimulai Senin. Setiap titik dihitung
            sekali per periode, beserta jumlah laporan pada penyelesaian terakhir
            dalam periode tersebut. Riwayat tetap tercatat jika titik dibuka kembali.
          </p>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-3">
            {performance.map((item, index) => (
              <div key={item.period} className="rounded-xl border border-[#1A8A7E]/40 bg-[#E6F4F2] p-4">
                <h3 className="font-semibold">{["Minggu ini", "Bulan ini", "Tahun ini"][index]}</h3>
                <p className="mt-2 text-2xl font-bold">{item.reports} laporan</p>
                <p className="text-sm">{item.points} titik berhasil ditangani</p>
              </div>
            ))}
          </div>
          {performance[0].missingDates > 0 && (
            <p role="status" className="mt-3 text-sm text-[#7D5600]">
              {performance[0].missingDates} titik selesai belum memiliki tanggal
              penyelesaian yang valid; tidak dimasukkan ke rekap periode.
            </p>
          )}
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-2" aria-label="Pilihan daftar laporan">
        <Button
          variant={!showArchive ? "navy" : "outline"}
          aria-pressed={!showArchive}
          onClick={() => { setShowArchive(false); handleResetFilters(); }}
        >
          Laporan aktif
        </Button>
        <Button
          variant={showArchive ? "navy" : "outline"}
          aria-pressed={showArchive}
          onClick={() => { setShowArchive(true); handleResetFilters(); }}
        >
          Arsip selesai ({issues.filter((point) => point.status === "Selesai").length})
        </Button>
      </div>

      {/* Kartu besar dua kolom: peta + tabel prioritas */}
      <Card className="border-2 border-[#0B3A5B] bg-white shadow-md">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-[#0B3A5B]/15 pb-4">
          <div className="flex items-center gap-2.5">
            <CardTitle className="text-xl sm:text-2xl">
              {showArchive ? "Arsip laporan selesai" : "Dashboard petugas: peta titik aktif"}
            </CardTitle>
            <Badge variant={isDemoMode ? "simulasi" : "teal"}>
              {isDemoMode ? "Data SIMULASI" : "Data Warga"}
            </Badge>
          </div>
          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleResetFilters}
            >
              <FilterX className="h-4 w-4" />
              Reset filter
            </Button>
          )}
        </CardHeader>

        <CardContent className="pt-5">
          {isLoading ? (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <Skeleton className="h-[420px] w-full rounded-xl" />
              </div>
              <div className="space-y-3 lg:col-span-7">
                <Skeleton className="h-11 w-full rounded-xl" />
                <Skeleton className="h-14 w-full rounded-xl" />
                <Skeleton className="h-14 w-full rounded-xl" />
                <Skeleton className="h-14 w-full rounded-xl" />
                <Skeleton className="h-14 w-full rounded-xl" />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Kiri ±45% (5/12 kolom): Peta Leaflet */}
              <div className="lg:col-span-5">
                <DashboardMap
                  points={filteredIssues}
                  selectedId={selectedPointId}
                  district={districtFilter}
                  onSelectPoint={handleSelectFromRowOrMap}
                />
              </div>

              {/* Kanan ±55% (7/12 kolom): Tabel Titik | Skor | Alasan */}
              <div className="flex h-[400px] min-w-0 flex-col lg:col-span-7 lg:h-[470px]">
                {filteredIssues.length === 0 ? (
                  <div className="flex flex-1 flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#0B3A5B]/30 bg-[#EEF3F6]/60 p-8 text-center">
                    <FilterX className="h-10 w-10 text-[#5B6B7B]" />
                    <p className="mt-3 font-serif text-lg font-bold text-[#0B3A5B]">
                      {showArchive ? "Tidak ada arsip selesai yang cocok" : "Tidak ada laporan aktif yang cocok"}
                    </p>
                    <p className="mt-1 text-sm text-[#5B6B7B]">
                      {showArchive
                        ? "Laporan yang diselesaikan petugas akan tersimpan di arsip ini."
                        : "Laporan selesai dipindahkan ke Arsip selesai. Ubah filter untuk melihat laporan aktif lainnya."}
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="mt-4"
                      onClick={handleResetFilters}
                    >
                      Reset filter
                    </Button>
                  </div>
                ) : (
                  <>
                    <div
                      role="region"
                      aria-label="Tabel prioritas laporan"
                      tabIndex={0}
                      className="min-h-0 flex-1 overflow-auto rounded-xl border-2 border-[#0B3A5B] focus-visible:outline focus-visible:outline-[#1A8A7E]"
                    >
                      <table className="w-full border-collapse text-left text-sm">
                        <thead className="sticky top-0 z-10">
                          <tr className="bg-[#0B3A5B] text-white">
                            <th className="px-3.5 py-3 font-bold">Titik</th>
                            <th className="px-3.5 py-3 font-bold">
                              <button
                                type="button"
                                onClick={() =>
                                  setSortOrder((prev) =>
                                    prev === "desc" ? "asc" : "desc"
                                  )
                                }
                                className="inline-flex items-center gap-1.5 rounded px-1 py-0.5 font-bold text-white hover:bg-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                                title="Urutkan berdasarkan skor prioritas"
                              >
                                <span>Skor</span>
                                <ArrowDownUp className="h-3.5 w-3.5" />
                              </button>
                            </th>
                            <th className="px-3.5 py-3 font-bold">Alasan</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredIssues.map((pt, idx) => {
                            const priority = getPriorityMeta(pt.score);
                            const isSelected = pt.id === selectedPointId;
                            const PriorityIcon =
                              priority.level === "tinggi"
                                ? Flame
                                : priority.level === "sedang"
                                  ? AlertTriangle
                                  : CheckCircle2;

                            return (
                              <tr
                                key={pt.id}
                                onClick={() => handleSelectFromRowOrMap(pt.id)}
                                tabIndex={0}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter" || e.key === " ") {
                                    e.preventDefault();
                                    handleSelectFromRowOrMap(pt.id);
                                  }
                                }}
                                aria-selected={isSelected}
                                className={cn(
                                  "cursor-pointer border-b border-[#0B3A5B]/15 transition-colors last:border-b-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1A8A7E]",
                                  isSelected
                                    ? "bg-[#DCEAE5] ring-2 ring-inset ring-[#0B3A5B]"
                                    : idx % 2 === 1
                                      ? "bg-[#EEF3F6] hover:bg-[#DCEAE5]/70"
                                      : "bg-white hover:bg-[#DCEAE5]/50"
                                )}
                              >
                                <td className="px-3.5 py-3 align-top">
                                  <div className="font-bold text-[#0B3A5B]">
                                    {pt.name}
                                  </div>
                                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-[#5B6B7B]">
                                    <span>Kec. {pt.district}</span>
                                    <span>•</span>
                                    <span>{pt.category}</span>
                                    <span>•</span>
                                    <span className="font-semibold text-[#0B3A5B]">
                                      {pt.status}
                                    </span>
                                  </div>
                                </td>

                                <td className="px-3.5 py-3 align-top">
                                  <div className="inline-flex items-center gap-1.5">
                                    <span
                                      className="inline-flex h-8 w-10 items-center justify-center rounded-lg font-serif text-base font-extrabold text-white shadow-2xs"
                                      style={{
                                        backgroundColor: priority.colorHex,
                                      }}
                                    >
                                      {pt.score}
                                    </span>
                                    <span
                                      className={cn(
                                        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold",
                                        priority.badgeClass
                                      )}
                                    >
                                      <PriorityIcon className="h-3 w-3" />
                                      {priority.label}
                                    </span>
                                  </div>
                                </td>

                                <td className="px-3.5 py-3 align-top text-xs leading-relaxed text-[#0B3A5B]">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span>{formatRecurrenceText(pt.reasonSummary)}</span>
                                    {pt.isRecurring && (
                                      <Badge variant="high">Muncul kembali</Badge>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    <div className="mt-2.5 flex shrink-0 flex-wrap items-center justify-between gap-2 text-xs text-[#5B6B7B]">
                      <span>Tombol: lihat foto, verifikasi, ubah status</span>
                      <span>
                        Klik baris atau lingkaran peta untuk membuka rincian
                        titik di bawah
                      </span>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Panel Detail Titik terpilih */}
      {selectedPoint && (
        <div ref={detailRef}>
          <PointDetailPanel
            point={selectedPoint}
            score={selectedPoint.score}
            weights={weights}
            onVerify={verifyPoint}
            onChangeStatus={changePointStatus}
            onSaveNotes={saveOfficerNotes}
            onCorrectAi={correctAiResult}
          />
        </div>
      )}

      {/* Dialog Atur bobot skor */}
      <WeightSettingsDialog
        open={weightDialogOpen}
        onOpenChange={setWeightDialogOpen}
        weights={weights}
        onApply={handleApplyWeights}
        onReset={handleResetWeights}
      />
    </main>
  );
}
