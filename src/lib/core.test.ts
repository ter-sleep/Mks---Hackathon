import { describe, expect, it } from "vitest";
import { FirebaseError } from "firebase/app";
import type { Feature, MultiPolygon } from "geojson";
import { analysisSchema, uncertainAnalysis } from "@/lib/analysis";
import { completionHistory, completionSummary } from "@/lib/completion";
import { getDistrictBoundary, isWithinDistrict } from "@/lib/districts";
import { isMakassarLocation } from "@/lib/makassar";
import { MAX_PHOTO_BYTES } from "@/lib/photo";
import { publicPointSchema, toPublicGrid } from "@/lib/publicPoints";
import { issueSchema } from "@/lib/reportStore";
import { reportSubmissionError } from "@/lib/reportErrors";
import { calculateIssueScore, DEFAULT_WEIGHTS, formatRecurrenceText } from "@/lib/utils";
import { INITIAL_ISSUE_POINTS, MAKASSAR_DISTRICTS } from "@/data/mockIssues";
import { daysSince, distanceMeters, findNearestIssue, splitSimulationPoint, statusAfterReport } from "@/lib/triage";

describe("rekap penyelesaian", () => {
  const now = new Date("2026-12-14T16:00:00Z");
  const base = INITIAL_ISSUE_POINTS[0];
  const completion = (timestampIso: string, reportCount = 2) => ({
    id: timestampIso, status: "Selesai" as const, timestamp: "WITA",
    timestampIso, reportCount, actor: "Petugas", note: "Selesai",
  });

  describe("kesalahan pengiriman laporan", () => {
    it("explains rejected storage permissions without asking citizens to become officers", () => {
      const message = reportSubmissionError(new FirebaseError("permission-denied", "Missing or insufficient permissions."));
      expect(message).toContain("Laporan belum tersimpan");
      expect(message).toContain("firestore.rules");
      expect(message).toContain("App Check");
      expect(message).toContain("Warga tidak perlu login");
    });

    it("distinguishes connection failures and preserves other error messages", () => {
      expect(reportSubmissionError(new FirebaseError("unavailable", "Offline"))).toContain("koneksi internet");
      expect(reportSubmissionError(new Error("Foto terlalu besar"))).toBe("Foto terlalu besar");
    });
  });

  it("uses Monday and WITA calendar boundaries, excluding future completions", () => {
    const dates = [
      "2026-12-13T15:59:59Z",
      "2026-12-13T16:00:00Z",
      "2026-11-30T15:59:59Z",
      "2025-12-31T15:59:59Z",
      "2026-12-14T16:00:01Z",
    ];
    const result = completionSummary(dates.map((date, index) => ({
      ...base, id: String(index), status: "Selesai", closedAt: date,
      statusHistory: [completion(date)],
    })), now);
    expect(result.map((item) => item.points)).toEqual([1, 2, 3]);
    expect(result.map((item) => item.reports)).toEqual([2, 4, 6]);
  });

  it("keeps reopened history and counts a point once per period using its latest completion", () => {
    const result = completionSummary([{
      ...base, status: "Baru", closedAt: undefined,
      statusHistory: [
        completion("2026-12-13T16:00:00Z", 2),
        completion("2026-12-14T00:00:00Z", 3),
      ],
    }], now);
    expect(result.map((item) => item.points)).toEqual([1, 1, 1]);
    expect(result.map((item) => item.reports)).toEqual([3, 3, 3]);
  });

  it("uses legacy closedAt and exposes undated archives instead of inventing dates", () => {
    const result = completionSummary([
      { ...base, status: "Selesai", closedAt: "2026-12-14T00:00:00Z", statusHistory: [] },
      { ...base, id: "undated", status: "Selesai", closedAt: undefined, statusHistory: [] },
      { ...base, id: "invalid", status: "Selesai", closedAt: "invalid", statusHistory: [] },
    ], now);
    expect(result[0].points).toBe(1);
    expect(result[0].reports).toBe(base.reports.length);
    expect(result[0].missingDates).toBe(2);
  });

  it("preserves the date and report count of a legacy completion when the point reopens", () => {
    const { timestampIso, reportCount, ...undated } = completion("2026-12-14T00:00:00Z");
    const point = {
      ...base, status: "Selesai" as const, closedAt: timestampIso, statusHistory: [undated],
      reports: base.reports.slice(0, reportCount),
    };
    const reopened = {
      ...point, status: "Baru" as const, closedAt: undefined, reports: [],
      statusHistory: completionHistory(point),
    };
    expect(completionSummary([reopened], now)[0]).toMatchObject({
      points: 1, reports: point.reports.length,
    });
  });

  it("keeps Firestore archives with malformed completion dates out of the recap, not out of the archive", () => {
    const stored = issueSchema.parse({
      ...base,
      status: "Selesai",
      closedAt: "tanggal lama",
      statusHistory: [completion("tanggal tidak valid")],
    });
    expect(stored.status).toBe("Selesai");
    const result = completionSummary([{ ...stored, id: base.id, reports: base.reports }], now);
    expect(result[0]).toMatchObject({ points: 0, reports: 0, missingDates: 1 });
  });
});

