export type IssueCategory = "Sampah" | "Drainase" | "Lainnya";

export type IssueStatus = "Baru" | "Diverifikasi" | "Ditangani" | "Selesai";

export interface WeightConfig {
  severity: number;
  reporters: number;
  recurring: number;
  age: number;
  publicFacility: number;
}

export interface ScoreComponents {
  severity: number; // 0 to 1
  reporters: number; // 0 to 1
  recurring: number; // 0 to 1
  age: number; // 0 to 1
  publicFacility: number; // 0 to 1
}

export interface ComponentReasons {
  severity: string;
  reporters: string;
  recurring: string;
  age: string;
  publicFacility: string;
}

export interface AIAnalysis {
  category: IssueCategory;
  visualFinding: string;
  isUncertain: boolean;
  correctedByOfficer?: boolean;
}

export interface MergedReport {
  id: string;
  ticketNumber: string;
  reporterAlias: string;
  submittedAt: string;
  submittedAtIso?: string;
  description: string;
  photoUrl?: string;
  photoCaption: string;
  aiAnalysis: AIAnalysis;
  coords?: [number, number];
}

export interface StatusHistoryItem {
  id: string;
  status: IssueStatus;
  timestamp: string;
  timestampIso?: string;
  reportCount?: number;
  actor: string;
  note: string;
}

export interface IssuePoint {
  id: string;
  name: string;
  district: string;
  address: string;
  /** Koordinat publik yang sedikit dikaburkan (~50-100m radius klaster) demi privasi pelapor */
  publicCoords: [number, number];
  /** Koordinat klaster untuk simulasi; tidak disimpan dalam dokumen publik. */
  triageCoords?: [number, number];
  category: IssueCategory;
  status: IssueStatus;
  isRecurring: boolean;
  reasonSummary: string;
  components: ScoreComponents;
  componentReasons: ComponentReasons;
  reports: MergedReport[];
  officerNotes: string;
  statusHistory: StatusHistoryItem[];
  daysOpen: number;
  openedAt?: string;
  closedAt?: string;
  verifiedByOfficer: boolean;
  simulation?: boolean;
}

export interface NewReportInput {
  photoUrl: string;
  photoName: string;
  description: string;
  coords: [number, number];
  address: string;
  district: string;
  category: IssueCategory;
  aiPrivacyConsent: boolean;
}
