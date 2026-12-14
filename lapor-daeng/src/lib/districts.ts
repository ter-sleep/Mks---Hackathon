import type { Feature, Geometry } from "geojson";
import districts from "@/data/makassar-districts.json";

export function getDistrictBoundary(district: string): Feature<Geometry> | undefined {
  const name = district === "Biringkanaya" ? "Biring Kanaya" : district;
  return districts.features.find((feature) => feature.properties.name === name) as Feature<Geometry> | undefined;
}
