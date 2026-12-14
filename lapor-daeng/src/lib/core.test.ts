import { describe, expect, it } from "vitest";
import { analysisSchema, uncertainAnalysis } from "@/lib/analysis";
import { isMakassarLocation } from "@/lib/makassar";
import { MAX_PHOTO_BYTES } from "@/lib/photo";
import { calculateIssueScore, DEFAULT_WEIGHTS } from "@/lib/utils";
import { INITIAL_ISSUE_POINTS } from "@/data/mockIssues";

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
  });
});
