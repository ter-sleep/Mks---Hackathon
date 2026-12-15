import {
  collection,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  onSnapshot,
  serverTimestamp,
  setDoc,
  Timestamp,
  writeBatch,
  type DocumentData,
} from "firebase/firestore";
import { z } from "zod";
import { getFirebaseApp } from "@/lib/firebase";
import { MAX_PHOTO_BYTES } from "@/lib/photo";
import { analysisSchema, uncertainAnalysis } from "@/lib/analysis";
import { publicPointSchema, reportCategorySchema as categorySchema, toPublicGrid, type PublicPoint } from "@/lib/publicPoints";
import type {
  AIAnalysis,
  ComponentReasons,
  IssuePoint,
  MergedReport,
  NewReportInput,
  ScoreComponents,
  StatusHistoryItem,
} from "@/types/resilience";
import type { SubmitReportResult } from "@/context/ResilienceContext";

const statusSchema = z.enum(["Baru", "Diverifikasi", "Ditangani", "Selesai"]);
const componentsSchema: z.ZodType<ScoreComponents> = z.object({
  severity: z.number().min(0).max(1),
  reporters: z.number().min(0).max(1),
  recurring: z.number().min(0).max(1),
  age: z.number().min(0).max(1),
  publicFacility: z.number().min(0).max(1),
});
const storedAnalysisSchema = analysisSchema.extend({
  correctedByOfficer: z.boolean().optional(),
});
const reasonsSchema: z.ZodType<ComponentReasons> = z.object({
  severity: z.string(),
  reporters: z.string(),
  recurring: z.string(),
  age: z.string(),
  publicFacility: z.string(),
});
// Missing or malformed legacy dates must not hide an otherwise valid archive.
const legacyDateSchema = z.string().datetime().optional().catch(undefined);
const historySchema: z.ZodType<StatusHistoryItem> = z.object({
  id: z.string(),
  status: statusSchema,
  timestamp: z.string(),
  timestampIso: legacyDateSchema,
  reportCount: z.number().int().nonnegative().optional(),
  actor: z.string(),
  note: z.string(),
});
const coordinatesSchema = z.tuple([z.number(), z.number()]);
export const issueSchema = z.object({
  name: z.string(),
  district: z.string(),
  address: z.string(),
  publicCoords: coordinatesSchema,
  category: categorySchema,
  status: statusSchema,
  isRecurring: z.boolean(),
  reasonSummary: z.string(),
  components: componentsSchema,
  componentReasons: reasonsSchema,
  officerNotes: z.string(),
  statusHistory: z.array(historySchema),
  daysOpen: z.number(),
  verifiedByOfficer: z.boolean(),
  createdAt: z.instanceof(Timestamp).nullable().optional(),
  closedAt: legacyDateSchema,
});
const reportSchema = z.object({
  issueId: z.string(),
  ticketNumber: z.string(),
  category: categorySchema,
  description: z.string(),
  submittedAt: z.string(),
  photoId: z.string(),
  photoCaption: z.string(),
  aiAnalysis: storedAnalysisSchema,
  coords: coordinatesSchema,
  address: z.string(),
  district: z.string(),
  simulation: z.literal(false),
  aiPrivacyConsent: z.literal(true),
});
const photoSchema = z.object({
  reportId: z.string(),
  contentType: z.literal("image/jpeg"),
  data: z.string().min(1).max(900000),
  bytes: z.number().int().positive().max(MAX_PHOTO_BYTES),
});

function serializedReport(
  reportId: string,
  raw: DocumentData,
  reporterIndex: number,
  reporterCount: number
): MergedReport | null {
  const parsed = reportSchema.safeParse(raw);
  if (!parsed.success) {
    console.error("Format laporan petugas tidak valid.", {
      reportId,
      issues: parsed.error.issues,
    });
    return null;
  }
  const report = parsed.data;
  return {
    id: reportId,
    ticketNumber: report.ticketNumber,
    reporterAlias: `Pelapor ${reporterIndex} dari ${reporterCount}`,
    submittedAt: new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Makassar",
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(report.submittedAt)),
    description: report.description || "(Laporan foto tanpa keterangan teks)",
    photoCaption: report.photoCaption,
    aiAnalysis: report.aiAnalysis,
  };
}

