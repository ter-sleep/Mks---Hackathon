import { z } from "zod";

export const reportCategorySchema = z.enum(["Sampah", "Drainase", "Lainnya"]);
export const publicPointSchema = z.strictObject({
  category: reportCategorySchema,
  // Keep the grid bounds in sync with firestore.rules; they include Makassar's islands.
  grid: z.tuple([z.number().int().min(-525).max(-500), z.number().int().min(11926).max(11956)]),
});

export type PublicPoint = z.infer<typeof publicPointSchema>;

export function toPublicGrid([latitude, longitude]: [number, number]): PublicPoint["grid"] {
  return [Math.round(latitude * 100), Math.round(longitude * 100)];
}
