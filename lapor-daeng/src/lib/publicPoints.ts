import { z } from "zod";

export const reportCategorySchema = z.enum(["Sampah", "Drainase", "Lainnya"]);
export const publicPointSchema = z.strictObject({
  category: reportCategorySchema,
  grid: z.tuple([z.number().int().min(-525).max(-505), z.number().int().min(11935).max(11956)]),
});

export type PublicPoint = z.infer<typeof publicPointSchema>;

export function toPublicGrid([latitude, longitude]: [number, number]): PublicPoint["grid"] {
  return [Math.round(latitude * 100), Math.round(longitude * 100)];
}