export function watchIssues(
  isOfficer: boolean,
  onIssues: (issues: IssuePoint[]) => void,
  onError: (message: string) => void
) {
  const db = getFirestore(getFirebaseApp());
  return onSnapshot(
    collection(db, "issues"),
    async (snapshot) => {
      try {
        const reports = isOfficer
          ? await getDocs(collection(db, "privateReports"))
          : null;
        const issues: IssuePoint[] = [];

        for (const issueDocument of snapshot.docs) {
          const parsed = issueSchema.safeParse(issueDocument.data());
          if (!parsed.success) {
            console.error("Format titik laporan tidak valid.", {
              issueId: issueDocument.id,
              issues: parsed.error.issues,
            });
            continue;
          }
          const value = parsed.data;
          const clusterReports = reports?.docs
            .filter((report) => report.data().issueId === issueDocument.id)
            .map((report, index, matching) =>
              serializedReport(report.id, report.data(), index + 1, matching.length)
            )
            .filter((report): report is MergedReport => report !== null) ?? [];
          issues.push({
            id: issueDocument.id,
            ...value,
            openedAt: value.createdAt?.toDate().toISOString(),
            closedAt: value.closedAt ?? undefined,
            reports: clusterReports,
          });
        }
        onError("");
        onIssues(issues);
      } catch (reason) {
        const message = reason instanceof Error ? reason.message : String(reason);
        onError(`Tidak dapat memuat laporan petugas: ${message}`);
      }
    },
    (reason) => onError(`Tidak dapat memuat peta laporan: ${reason.message}`)
  );
}

export function watchPublicPoints(
  onPoints: (points: PublicPoint[]) => void,
  onError: (reason: Error) => void
) {
  return onSnapshot(
    collection(getFirestore(getFirebaseApp()), "publicPoints"),
    (snapshot) => {
      const points: PublicPoint[] = [];
      for (const point of snapshot.docs) {
        const parsed = publicPointSchema.safeParse(point.data());
        if (parsed.success) points.push(parsed.data);
        else console.error("Format titik peta warga tidak valid.", point.id, parsed.error.issues);
      }
      onPoints(points);
    },
    onError
  );
}

