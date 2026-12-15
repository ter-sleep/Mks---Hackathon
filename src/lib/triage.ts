import type { IssueCategory, IssuePoint, IssueStatus } from "@/types/resilience";

export const MERGE_RADIUS_METERS = 100;

export function daysSince(openedAt: string, end: Date): number {
  const start = Date.parse(openedAt);
  if (!Number.isFinite(start) || !Number.isFinite(end.getTime())) {
    throw new Error("Tanggal laporan tidak valid.");
  }
  return Math.max(0, Math.floor((end.getTime() - start) / 86_400_000));
}

export function statusAfterReport(status: IssueStatus, isRecurring: boolean) {
  const reopened = status === "Selesai";
  return {
    status: reopened ? "Baru" as const : status,
    isRecurring: isRecurring || reopened,
    reopened,
  };
}

export function splitSimulationPoint(point: IssuePoint, reportId: string, newId: string, timestamp: string) {
  const report = point.reports.find((item) => item.id === reportId);
  if (!report || point.reports.length < 2) {
    throw new Error("Laporan tidak dapat dipisahkan dari titik ini.");
  }
  const remaining = point.reports.filter((item) => item.id !== reportId);
  const relabel = (reports: typeof point.reports) =>
    reports.map((item, index) => ({
      ...item,
      reporterAlias: `Pelapor ${index + 1} dari ${reports.length}`,
    }));
  const exactCoords = report.coords;
  const coords = exactCoords ?? point.publicCoords;
  const count = remaining.length;
  const original: IssuePoint = {
    ...point,
    reports: relabel(remaining),
    reasonSummary: `${count} laporan setelah pemisahan`,
    components: { ...point.components, reporters: Math.min(1, count * 0.2) },
    componentReasons: { ...point.componentReasons, reporters: `${count} laporan setelah pemisahan petugas` },
    statusHistory: [...point.statusHistory, {
      id: `${newId}-asal`,
      status: point.status,
      timestamp,
      actor: "Petugas",
      note: `Laporan ${report.ticketNumber} dipisahkan dari titik ini.`,
    }],
  };
  const separated: IssuePoint = {
    ...point,
    id: newId,
    name: `Laporan terpisah: ${point.name}`,
    address: exactCoords ? point.address : `${point.address} — posisi laporan belum tersedia`,
    publicCoords: [Number(coords[0].toFixed(3)), Number(coords[1].toFixed(3))],
    triageCoords: exactCoords,
    status: "Baru",
    isRecurring: false,
    reasonSummary: "1 laporan dipisahkan; menunggu verifikasi",
    reports: relabel([report]),
    daysOpen: 0,
    openedAt: report.submittedAtIso,
    closedAt: undefined,
    verifiedByOfficer: false,
    components: { severity: 0, reporters: 0.2, recurring: 0, age: 0, publicFacility: 0 },
    componentReasons: {
      severity: "Menunggu verifikasi petugas",
      reporters: "1 laporan dipisahkan petugas",
      recurring: "Belum tercatat sebagai titik yang muncul kembali",
      age: report.submittedAtIso ? "Dihitung dari tanggal laporan" : "Tanggal laporan contoh tidak tersedia",
      publicFacility: "Belum dihitung",
    },
    officerNotes: "",
    statusHistory: [{
      id: `${newId}-baru`,
      status: "Baru",
      timestamp,
      actor: "Petugas",
      note: `Laporan ${report.ticketNumber} dipisahkan dari ${point.name}.`,
    }],
  };
  return { original, separated };
}

export function distanceMeters(a: [number, number], b: [number, number]): number {
  const radians = Math.PI / 180;
  const dLat = (b[0] - a[0]) * radians;
  const dLng = (b[1] - a[1]) * radians;
  const h = Math.sin(dLat / 2) ** 2 +
    Math.cos(a[0] * radians) * Math.cos(b[0] * radians) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371000 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function findNearestIssue<T extends {
  category: IssueCategory;
  publicCoords: [number, number];
  triageCoords?: [number, number];
}>(
  issues: T[],
  category: IssueCategory,
  coords: [number, number],
  radiusMeters = MERGE_RADIUS_METERS
): T | undefined {
  let nearest: T | undefined;
  let nearestDistance = radiusMeters;
  for (const issue of issues) {
    if (issue.category !== category) continue;
    const distance = distanceMeters(issue.triageCoords ?? issue.publicCoords, coords);
    if (distance <= nearestDistance) {
      nearest = issue;
      nearestDistance = distance;
    }
  }
  return nearest;
}
