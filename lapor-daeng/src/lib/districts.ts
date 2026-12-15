import type { Feature, FeatureCollection, Geometry } from "geojson";
import districts from "@/data/makassar-districts.json";
import { isInsidePolygon } from "@/lib/makassar";

export const districtBoundaries = districts as FeatureCollection<Geometry, { name: string }>;

export function getDistrictName(name: string): string {
  return name === "Biring Kanaya" ? "Biringkanaya" : name;
}

export function getDistrictBoundary(district: string): Feature<Geometry> | undefined {
  return districtBoundaries.features.find((feature) => getDistrictName(feature.properties.name) === district);
}

export function isWithinDistrict(coords: [number, number], { geometry }: Feature<Geometry>): boolean {
  if (geometry.type === "Polygon") return isInsidePolygon(coords, geometry.coordinates);
  return geometry.type === "MultiPolygon" &&
    geometry.coordinates.some((polygon) => isInsidePolygon(coords, polygon));
}
