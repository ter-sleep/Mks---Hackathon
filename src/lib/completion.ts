import type { IssuePoint } from "@/types/resilience";

const WITA_OFFSET = 8 * 60 * 60 * 1000;

export function completionHistory(issue: IssuePoint): IssuePoint["statusHistory"] {
  const { closedAt, status, statusHistory } = issue;
  if (status !== "Selesai" || !closedAt) return statusHistory;
  const time = Date.parse(closedAt);
  if (!Number.isFinite(time) || statusHistory.some((item) =>
    item.status === "Selesai" && item.timestampIso && Date.parse(item.timestampIso) === time
  )) return statusHistory;

  const reverseIndex = [...statusHistory].reverse().findIndex((item) =>
    item.status === "Selesai" && !item.timestampIso
  );
  const fields = { timestampIso: closedAt, reportCount: issue.reports.length };
  if (reverseIndex !== -1) {
    const legacyIndex = statusHistory.length - 1 - reverseIndex;
    return statusHistory.map((item, index) => index === legacyIndex ? { ...item, ...fields } : item);
  }
  return [...statusHistory, {
    ...fields,
    id: `selesai-${closedAt}`,
    status: "Selesai",
    timestamp: new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Makassar", dateStyle: "medium", timeStyle: "short",
    }).format(time) + " WITA",
    actor: "Riwayat laporan",
    note: "Tanggal selesai dari arsip lama.",
  }];
}

export function completionSummary(issues: IssuePoint[], now: Date) {
  const localNow = new Date(now.getTime() + WITA_OFFSET);
  const today = Date.UTC(localNow.getUTCFullYear(), localNow.getUTCMonth(), localNow.getUTCDate());
  const starts = {
    week: today - ((localNow.getUTCDay() + 6) % 7) * 86400000,
    month: Date.UTC(localNow.getUTCFullYear(), localNow.getUTCMonth(), 1),
    year: Date.UTC(localNow.getUTCFullYear(), 0, 1),
  };

  return Object.entries(starts).map(([period, start]) => {
    let points = 0;
    let reports = 0;
    let missingDates = 0;
    for (const issue of issues) {
      const completions = completionHistory(issue)
        .flatMap((item) => item.status === "Selesai" && item.timestampIso ? [{
          time: Date.parse(item.timestampIso),
          count: item.reportCount ?? issue.reports.length,
        }] : []);
      const matching = completions
        .filter((item) => Number.isFinite(item.time) &&
          item.time >= start - WITA_OFFSET && item.time <= now.getTime())
        .sort((a, b) => b.time - a.time);
      if (matching.length > 0) {
        points++;
        reports += matching[0].count;
      }
      if (issue.status === "Selesai" &&
        !completions.some((item) => Number.isFinite(item.time))) missingDates++;
    }
    return { period, points, reports, missingDates };
  });
}
