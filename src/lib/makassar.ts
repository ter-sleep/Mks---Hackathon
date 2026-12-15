import boundary from "@/data/makassar-boundary.json";

function inRing(lat: number, lng: number, ring: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [x, y] = ring[i];
    const [previousX, previousY] = ring[j];
    if (
      (y > lat) !== (previousY > lat) &&
      lng < x + ((previousX - x) * (lat - y)) / (previousY - y)
    ) {
      inside = !inside;
    }
  }
  return inside;
}

export function isInsidePolygon([lat, lng]: [number, number], [outer, ...holes]: number[][][]): boolean {
  return Boolean(outer && inRing(lat, lng, outer) && !holes.some((hole) => inRing(lat, lng, hole)));
}

export function isMakassarLocation(coords: [number, number]): boolean {
  return boundary.some((polygon) => isInsidePolygon(coords, polygon));
}
