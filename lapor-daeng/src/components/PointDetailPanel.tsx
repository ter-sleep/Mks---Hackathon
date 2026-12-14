import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock,
  Edit3,
  Eye,
  FileText,
  Flame,
  MapPin,
  RotateCcw,
  Save,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { useResilience } from "@/context/ResilienceContext";
import { isFirebaseConfigured } from "@/lib/firebase";
import {
  cn,
  formatRecurrenceText,
  getComponentContribution,
  getPriorityMeta,
} from "@/lib/utils";
import type {
  IssueCategory,
  IssuePoint,
  IssueStatus,
  MergedReport,
  WeightConfig,
} from "@/types/resilience";

interface PointDetailPanelProps {
  point: IssuePoint;
  score: number;
  weights: WeightConfig;
  onVerify: (pointId: string) => void;
  onChangeStatus: (pointId: string, status: IssueStatus) => void;
  onSaveNotes: (pointId: string, notes: string) => void;
  onCorrectAi: (
    pointId: string,
    reportId: string,
    category: IssueCategory,
    visualFinding: string
  ) => void;
}

const STATUS_BADGE_MAP: Record<
  IssueStatus,
  "high" | "medium" | "teal" | "default"
> = {
  Baru: "medium",
  Diverifikasi: "default",
  Ditangani: "teal",
  Selesai: "teal",
};