describe("peta warga", () => {
  it("reduces precise locations in the same area to one grid position", () => {
    expect(toPublicGrid([-5.14231, 119.42321])).toEqual([-514, 11942]);
    expect(toPublicGrid([-5.13617, 119.41764])).toEqual([-514, 11942]);
  });

  describe("batas kecamatan dashboard", () => {
    it("provides a polygon for every district filter, including Biringkanaya", () => {
      expect(MAKASSAR_DISTRICTS).toHaveLength(15);
      for (const district of MAKASSAR_DISTRICTS) {
        expect(["Polygon", "MultiPolygon"]).toContain(getDistrictBoundary(district)?.geometry.type);
      }
      expect(getDistrictBoundary("Semua")).toBeUndefined();
    });
  });

  it("rejects precise coordinates and extra fields in public points", () => {
    const point = { category: "Drainase", grid: [-514, 11942] };
    expect(publicPointSchema.safeParse(point).success).toBe(true);
    expect(publicPointSchema.safeParse({ ...point, address: "Lokasi persis" }).success).toBe(false);
    expect(publicPointSchema.safeParse({ ...point, grid: [-514.231, 11942.321] }).success).toBe(false);
  });

  it("filters public grid centers across separate district polygons and excludes holes", () => {
    const district: Feature<MultiPolygon> = {
      type: "Feature",
      properties: {},
      geometry: {
        type: "MultiPolygon",
        coordinates: [
          [
            [[119.39, -5.16], [119.45, -5.16], [119.45, -5.12], [119.39, -5.12], [119.39, -5.16]],
            [[119.41, -5.15], [119.43, -5.15], [119.43, -5.13], [119.41, -5.13], [119.41, -5.15]],
          ],
          [[[119.32, -5.03], [119.35, -5.03], [119.35, -5.01], [119.32, -5.01], [119.32, -5.03]]],
        ],
      },
    };

    expect(isWithinDistrict([-5.14, 119.4], district)).toBe(true);
    expect(isWithinDistrict([-5.02, 119.33], district)).toBe(true);
    expect(isWithinDistrict([-5.14, 119.42], district)).toBe(false);
    expect(isWithinDistrict([-5.14, 119.46], district)).toBe(false);
  });

  it("accepts the public grid for an island location inside Makassar", () => {
    const coords: [number, number] = [-5.0152, 119.3264];
    expect(isMakassarLocation(coords)).toBe(true);
    expect(publicPointSchema.safeParse({ category: "Lainnya", grid: toPublicGrid(coords) }).success).toBe(true);
  });
});

describe("recurrence wording", () => {
  it("updates legacy system wording without changing unrelated words", () => {
    expect(formatRecurrenceText("kambuh, Kambuh, KAMBUH, terkambuh")).toBe(
      "muncul kembali, Muncul kembali, MUNCUL KEMBALI, terkambuh"
    );
    expect(formatRecurrenceText("Belum dilaporkan")).toBe("Belum dilaporkan");
  });
});

describe("contoh laporan simulasi", () => {
  it("uses descriptive names and identifies approximate addresses as simulations", () => {
    for (const point of INITIAL_ISSUE_POINTS) {
      expect(point.name).not.toMatch(/^(Drainase|Sampah) [A-Z]$/);
      expect(point.address).toContain(point.district);
      expect(point.address).toMatch(/simulasi/i);
      expect(point.simulation).toBe(true);
    }
  });
});

describe("report validation and fallback", () => {
  it("accepts only the bounded analysis fields and known categories", () => {
    expect(
      analysisSchema.safeParse({
        category: "Drainase",
        visualFinding: "Saluran terlihat dari foto.",
        isUncertain: false,
      }).success
    ).toBe(true);
    expect(
      analysisSchema.safeParse({
        category: "Drainase",
        visualFinding: "Temuan",
        isUncertain: false,
        confidence: 0.99,
      }).success
    ).toBe(false);
    expect(
      analysisSchema.safeParse({
        category: "Lainnya",
        visualFinding: "x".repeat(401),
        isUncertain: true,
      }).success
    ).toBe(false);
  });

  it("preserves the citizen category and marks unavailable analysis uncertain", () => {
    expect(uncertainAnalysis("Sampah")).toEqual({
      category: "Sampah",
      visualFinding: "Temuan visual belum tersedia. Menunggu verifikasi petugas.",
      isUncertain: true,
    });
  });
});