export async function writeCitizenReport(
  input: NewReportInput,
  analysis: AIAnalysis
): Promise<{ point: IssuePoint; result: SubmitReportResult }> {
  const [, data] = input.photoUrl.split(",", 2);
  if (!data || !/^image\/jpeg$/i.test(input.photoUrl.slice(5, input.photoUrl.indexOf(";")))) {
    throw new Error("Foto harus berupa JPEG yang sudah dipadatkan.");
  }
  const photoBytes = Math.floor((data.length * 3) / 4) -
    (data.endsWith("==") ? 2 : data.endsWith("=") ? 1 : 0);
  if (photoBytes > MAX_PHOTO_BYTES) {
    throw new Error("Ukuran foto setelah dipadatkan harus di bawah 700 KB.");
  }
  const reportId = doc(collection(getFirestore(getFirebaseApp()), "privateReports")).id;
  const issueId = doc(collection(getFirestore(getFirebaseApp()), "issues")).id;
  const ticketNumber = `LD-${new Date().getFullYear()}-${reportId.slice(0, 8).toUpperCase()}`;
  const publicCoords: [number, number] = [
    Number(input.coords[0].toFixed(3)),
    Number(input.coords[1].toFixed(3)),
  ];
  const description = input.description.trim();
  const resultAnalysis = analysis ?? uncertainAnalysis(input.category);
  const report: MergedReport = {
    id: reportId,
    ticketNumber,
    reporterAlias: "Pelapor 1 dari 1",
    submittedAt: new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Makassar",
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date()),
    description: description || "(Laporan foto tanpa keterangan teks)",
    photoUrl: input.photoUrl,
    photoCaption: input.photoName || "Foto laporan warga",
    aiAnalysis: resultAnalysis,
  };
  const point: IssuePoint = {
    id: issueId,
    name: `${input.category} ${input.district}`,
    district: input.district,
    address: "Lokasi perkiraan; lokasi tepat hanya tersedia untuk petugas",
    publicCoords,
    category: input.category,
    status: "Baru",
    isRecurring: false,
    reasonSummary: "1 laporan; menunggu penggabungan petugas",
    components: {
      severity: 0,
      reporters: 0.2,
      recurring: 0,
      age: 0,
      publicFacility: 0,
    },
    componentReasons: {
      severity: "Menunggu verifikasi petugas",
      reporters: "1 laporan warga",
      recurring: "Belum tercatat sebagai titik yang muncul kembali",
      age: "Laporan baru",
      publicFacility: "Belum dihitung",
    },
    reports: [report],
    officerNotes: "",
    statusHistory: [],
    daysOpen: 0,
    openedAt: new Date().toISOString(),
    verifiedByOfficer: false,
  };

  const db = getFirestore(getFirebaseApp());
  const batch = writeBatch(db);
  batch.set(doc(db, "publicPoints", issueId), {
    category: point.category,
    grid: toPublicGrid(input.coords),
  } satisfies PublicPoint);
  batch.set(doc(db, "issues", issueId), {
    name: point.name,
    district: point.district,
    address: point.address,
    publicCoords: point.publicCoords,
    category: point.category,
    status: point.status,
    isRecurring: point.isRecurring,
    reasonSummary: point.reasonSummary,
    components: point.components,
    componentReasons: point.componentReasons,
    reports: [],
    officerNotes: "",
    statusHistory: [],
    daysOpen: 0,
    verifiedByOfficer: false,
    createdAt: serverTimestamp(),
    simulation: false,
    sourceReportId: reportId,
  });
  batch.set(doc(db, "privateReports", reportId), {
    issueId,
    ticketNumber,
    category: input.category,
    description,
    submittedAt: new Date().toISOString(),
    photoId: reportId,
    photoCaption: report.photoCaption,
    aiAnalysis: resultAnalysis,
    coords: input.coords,
    address: input.address,
    district: input.district,
    simulation: false,
    aiPrivacyConsent: input.aiPrivacyConsent,
  });
  batch.set(doc(db, "reportPhotos", reportId), {
    reportId,
    contentType: "image/jpeg",
    data,
    bytes: photoBytes,
  });
  await batch.commit();

  return {
    point,
    result: {
      ticketNumber,
      pointId: issueId,
      pointName: point.name,
      mergedWithExisting: false,
      aiAnalysis: resultAnalysis,
    },
  };
}

export async function getReportPhoto(reportId: string): Promise<string> {
  const snapshot = await getDoc(
    doc(getFirestore(getFirebaseApp()), "reportPhotos", reportId)
  );
  if (!snapshot.exists()) throw new Error("Foto laporan tidak ditemukan.");
  const photo = photoSchema.parse(snapshot.data());
  return `data:${photo.contentType};base64,${photo.data}`;
}

export async function saveIssueChanges(
  issueId: string,
  changes: Record<string, unknown>
) {
  await setDoc(
    doc(getFirestore(getFirebaseApp()), "issues", issueId),
    changes,
    { merge: true }
  );
}

export async function saveReportAnalysis(reportId: string, analysis: AIAnalysis) {
  await setDoc(
    doc(getFirestore(getFirebaseApp()), "privateReports", reportId),
    { aiAnalysis: analysis },
    { merge: true }
  );
}