export function PointDetailPanel({
  point,
  score,
  weights,
  onVerify,
  onChangeStatus,
  onSaveNotes,
  onCorrectAi,
}: PointDetailPanelProps) {
  const { showToast } = useToast();
  const { getPhoto, splitReport } = useResilience();
  const priority = getPriorityMeta(score);

  const [notesDraft, setNotesDraft] = useState(point.officerNotes);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({});
  const [isPhotoLoading, setIsPhotoLoading] = useState(false);

  const [editingReport, setEditingReport] = useState<MergedReport | null>(null);
  const [editCategory, setEditCategory] = useState<IssueCategory>("Drainase");
  const [editFinding, setEditFinding] = useState("");

  useEffect(() => {
    setNotesDraft(point.officerNotes);
    setActivePhotoIndex(0);
  }, [point.id, point.officerNotes]);

  useEffect(() => {
    const report = point.reports[activePhotoIndex];
    if (!galleryOpen || !report || report.photoUrl || photoUrls[report.id]) return;

    let active = true;
    setIsPhotoLoading(true);
    void getPhoto(report.id)
      .then((url) => {
        if (active) setPhotoUrls((previous) => ({ ...previous, [report.id]: url }));
      })
      .catch((reason: unknown) => {
        if (active) {
          showToast({
            title: "Foto tidak dapat dimuat",
            description: reason instanceof Error ? reason.message : String(reason),
            variant: "warning",
          });
        }
      })
      .finally(() => {
        if (active) setIsPhotoLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activePhotoIndex, galleryOpen, getPhoto, photoUrls, point.reports, showToast]);

  const breakdownRows = [
    {
      key: "severity",
      label: "Keparahan terkonfirmasi",
      weight: weights.severity,
      value: point.components.severity,
      reason: point.componentReasons.severity,
    },
    {
      key: "reporters",
      label: "Pelapor berbeda",
      weight: weights.reporters,
      value: point.components.reporters,
      reason: point.componentReasons.reporters,
    },
    {
      key: "recurring",
      label: "Muncul kembali",
      weight: weights.recurring,
      value: point.components.recurring,
      reason: point.componentReasons.recurring,
    },
    {
      key: "age",
      label: "Usia laporan",
      weight: weights.age,
      value: point.components.age,
      reason: point.componentReasons.age,
    },
    {
      key: "publicFacility",
      label: "Dekat fasilitas publik",
      weight: weights.publicFacility,
      value: point.components.publicFacility,
      reason: point.componentReasons.publicFacility,
    },
  ];

  const handleOpenEditAi = (report: MergedReport) => {
    setEditingReport(report);
    setEditCategory(report.aiAnalysis.category);
    setEditFinding(report.aiAnalysis.visualFinding);
  };

  const handleSubmitAiCorrection = async () => {
    if (!editingReport) return;
    try {
      await onCorrectAi(point.id, editingReport.id, editCategory, editFinding.trim());
      setEditingReport(null);
      showToast({
        title: "Hasil AI dikoreksi petugas",
        description: `Kategori & temuan visual untuk ${editingReport.ticketNumber} diperbarui.`,
        variant: "success",
      });
    } catch (reason) {
      showToast({
        title: "Koreksi belum tersimpan",
        description: reason instanceof Error ? reason.message : String(reason),
        variant: "warning",
      });
    }
  };

  const handleVerifyClick = async () => {
    try {
      await onVerify(point.id);
      showToast({
        title: `${point.name} diverifikasi`,
        description: "Status & riwayat petugas telah diperbarui.",
        variant: "success",
      });
    } catch (reason) {
      showToast({
        title: "Verifikasi belum tersimpan",
        description: reason instanceof Error ? reason.message : String(reason),
        variant: "warning",
      });
    }
  };

  const handleStatusSelect = async (next: IssueStatus) => {
    try {
      await onChangeStatus(point.id, next);
      showToast({
        title: `Status diubah ke "${next}"`,
        description: next === "Selesai"
          ? `Titik ${point.name} dipindahkan ke Arsip selesai dan dicatat dalam rekap penanganan.`
          : `Titik ${point.name} diperbarui di tabel dan peta.`,
        variant: "info",
      });
    } catch (reason) {
      showToast({
        title: "Status belum tersimpan",
        description: reason instanceof Error ? reason.message : String(reason),
        variant: "warning",
      });
    }
  };

  const handleSaveNotesClick = async () => {
    try {
      await onSaveNotes(point.id, notesDraft);
      showToast({
        title: "Catatan petugas disimpan",
        description: `Catatan lapangan untuk ${point.name} berhasil disimpan.`,
        variant: "success",
      });
    } catch (reason) {
      showToast({
        title: "Catatan belum tersimpan",
        description: reason instanceof Error ? reason.message : String(reason),
        variant: "warning",
      });
    }
  };

  const PriorityIcon =
    priority.level === "tinggi"
      ? Flame
      : priority.level === "sedang"
        ? AlertTriangle
        : CheckCircle2;

  return (
    <Card className="border-2 border-[#0B3A5B] bg-white shadow-md">
      <CardHeader className="border-b border-[#0B3A5B]/15 bg-[#EEF3F6]/70 pb-4">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={isFirebaseConfigured() ? "teal" : "simulasi"}>
                {isFirebaseConfigured() ? "Data Warga" : "Data SIMULASI"}
              </Badge>
              <Badge variant="default">{point.category}</Badge>
              <Badge variant={STATUS_BADGE_MAP[point.status]}>
                Status: {point.status}
              </Badge>
              {point.isRecurring && (
                <Badge variant="high">
                  <RotateCcw className="h-3 w-3" />
                  Muncul kembali
                </Badge>
              )}
              {point.verifiedByOfficer && (
                <Badge variant="teal">
                  <CheckCircle2 className="h-3 w-3" />
                  Terverifikasi petugas
                </Badge>
              )}
            </div>

            <CardTitle className="text-2xl">{point.name}</CardTitle>
            <p className="flex items-center gap-1.5 text-sm text-[#5B6B7B]">
              <MapPin className="h-4 w-4 shrink-0 text-[#0B3A5B]" />
              <span>
                Kec. {point.district} • {point.address}
              </span>
            </p>
          </div>

          {/* Tombol aksi petugas */}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setActivePhotoIndex(0);
                setGalleryOpen(true);
              }}
            >
              <Eye className="h-4 w-4" />
              Lihat foto ({point.reports.length})
            </Button>

            <Button
              type="button"
              variant={point.verifiedByOfficer ? "secondary" : "default"}
              size="sm"
              onClick={handleVerifyClick}
              disabled={point.verifiedByOfficer}
            >
              <CheckCircle2 className="h-4 w-4" />
              {point.verifiedByOfficer ? "Sudah diverifikasi" : "Verifikasi"}
            </Button>

            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-[#5B6B7B]">
                Ubah status:
              </span>
              <Select
                value={point.status}
                onValueChange={(v) => handleStatusSelect(v as IssueStatus)}
              >
                <SelectTrigger className="w-[140px]" aria-label="Ubah status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Baru">Baru</SelectItem>
                  <SelectItem value="Diverifikasi">Diverifikasi</SelectItem>
                  <SelectItem value="Ditangani">Ditangani</SelectItem>
                  <SelectItem value="Selesai">Selesai</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="grid grid-cols-1 gap-6 pt-5 lg:grid-cols-12">
        {/* Kolom Kiri: Skor besar + rincian bobot transparan */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border-2 border-[#0B3A5B]/20 bg-[#EEF3F6] p-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-[#5B6B7B]">
                  Skor Prioritas (0–100)
                </p>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-serif text-4xl font-extrabold text-[#0B3A5B]">
                    {score}
                  </span>
                  <span className="text-sm font-medium text-[#5B6B7B]">
                    / 100
                  </span>
                </div>
              </div>
              <div
                className={cn(
                  "flex items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-bold",
                  priority.badgeClass
                )}
              >
                <PriorityIcon className="h-4 w-4" />
                <span>Prioritas {priority.label}</span>
              </div>
            </div>

            <div className="mt-4 space-y-3 border-t border-[#0B3A5B]/15 pt-3.5">
              <p className="text-xs font-bold uppercase tracking-wide text-[#0B3A5B]">
                Rincian Bobot Transparan
              </p>
              {breakdownRows.map((row) => {
                const contribution = getComponentContribution(
                  row.value,
                  row.weight
                );
                const pctOfComponent = Math.round(row.value * 100);
                return (
                  <div key={row.key} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#0B3A5B]">
                        {row.label} ({row.weight}%)
                      </span>
                      <span className="font-mono font-bold text-[#0B3A5B]">
                        +{contribution.toFixed(1)} poin
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-white ring-1 ring-[#0B3A5B]/15">
                      <div
                        className="h-full rounded-full bg-[#1A8A7E] transition-all"
                        style={{ width: `${pctOfComponent}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-[#5B6B7B]">{formatRecurrenceText(row.reason)}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Catatan petugas & riwayat status */}
          <div className="rounded-2xl border border-[#0B3A5B]/20 bg-white p-4">
            <label
              htmlFor={`notes-${point.id}`}
              className="mb-2 flex items-center gap-1.5 text-sm font-bold text-[#0B3A5B]"
            >
              <FileText className="h-4 w-4 text-[#1A8A7E]" />
              Catatan Petugas
            </label>
            <Textarea
              id={`notes-${point.id}`}
              rows={3}
              className="resize-none"
              value={notesDraft}
              onChange={(e) => setNotesDraft(e.target.value)}
              placeholder="Tulis arahan lapangan, kebutuhan armada, atau hasil pengecekan..."
            />
            <div className="mt-2 flex justify-end">
              <Button
                type="button"
                size="sm"
                variant="navy"
                onClick={handleSaveNotesClick}
              >
                <Save className="h-3.5 w-3.5" />
                Simpan catatan
              </Button>
            </div>

            <div className="mt-4 border-t border-[#0B3A5B]/15 pt-3.5">
              <h4 id="status-history-title" className="mb-2.5 flex items-center gap-1.5 text-sm font-bold text-[#0B3A5B]">
                <Clock className="h-4 w-4 text-[#1A8A7E]" />
                Riwayat Status
              </h4>
              <div role="region" aria-labelledby="status-history-title" tabIndex={0} className="h-32 overflow-y-auto pr-2">
                <ol className="relative ml-2 space-y-3 border-l-2 border-[#DCEAE5] pl-4">
                {point.statusHistory.map((item) => (
                  <li key={item.id} className="relative text-xs">
                    <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#1A8A7E] ring-1 ring-[#0B3A5B]/30" />
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span className="font-bold text-[#0B3A5B]">
                        {item.status}
                      </span>
                      <span className="text-[11px] text-[#5B6B7B]">
                        {item.timestamp}
                      </span>
                    </div>
                    <p className="text-[#5B6B7B]">
                      <span className="font-medium text-[#0B3A5B]">
                        {item.actor}:
                      </span>{" "}
                      {item.actor === "Sistem Triase" ? formatRecurrenceText(item.note) : item.note}
                    </p>
                  </li>
                ))}
                </ol>
              </div>
            </div>
          </div>
        </div>

        {/* Kolom Kanan: Galeri foto + Daftar laporan digabung + Analisis AI */}
        <div className="min-w-0 space-y-4 lg:col-span-7">
          {/* Galeri Foto */}
          <div className="rounded-2xl border border-[#0B3A5B]/20 bg-[#EEF3F6]/60 p-4">
            <div className="mb-3 flex items-center justify-between">
              <h4 id="report-gallery-title" className="flex items-center gap-1.5 text-sm font-bold text-[#0B3A5B]">
                <Camera className="h-4 w-4 text-[#1A8A7E]" />
                Galeri Foto Laporan ({point.reports.length})
              </h4>
              <span className="text-[11px] text-[#5B6B7B]">
                Data pelapor hanya untuk petugas
              </span>
            </div>
            <div
              role="region"
              aria-labelledby="report-gallery-title"
              tabIndex={0}
              className="grid h-44 auto-rows-max grid-cols-2 content-start gap-3 overflow-y-auto p-1 sm:grid-cols-3"
            >
              {point.reports.map((rep, idx) => (
                <button
                  key={rep.id}
                  type="button"
                  onClick={() => {
                    setActivePhotoIndex(idx);
                    setGalleryOpen(true);
                  }}
                  className="group overflow-hidden rounded-xl border border-[#0B3A5B]/25 bg-white text-left transition-all hover:border-[#1A8A7E] hover:shadow-sm"
                >
                  <div className="relative h-24 w-full overflow-hidden bg-[#DCEAE5]">
                    {rep.photoUrl ? (
                      <img
                        src={rep.photoUrl}
                        alt={rep.photoCaption}
                        className="h-full w-full object-cover transition-transform group-hover:scale-105"
                      />
                    ) : (
                      <span className="flex h-full items-center justify-center text-xs text-[#5B6B7B]">
                        Foto laporan
                      </span>
                    )}
                  </div>
                  <div className="p-2">
                    <p className="text-xs font-bold text-[#0B3A5B]">
                      {rep.reporterAlias}
                    </p>
                    <p className="truncate text-[11px] text-[#5B6B7B]">
                      {rep.ticketNumber}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Daftar laporan yang digabung & hasil Analisis AI per laporan */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 id="merged-reports-title" className="text-sm font-bold text-[#0B3A5B]">
                Daftar Laporan yang Digabung & Hasil Analisis AI
              </h4>
              <span className="text-[11px] italic text-[#5B6B7B]">
                AI hanya alat bantu. Keputusan akhir ada di petugas.
              </span>
            </div>

            <div role="region" aria-labelledby="merged-reports-title" tabIndex={0} className="h-72 space-y-3 overflow-y-auto p-1">
            {point.reports.map((rep) => (
              <div
                key={rep.id}
                className="rounded-2xl border border-[#0B3A5B]/25 bg-white p-3.5 wrap-anywhere shadow-2xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#0B3A5B]/10 pb-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#0B3A5B]">
                      {rep.ticketNumber}
                    </span>
                    <Badge variant="default">{rep.reporterAlias}</Badge>
                  </div>
                  <span className="text-xs text-[#5B6B7B]">
                    {rep.submittedAt}
                  </span>
                </div>

                <p className="mt-2 text-sm text-[#0B3A5B]">{rep.description}</p>

                {!isFirebaseConfigured() && point.reports.length > 1 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="mt-2"
                    onClick={() => {
                      if (!window.confirm(`Pisahkan ${rep.ticketNumber} ke titik simulasi baru?`)) return;
                      void splitReport(point.id, rep.id).then(() => {
                        showToast({ title: "Laporan simulasi dipisahkan", variant: "success" });
                      }).catch((reason: unknown) => {
                        showToast({
                          title: "Laporan belum dipisahkan",
                          description: reason instanceof Error ? reason.message : String(reason),
                          variant: "warning",
                        });
                      });
                    }}
                  >
                    Pisahkan laporan simulasi
                  </Button>
                )}

                {/* Kotak hasil Analisis AI per laporan */}
                <div className="mt-3 rounded-xl border border-[#0B3A5B]/15 bg-[#EEF3F6] p-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 font-bold text-[#0B3A5B]">
                      <Sparkles className="h-3.5 w-3.5 text-[#1A8A7E]" />
                      <span>Analisis AI</span>
                      <Badge variant="default">{rep.aiAnalysis.category}</Badge>
                      {rep.aiAnalysis.isUncertain && (
                        <Badge variant="muted">
                          <ShieldAlert className="h-3 w-3" />
                          Tidak pasti, menunggu verifikasi petugas
                        </Badge>
                      )}
                      {rep.aiAnalysis.correctedByOfficer && (
                        <Badge variant="teal">Dikoreksi petugas</Badge>
                      )}
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenEditAi(rep)}
                      className="h-7 px-2.5 text-[11px]"
                    >
                      <Edit3 className="h-3 w-3" />
                      Koreksi hasil AI
                    </Button>
                  </div>

                  <p className="mt-1.5 text-[#0B3A5B]">
                    <span className="font-semibold">Temuan visual: </span>
                    {rep.aiAnalysis.visualFinding}
                  </p>
                </div>
              </div>
            ))}
            </div>
          </div>
        </div>
      </CardContent>

      {/* Dialog Galeri Foto */}
      <Dialog open={galleryOpen} onOpenChange={setGalleryOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Galeri Foto — {point.name}</DialogTitle>
            <DialogDescription>
              Foto laporan warga yang digabung pada titik klaster ini (identitas
              disamarkan).
            </DialogDescription>
          </DialogHeader>

          {point.reports[activePhotoIndex] && (
            <div className="space-y-3">
              <div className="overflow-hidden rounded-xl border-2 border-[#0B3A5B] bg-[#EEF3F6]">
            {point.reports[activePhotoIndex].photoUrl ||
            photoUrls[point.reports[activePhotoIndex].id] ? (
              <img
                src={
                  point.reports[activePhotoIndex].photoUrl ??
                  photoUrls[point.reports[activePhotoIndex].id]
                }
                alt={point.reports[activePhotoIndex].photoCaption}
                className="max-h-[360px] w-full object-contain"
              />
            ) : (
              <p className="p-8 text-center text-sm text-[#5B6B7B]" role="status">
                {isPhotoLoading ? "Memuat foto…" : "Foto belum tersedia."}
              </p>
            )}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <p className="font-bold text-[#0B3A5B]">
                    {point.reports[activePhotoIndex].reporterAlias} •{" "}
                    {point.reports[activePhotoIndex].ticketNumber}
                  </p>
                  <p className="text-[#5B6B7B]">
                    {point.reports[activePhotoIndex].photoCaption}
                  </p>
                </div>
                <span className="text-[#5B6B7B]">
                  {point.reports[activePhotoIndex].submittedAt}
                </span>
              </div>

              {point.reports.length > 1 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {point.reports.map((r, i) => (
                    <Button
                      key={r.id}
                      type="button"
                      size="sm"
                      variant={i === activePhotoIndex ? "navy" : "outline"}
                      onClick={() => setActivePhotoIndex(i)}
                    >
                      {r.reporterAlias}
                    </Button>
                  ))}
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Dialog Koreksi hasil AI */}
      <Dialog
        open={Boolean(editingReport)}
        onOpenChange={(open) => {
          if (!open) setEditingReport(null);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Koreksi Hasil AI</DialogTitle>
            <DialogDescription>
              Petugas berwenang penuh memperbaiki kategori maupun temuan visual
              untuk tiket {editingReport?.ticketNumber}.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-[#0B3A5B]">
                Kategori Terkoreksi
              </label>
              <Select
                value={editCategory}
                onValueChange={(v) => setEditCategory(v as IssueCategory)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Drainase">Drainase</SelectItem>
                  <SelectItem value="Sampah">Sampah</SelectItem>
                  <SelectItem value="Lainnya">Lainnya</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-[#0B3A5B]">
                Temuan Visual Terkoreksi
              </label>
              <Textarea
                rows={3}
                value={editFinding}
                onChange={(e) => setEditFinding(e.target.value)}
                placeholder="Masukkan deskripsi temuan visual sesuai pemeriksaan petugas..."
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditingReport(null)}
            >
              Batal
            </Button>
            <Button
              type="button"
              onClick={handleSubmitAiCorrection}
              disabled={!editFinding.trim()}
            >
              Simpan koreksi
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