describe("Makassar location and private-photo limits", () => {
  it("accepts points within Makassar and rejects nearby points outside the city", () => {
    expect(isMakassarLocation([-5.1477, 119.4327])).toBe(true);
    expect(isMakassarLocation([-5.1112, 119.5015])).toBe(true);
    expect(isMakassarLocation([-5.2003, 119.4485])).toBe(false);
    expect(isMakassarLocation([-6.2088, 106.8456])).toBe(false);
  });

  it("caps separately stored report photos below 700 KB", () => {
    expect(MAX_PHOTO_BYTES).toBeLessThan(700 * 1024);
  });
});

describe("priority scoring", () => {
  it("uses the documented weights and returns an integer from 0 to 100", () => {
    expect(
      calculateIssueScore(
        { severity: 1, reporters: 1, recurring: 1, age: 1, publicFacility: 1 },
        DEFAULT_WEIGHTS
      )
    ).toBe(100);
    expect(
      calculateIssueScore(
        { severity: 0, reporters: 0, recurring: 0, age: 0, publicFacility: 0 },
        DEFAULT_WEIGHTS
      )
    ).toBe(0);
    expect(
      calculateIssueScore(
        { severity: 0.8, reporters: 0.4, recurring: 1, age: 0.5, publicFacility: 0.2 },
        DEFAULT_WEIGHTS
      )
    ).toBe(63);
  });

  describe("simulation clustering", () => {
    it("uses the nearest issue of the same category within the configurable radius", () => {
      const center: [number, number] = [-5.15, 119.43];
      const near: [number, number] = [-5.1504, 119.43];
      const far: [number, number] = [-5.15095, 119.43];
      const issues = [
        { id: "far", category: "Drainase" as const, publicCoords: far },
        { id: "wrong", category: "Sampah" as const, publicCoords: center },
        { id: "near", category: "Drainase" as const, publicCoords: near },
      ];
      expect(distanceMeters(center, near)).toBeLessThan(100);
      expect(distanceMeters(center, far)).toBeGreaterThan(100);
      expect(findNearestIssue(issues, "Drainase", center)?.id).toBe("near");
      expect(findNearestIssue(issues, "Drainase", center, 30)).toBeUndefined();
      expect(findNearestIssue([issues[0]], "Drainase", center)).toBeUndefined();
      expect(findNearestIssue([issues[2]], "Drainase", center, distanceMeters(center, near))?.id).toBe("near");
      expect(findNearestIssue([
        { ...issues[2], triageCoords: far },
      ], "Drainase", center)).toBeUndefined();
    });

    it("reopens a completed point as recurring without marking an open point recurring", () => {
      expect(statusAfterReport("Selesai", false)).toEqual({
        status: "Baru", isRecurring: true, reopened: true,
      });
      expect(statusAfterReport("Diverifikasi", false)).toEqual({
        status: "Diverifikasi", isRecurring: false, reopened: false,
      });
      expect(statusAfterReport("Ditangani", true).isRecurring).toBe(true);
    });

    it("calculates elapsed whole days from timestamps and rejects invalid dates", () => {
      expect(daysSince("2026-12-10T00:00:00Z", new Date("2026-12-11T00:00:00Z"))).toBe(1);
      expect(daysSince("2026-12-10T00:00:00Z", new Date("2026-12-10T23:59:59Z"))).toBe(0);
      expect(daysSince("2026-12-10T00:00:00Z", new Date("2026-12-09T00:00:00Z"))).toBe(0);
      expect(() => daysSince("invalid", new Date())).toThrow();
    });

    it("moves only the selected simulated report and marks missing coordinates", () => {
      const point = INITIAL_ISSUE_POINTS.find((item) => item.id === "titik-drainase-a")!;
      const { original, separated } = splitSimulationPoint(point, point.reports[0].id, "new", "now");
      expect(original.reports).toHaveLength(3);
      expect(original.reports.some((item) => item.id === point.reports[0].id)).toBe(false);
      expect(separated.reports.map((item) => item.id)).toEqual([point.reports[0].id]);
      expect(separated.address).toContain("posisi laporan belum tersedia");
      expect(separated.verifiedByOfficer).toBe(false);
      expect(separated.isRecurring).toBe(false);
      expect(() => splitSimulationPoint(separated, point.reports[0].id, "again", "now")).toThrow();
    });
  });
});
