import React, { createContext, useContext, useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { INITIAL_ISSUE_POINTS } from "@/data/mockIssues";
import { completionHistory } from "@/lib/completion";
import { isFirebaseConfigured } from "@/lib/firebase";
import { daysSince, findNearestIssue, splitSimulationPoint, statusAfterReport } from "@/lib/triage";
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
  splitReport: (pointId: string, reportId: string) => Promise<void>;
  connectionError: string;
}

const ResilienceContext = createContext<ResilienceContextValue | null>(null);

function formatNowWita(): string {
  return `${new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Makassar",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date())} WITA`;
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
    if (point.status === status) return;
    const timestampIso = new Date().toISOString();
    const nextHistory = [
      ...completionHistory(point),
      {
        id: `hist-${Date.now()}`,
        status,
        timestamp: formatNowWita(),
        timestampIso,
        ...(status === "Selesai" ? { reportCount: point.reports.length } : {}),
        actor: "Petugas OPD",
        note: `Status diubah menjadi ${status}.`,
      },
    ];
    const verifiedByOfficer =
      status === "Baru" ? point.verifiedByOfficer : true;
    const closedAt = status === "Selesai"
      ? timestampIso
      : null;
    if (firebaseMode) {
      const { saveIssueChanges } = await import("@/lib/reportStore");
      await saveIssueChanges(pointId, {
        status,
        verifiedByOfficer,
        statusHistory: nextHistory,
        closedAt,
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
          closedAt: closedAt ?? undefined,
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

  const splitReport = async (pointId: string, reportId: string) => {
    if (firebaseMode) throw new Error("Pemisahan Firebase belum tersedia.");
    const point = issues.find((item) => item.id === pointId);
    if (!point) throw new Error("Titik laporan tidak ditemukan.");
    const { original, separated } = splitSimulationPoint(
      point, reportId, `titik-pisah-${crypto.randomUUID()}`, formatNowWita()
    );
    setIssues((previous) => [
      separated,
      ...previous.map((item) => item.id === pointId ? original : item),
    ]);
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

    const nearbyPoint = findNearestIssue(issues, input.category, input.coords);

    if (nearbyPoint) {
      const nextCount = nearbyPoint.reports.length + 1;
      const { reopened: reopensClosed, isRecurring: nextRecurring, status: nextStatus } =
        statusAfterReport(nearbyPoint.status, nearbyPoint.isRecurring);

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
            submittedAtIso: new Date().toISOString(),
            description:
              input.description.trim() || "(Laporan foto tanpa keterangan teks)",
            photoUrl: input.photoUrl,
            photoCaption: input.photoName || "Foto laporan warga",
            aiAnalysis,
            coords: input.coords,
          });

          const nextReporterScore = Math.min(1, nextCount * 0.2);
          const nextReasonParts = [`${nextCount} pelapor`];
          const daysOpen = reopensClosed ? 0
            : pt.openedAt ? daysSince(pt.openedAt, new Date()) : pt.daysOpen;
          if (nextRecurring) nextReasonParts.push("muncul kembali");
          if (daysOpen >= 3) nextReasonParts.push(`${daysOpen} hari terbuka`);

          return {
            ...pt,
            status: nextStatus,
            isRecurring: nextRecurring,
            openedAt: reopensClosed ? new Date().toISOString() : pt.openedAt,
            closedAt: reopensClosed ? undefined : pt.closedAt,
            daysOpen,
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
                ? "Titik muncul kembali — dilaporkan kembali setelah sebelumnya Selesai"
                : pt.componentReasons.recurring,
            },
            reports: updatedReports,
            statusHistory: [
              ...completionHistory(pt),
              {
                id: `hist-${Date.now()}`,
                status: nextStatus,
                timestamp: formatNowWita(),
                actor: "Sistem Triase",
                note: reopensClosed
                  ? `Laporan ${ticketNumber} digabung dan menandai titik ini MUNCUL KEMBALI.`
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
      triageCoords: input.coords,
      category: input.category,
      status: "Baru",
      isRecurring: false,
      reasonSummary: "1 pelapor, baru masuk",
      daysOpen: 0,
      openedAt: new Date().toISOString(),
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
        recurring: "Belum tercatat sebagai titik yang muncul kembali",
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
          submittedAtIso: new Date().toISOString(),
          description:
            input.description.trim() || "(Laporan foto tanpa keterangan teks)",
          photoUrl: input.photoUrl,
          photoCaption: input.photoName || "Foto laporan warga",
          aiAnalysis,
          coords: input.coords,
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
        splitReport,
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
