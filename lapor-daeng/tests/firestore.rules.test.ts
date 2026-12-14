import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";
import { deleteApp } from "firebase/app";
import { getFirebaseApp } from "../src/lib/firebase";
import { writeCitizenReport } from "../src/lib/reportStore";
import type { NewReportInput } from "../src/types/resilience";

vi.mock("../src/lib/firebase", async () => {
  const { initializeApp } = await import("firebase/app");
  const app = initializeApp({ projectId: "demo-lapor-daeng", apiKey: "demo-key" }, "rules-test");
  return { getFirebaseApp: () => app };
});

const rules = readFileSync(new URL("../firestore.rules", import.meta.url), "utf8");
const input: NewReportInput = {
  photoUrl: "data:image/jpeg;base64,/9j/2Q==",
  photoName: "foto-uji.jpg",
  description: "Saluran tersumbat",
  coords: [-5.14231, 119.42321],
  address: "Titik pilihan di peta",
  district: "Makassar",
  category: "Drainase",
  aiPrivacyConsent: true,
};
const analysis = { category: "Drainase" as const, visualFinding: "Belum dapat dipastikan", isUncertain: true };

describe.skipIf(!process.env.FIRESTORE_EMULATOR_HOST)("pengiriman laporan dan privasi Firestore", () => {
  let env: RulesTestEnvironment;

  beforeAll(async () => {
    const [host, port] = process.env.FIRESTORE_EMULATOR_HOST!.split(":");
    env = await initializeTestEnvironment({
      projectId: "demo-lapor-daeng",
      firestore: { host, port: Number(port), rules },
    });
    connectFirestoreEmulator(getFirestore(getFirebaseApp()), host, Number(port));
  });

  beforeEach(async () => {
    await env.cleanup();
    const [host, port] = process.env.FIRESTORE_EMULATOR_HOST!.split(":");
    env = await initializeTestEnvironment({
      projectId: "demo-lapor-daeng",
      firestore: { host, port: Number(port), rules },
    });
    await env.clearFirestore();
  });

  afterAll(async () => {
    await deleteApp(getFirebaseApp());
    await env.cleanup();
  });

  it("saves the actual four-document citizen batch without login, including uncertain analysis", async () => {
    const result = await assertSucceeds(writeCitizenReport(input, analysis));
    expect(result.point.status).toBe("Baru");
    const db = env.unauthenticatedContext().firestore();
    await assertSucceeds(db.collection("publicPoints").get());
    await assertFails(db.collection("privateReports").get());
    await assertFails(db.collection("reportPhotos").get());
    await assertFails(db.collection("issues").get());
    await env.withSecurityRulesDisabled(async (context) => {
      await context.firestore().doc("users/officer").set({ role: "officer" });
    });
    const officer = env.authenticatedContext("officer").firestore();
    const issues = await assertSucceeds(officer.collection("issues").get());
    expect(issues.size).toBe(1);
    await assertSucceeds(officer.collection("privateReports").get());
  });

  it("accepts a compressed photo at the documented 650 KiB limit", async () => {
    await assertSucceeds(writeCitizenReport({
      ...input,
      photoUrl: `data:image/jpeg;base64,${Buffer.alloc(650 * 1024).toString("base64")}`,
    }, analysis));
  });

  it("accepts reports inside an island polygon outside the old mainland bounds", async () => {
    await assertSucceeds(writeCitizenReport({ ...input, coords: [-5.0152, 119.3264] }, analysis));
  });

  it("rejects missing AI consent without saving a partial report", async () => {
    await assertFails(writeCitizenReport({ ...input, aiPrivacyConsent: false }, analysis));
    await env.withSecurityRulesDisabled(async (context) => {
      expect((await context.firestore().collection("issues").get()).empty).toBe(true);
    });
  });

  it("reproduces permission denial when the deployed rules omit publicPoints", async () => {
    const legacyRules = rules.replace(/    match \/publicPoints\/\{issueId\} \{[\s\S]*?\n    match \/privateReports/, "    match /privateReports");
    await env.cleanup();
    const [host, port] = process.env.FIRESTORE_EMULATOR_HOST!.split(":");
    env = await initializeTestEnvironment({
      projectId: "demo-lapor-daeng",
      firestore: { host, port: Number(port), rules: legacyRules },
    });
    const error = await assertFails(writeCitizenReport(input, analysis));
    expect(error).toMatchObject({ code: "permission-denied" });
    await env.withSecurityRulesDisabled(async (context) => {
      expect((await context.firestore().collection("privateReports").get()).empty).toBe(true);
    });
  });
});
