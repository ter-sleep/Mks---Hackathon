import React, { createContext, useContext, useState } from "react";
import { INITIAL_ISSUE_POINTS } from "@/data/mockIssues";
import { DEFAULT_WEIGHTS } from "@/lib/utils";
import type {
  AIAnalysis,
  IssueCategory,
  IssuePoint,
  IssueStatus,
  NewReportInput,
  WeightConfig,
} from "@/types/resilience";

export interface SubmitReportResult {
  ticketNumber: string;
  pointId: string;
  pointName: string;
  mergedWithExisting: boolean;
  aiAnalysis: AIAnalysis;
}

interface ResilienceContextValue {
  issues: IssuePoint[];
  weights: WeightConfig;
  updateWeights: (next: WeightConfig) => void;
  resetWeights: () => void;
  verifyPoint: (pointId: string) => void;
  changePointStatus: (pointId: string, status: IssueStatus) => void;
  saveOfficerNotes: (pointId: string, notes: string) => void;
  correctAiResult: (
    pointId: string,
    reportId: string,
    category: IssueCategory,
    visualFinding: string
  ) => void;
  submitCitizenReport: (input: NewReportInput) => SubmitReportResult;
}

const ResilienceContext = createContext<ResilienceContextValue | null>(null);

function distanceMeters(a: [number, number], b: [number, number]): number {
  const R = 6371000;
  const dLat = ((b[0] - a[0]) * Math.PI) / 180;
  const dLng = ((b[1] - a[1]) * Math.PI) / 180;
  const lat1 = (a[0] * Math.PI) / 180;
  const lat2 = (b[0] * Math.PI) / 180;
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function formatNowWita(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `Hari ini, ${hh}:${mm} WITA`;
}

function generateSimulatedAiAnalysis(input: NewReportInput): AIAnalysis {
  const descLower = input.description.toLowerCase();
  const nameLower = input.photoName.toLowerCase();

  // Simulasikan kondisi tidak pasti jika gambar minim cahaya/kabur atau kategori Lainnya
  const looksUnclear =
    nameLower.includes("kabur") ||
    nameLower.includes("gelap") ||
    nameLower.includes("blur") ||
    descLower.includes("kurang jelas") ||
    descLower.includes("gelap") ||
    (input.category === "Lainnya" && input.description.trim().length < 15);

  if (looksUnclear) {
    return {
      category: input.category,
      visualFinding:
        "Detail visual di foto kurang tajam untuk dipastikan secara otomatis",
      confidence: 0.44,
      isUncertain: true,
    };
  }

  if (input.category === "Drainase") {
    const hasPlasticHint =
      descLower.includes("sampah") || descLower.includes("plastik");
    return {
      category: "Drainase",
      visualFinding: hasPlasticHint
        ? "Saluran tampak tersumbat sampah dengan genangan di tepi jalan"
        : "Mulut saluran drainase tampak terhambat material dan terdapat genangan",
      confidence: 0.87,
      isUncertain: false,
    };
  }

  if (input.category === "Sampah") {
    return {
      category: "Sampah",
      visualFinding:
        "Tampak tumpukan sampah rumah tangga di ruang terbuka tepi jalan",
      confidence: 0.89,
      isUncertain: false,
    };
  }

  return {
    category: "Lainnya",
    visualFinding:
      "Terlihat gangguan kebersihan/lingkungan di area jalan, perlu peninjauan petugas",
    confidence: 0.51,
    isUncertain: true,
  };
}

export function ResilienceProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [issues, setIssues] = useState<IssuePoint[]>(INITIAL_ISSUE_POINTS);
  const [weights, setWeights] = useState<WeightConfig>(DEFAULT_WEIGHTS);
  const [ticketSeq, setTicketSeq] = useState<number>(123);

  const updateWeights = (next: WeightConfig) => {
    setWeights(next);
  };

  const resetWeights = () => {
    setWeights(DEFAULT_WEIGHTS);
  };

  const verifyPoint = (pointId: string) => {
    setIssues((prev) =>
      prev.map((pt) => {
        if (pt.id !== pointId) return pt;
        const nextStatus: IssueStatus =
          pt.status === "Baru" ? "Diverifikasi" : pt.status;
        return {
          ...pt,
          verifiedByOfficer: true,
          status: nextStatus,
          statusHistory: [
            ...pt.statusHistory,
            {
              id: `hist-${Date.now()}`,
              status: nextStatus,
              timestamp: formatNowWita(),
              actor: "Petugas Lapangan",
              note: "Titik dan temuan visual diverifikasi oleh petugas.",
            },
          ],
        };
      })
    );
  };

  const changePointStatus = (pointId: string, status: IssueStatus) => {
    setIssues((prev) =>
      prev.map((pt) => {
        if (pt.id !== pointId) return pt;
        return {
          ...pt,
          status,
          verifiedByOfficer: status === "Baru" ? pt.verifiedByOfficer : true,
          statusHistory: [
            ...pt.statusHistory,
            {
              id: `hist-${Date.now()}`,
              status,
              timestamp: formatNowWita(),
              actor: "Petugas OPD",
              note: `Status diubah menjadi ${status}.`,
            },
          ],
        };
      })
    );
  };

  const saveOfficerNotes = (pointId: string, notes: string) => {
    setIssues((prev) =>
      prev.map((pt) => (pt.id === pointId ? { ...pt, officerNotes: notes } : pt))
    );
  };

  const correctAiResult = (
    pointId: string,
    reportId: string,
    category: IssueCategory,
    visualFinding: string
  ) => {
    setIssues((prev) =>
      prev.map((pt) => {
        if (pt.id !== pointId) return pt;
        return {
          ...pt,
          reports: pt.reports.map((rep) =>
            rep.id === reportId
              ? {
                  ...rep,
                  aiAnalysis: {
                    ...rep.aiAnalysis,
                    category,
                    visualFinding,
                    isUncertain: false,
                    correctedByOfficer: true,
                  },
                }
              : rep
          ),
        };
      })
    );
  };

  const submitCitizenReport = (input: NewReportInput): SubmitReportResult => {
    const seq = ticketSeq;
    setTicketSeq((s) => s + 1);
    const ticketNumber = `LD-2026-${String(seq).padStart(5, "0")}`;
    const aiAnalysis = generateSimulatedAiAnalysis(input);

    // Cari apakah ada titik yang sama (kategori sama & jarak <= 350 m) untuk digabung
    const nearbyPoint = issues.find(
      (pt) =>
        pt.category === input.category &&
        distanceMeters(pt.publicCoords, input.coords) <= 350
    );

    if (nearbyPoint) {
      const nextCount = nearbyPoint.reports.length + 1;
      const reopensClosed = nearbyPoint.status === "Selesai";
      const nextRecurring = nearbyPoint.isRecurring || reopensClosed;
      const nextStatus: IssueStatus = reopensClosed
        ? "Baru"
        : nearbyPoint.status;

      setIssues((prev) =>
        prev.map((pt) => {
          if (pt.id !== nearbyPoint.id) return pt;
          const updatedReports = pt.reports.map((r, idx) => ({
            ...r,
            reporterAlias: `Pelapor ${idx + 1} dari ${nextCount}`,
          }));
          updatedReports.push({
            id: `rep-${Date.now()}`,
            ticketNumber,
            reporterAlias: `Pelapor ${nextCount} dari ${nextCount}`,
            submittedAt: formatNowWita(),
            description:
              input.description.trim() || "(Laporan foto tanpa keterangan teks)",
            photoUrl: input.photoUrl,
            photoCaption: input.photoName || "Foto laporan warga",
            aiAnalysis,
          });

          const nextReporterScore = Math.min(1, nextCount * 0.2);
          const nextReasonParts = [`${nextCount} pelapor`];
          if (nextRecurring) nextReasonParts.push("kambuh");
          if (pt.daysOpen >= 3) nextReasonParts.push(`${pt.daysOpen} hari terbuka`);

          return {
            ...pt,
            status: nextStatus,
            isRecurring: nextRecurring,
            reasonSummary: nextReasonParts.join(", "),
            components: {
              ...pt.components,
              reporters: nextReporterScore,
              recurring: nextRecurring ? 1 : pt.components.recurring,
            },
            componentReasons: {
              ...pt.componentReasons,
              reporters: `${nextCount} laporan warga digabung dalam radius klaster`,
              recurring: nextRecurring
                ? "Titik kambuh — dilaporkan kembali setelah sebelumnya Selesai"
                : pt.componentReasons.recurring,
            },
            reports: updatedReports,
            statusHistory: [
              ...pt.statusHistory,
              {
                id: `hist-${Date.now()}`,
                status: nextStatus,
                timestamp: formatNowWita(),
                actor: "Sistem Triase",
                note: reopensClosed
                  ? `Laporan ${ticketNumber} digabung dan menandai titik ini KAMBUH.`
                  : `Laporan baru ${ticketNumber} digabung ke titik klaster ini.`,
              },
            ],
          };
        })
      );

      return {
        ticketNumber,
        pointId: nearbyPoint.id,
        pointName: nearbyPoint.name,
        mergedWithExisting: true,
        aiAnalysis,
      };
    }

    // Buat titik simulasi baru dengan koordinat publik sedikit dikaburkan (~40m)
    const jitterLat = (Math.random() - 0.5) * 0.0006;
    const jitterLng = (Math.random() - 0.5) * 0.0006;
    const newId = `titik-baru-${Date.now()}`;
    const shortLabel = `${input.category} ${input.district}`;

    const newPoint: IssuePoint = {
      id: newId,
      name: shortLabel,
      district: input.district,
      address: `${input.address} (titik publik dikaburkan)`,
      publicCoords: [
        Number((input.coords[0] + jitterLat).toFixed(5)),
        Number((input.coords[1] + jitterLng).toFixed(5)),
      ],
      category: input.category,
      status: "Baru",
      isRecurring: false,
      reasonSummary: "1 pelapor, baru masuk",
      daysOpen: 0,
      verifiedByOfficer: false,
      components: {
        severity: aiAnalysis.isUncertain ? 0.35 : 0.55,
        reporters: 0.2,
        recurring: 0.0,
        age: 0.2,
        publicFacility: 0.5,
      },
      componentReasons: {
        severity: aiAnalysis.isUncertain
          ? "Menunggu verifikasi petugas (AI kurang yakin)"
          : "Indikasi awal dari visual foto warga",
        reporters: "1 pelapor warga (laporan baru)",
        recurring: "Belum tercatat sebagai titik kambuh",
        age: "Baru dilaporkan hari ini (< 1 hari)",
        publicFacility: "Estimasi jarak fasilitas publik di sekitar titik",
      },
      officerNotes: "",
      statusHistory: [
        {
          id: `hist-${Date.now()}`,
          status: "Baru",
          timestamp: formatNowWita(),
          actor: "Sistem Triase",
          note: `Laporan warga ${ticketNumber} masuk sebagai titik klaster baru.`,
        },
      ],
      reports: [
        {
          id: `rep-${Date.now()}`,
          ticketNumber,
          reporterAlias: "Pelapor 1 dari 1",
          submittedAt: formatNowWita(),
          description:
            input.description.trim() || "(Laporan foto tanpa keterangan teks)",
          photoUrl: input.photoUrl,
          photoCaption: input.photoName || "Foto laporan warga",
          aiAnalysis,
        },
      ],
    };

    setIssues((prev) => [newPoint, ...prev]);

    return {
      ticketNumber,
      pointId: newId,
      pointName: shortLabel,
      mergedWithExisting: false,
      aiAnalysis,
    };
  };

  return (
    <ResilienceContext.Provider
      value={{
        issues,
        weights,
        updateWeights,
        resetWeights,
        verifyPoint,
        changePointStatus,
        saveOfficerNotes,
        correctAiResult,
        submitCitizenReport,
      }}
    >
      {children}
    </ResilienceContext.Provider>
  );
}

export function useResilience() {
  const ctx = useContext(ResilienceContext);
  if (!ctx) {
    throw new Error("useResilience must be used within ResilienceProvider");
  }
  return ctx;
}
