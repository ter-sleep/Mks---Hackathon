import React, { createContext, useContext, useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { INITIAL_ISSUE_POINTS } from "@/data/mockIssues";
import { isFirebaseConfigured } from "@/lib/firebase";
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
  verifyPoint: (pointId: string) => Promise<void>;
  changePointStatus: (pointId: string, status: IssueStatus) => Promise<void>;
  saveOfficerNotes: (pointId: string, notes: string) => Promise<void>;
  correctAiResult: (
    pointId: string,
    reportId: string,
    category: IssueCategory,
    visualFinding: string
  ) => Promise<void>;
  submitCitizenReport: (
    input: NewReportInput,
    aiAnalysis: AIAnalysis
  ) => Promise<SubmitReportResult>;
  getPhoto: (reportId: string) => Promise<string>;
  connectionError: string;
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

export function ResilienceProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const firebaseMode = isFirebaseConfigured();
  const { isOfficer } = useAuth();
  const [issues, setIssues] = useState<IssuePoint[]>(() =>
    firebaseMode ? [] : INITIAL_ISSUE_POINTS
  );
  const [connectionError, setConnectionError] = useState("");
  const [weights, setWeights] = useState<WeightConfig>(DEFAULT_WEIGHTS);
  const [ticketSeq, setTicketSeq] = useState<number>(123);

  useEffect(() => {
    if (!firebaseMode) return;
    if (!isOfficer) {
      setIssues([]);
      setConnectionError("");
      return;
    }
    let active = true;
    let unsubscribe: (() => void) | undefined;
    void import("@/lib/reportStore")
      .then(({ watchIssues }) => {
        if (active) {
          unsubscribe = watchIssues(
            isOfficer,
            (next) => { if (active) setIssues(next); },
            (message) => { if (active) setConnectionError(message); }
          );
        }
      })
      .catch((reason: unknown) => {
        if (active) {
          setConnectionError(
            reason instanceof Error ? reason.message : String(reason)
          );
        }
      });
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [firebaseMode, isOfficer]);

  const updateWeights = (next: WeightConfig) => {
    setWeights(next);
  };

  const resetWeights = () => {
    setWeights(DEFAULT_WEIGHTS);
  };

  const verifyPoint = async (pointId: string) => {
    const point = issues.find((pt) => pt.id === pointId);
    if (!point) return;
    const nextStatus: IssueStatus =
      point.status === "Baru" ? "Diverifikasi" : point.status;
    const nextHistory = [
      ...point.statusHistory,
      {
        id: `hist-${Date.now()}`,
        status: nextStatus,
        timestamp: formatNowWita(),
        actor: "Petugas Lapangan",
        note: "Titik dan temuan visual diverifikasi oleh petugas.",
      },
    ];
    if (firebaseMode) {
      const { saveIssueChanges } = await import("@/lib/reportStore");
      await saveIssueChanges(pointId, {
        verifiedByOfficer: true,
        status: nextStatus,
        statusHistory: nextHistory,
      });
    }
    setIssues((prev) =>
      prev.map((pt) => {
        if (pt.id !== pointId) return pt;
        return {
          ...pt,
          verifiedByOfficer: true,
          status: nextStatus,
          statusHistory: nextHistory,
        };
      })
    );
  };

  const changePointStatus = async (pointId: string, status: IssueStatus) => {
    const point = issues.find((pt) => pt.id === pointId);
    if (!point) return;
    const nextHistory = [
      ...point.statusHistory,
      {
        id: `hist-${Date.now()}`,
        status,
        timestamp: formatNowWita(),
        actor: "Petugas OPD",
        note: `Status diubah menjadi ${status}.`,
      },
    ];
    const verifiedByOfficer =
      status === "Baru" ? point.verifiedByOfficer : true;
    if (firebaseMode) {
      const { saveIssueChanges } = await import("@/lib/reportStore");
      await saveIssueChanges(pointId, {
        status,
        verifiedByOfficer,
        statusHistory: nextHistory,
      });
    }
    setIssues((prev) =>
      prev.map((pt) => {
        if (pt.id !== pointId) return pt;
        return {
          ...pt,
          status,
          verifiedByOfficer,
          statusHistory: nextHistory,
        };
      })
    );
  };

  const saveOfficerNotes = async (pointId: string, notes: string) => {
    if (firebaseMode) {
      const { saveIssueChanges } = await import("@/lib/reportStore");
      await saveIssueChanges(pointId, { officerNotes: notes });
    }
    setIssues((prev) =>
      prev.map((pt) => (pt.id === pointId ? { ...pt, officerNotes: notes } : pt))
    );
  };

  const correctAiResult = async (
    pointId: string,
    reportId: string,
    category: IssueCategory,
    visualFinding: string
  ) => {
    const point = issues.find((pt) => pt.id === pointId);
    const report = point?.reports.find((item) => item.id === reportId);
    if (!report) throw new Error("Laporan tidak ditemukan.");
    const correctedAnalysis = {
      ...report.aiAnalysis,
      category,
      visualFinding,
      isUncertain: false,
      correctedByOfficer: true,
    };
    if (firebaseMode) {
      const { saveReportAnalysis } = await import("@/lib/reportStore");
      await saveReportAnalysis(reportId, correctedAnalysis);
    }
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
                    ...correctedAnalysis,
                  },
                }
              : rep
          ),
        };
      })
    );
  };

  const submitCitizenReport = async (
    input: NewReportInput,
    aiAnalysis: AIAnalysis
  ): Promise<SubmitReportResult> => {
    if (firebaseMode) {
      const { writeCitizenReport } = await import("@/lib/reportStore");
      const { result } = await writeCitizenReport(input, aiAnalysis);
      return result;
    }
    const seq = ticketSeq;
    setTicketSeq((s) => s + 1);
    const ticketNumber = `LD-2026-${String(seq).padStart(5, "0")}`;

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
    const publicCoords: [number, number] = [
      Number(input.coords[0].toFixed(3)),
      Number(input.coords[1].toFixed(3)),
    ];
    const newId = `titik-baru-${Date.now()}`;
    const shortLabel = `${input.category} ${input.district}`;

    const newPoint: IssuePoint = {
      id: newId,
      name: shortLabel,
      district: input.district,
      address: `${input.address} (titik publik dikaburkan)`,
      publicCoords,
      category: input.category,
      status: "Baru",
      isRecurring: false,
      reasonSummary: "1 pelapor, baru masuk",
      daysOpen: 0,
      verifiedByOfficer: false,
      components: {
        severity: 0,
        reporters: 0.2,
        recurring: 0.0,
        age: 0.2,
        publicFacility: 0.5,
      },
      componentReasons: {
        severity: "Menunggu verifikasi petugas",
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
        issues: firebaseMode && !isOfficer ? [] : issues,
        connectionError,
        weights,
        updateWeights,
        resetWeights,
        verifyPoint,
        changePointStatus,
        saveOfficerNotes,
        correctAiResult,
        submitCitizenReport,
        getPhoto: async (reportId) =>
          (await import("@/lib/reportStore")).getReportPhoto(reportId),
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
