import { useEffect, useState } from "react";
import { icon } from "leaflet";
import markerUrl from "leaflet/dist/images/marker-icon.png";
import markerRetinaUrl from "leaflet/dist/images/marker-icon-2x.png";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import { Badge } from "@/components/ui/badge";
import { useResilience } from "@/context/ResilienceContext";
import { MAKASSAR_CENTER, MAKASSAR_ZOOM } from "@/data/mockIssues";
import { isFirebaseConfigured } from "@/lib/firebase";
import { toPublicGrid, type PublicPoint } from "@/lib/publicPoints";

const pointIcon = icon({
  iconUrl: markerUrl,
  iconRetinaUrl: markerRetinaUrl,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

export function PetaWargaPage() {
  const isDemoMode = !isFirebaseConfigured();
  const { issues } = useResilience();
  const [points, setPoints] = useState<PublicPoint[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    let unsubscribe: (() => void) | undefined;
    const showError = (reason: unknown) => {
      if (!active) return;
      console.error("Peta warga tidak dapat dimuat.", reason);
      setError(true);
    };
    void import("@/lib/reportStore").then(({ watchPublicPoints }) => {
      if (active) unsubscribe = watchPublicPoints(setPoints, showError);
    }).catch(showError);
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [isDemoMode]);

  const visiblePoints = isDemoMode
    ? issues.map(({ category, publicCoords }) => ({ category, grid: toPublicGrid(publicCoords) }))
    : points;
  const cells = new Map<string, { coords: [number, number]; categories: Set<PublicPoint["category"]> }>();
  for (const { category, grid: [lat, lng] } of visiblePoints ?? []) {
    const key = `${lat},${lng}`;
    const cell = cells.get(key) ?? { coords: [lat / 100, lng / 100], categories: new Set() };
    cell.categories.add(category);
    cells.set(key, cell);
  }

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 space-y-3 px-4 py-7 sm:px-6">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="font-serif text-3xl font-extrabold">Peta Warga</h1>
        {isDemoMode && <Badge variant="simulasi">SIMULASI</Badge>}
      </div>
      <p className="text-sm text-[#5B6B7B]">
        Titik menunjukkan area perkiraan, bukan lokasi persis. Pilih titik untuk melihat kategori laporan.
      </p>
      {error ? (
        <p role="alert" className="text-sm text-[#96281B]">Peta laporan gagal dimuat. Muat ulang halaman untuk mencoba lagi.</p>
      ) : visiblePoints === null ? (
        <p role="status" className="text-sm">Memuat titik laporan...</p>
      ) : visiblePoints.length === 0 && (
        <p role="status" className="text-sm">Belum ada titik laporan di peta warga.</p>
      )}
      <div className="isolate overflow-hidden rounded-xl border-2 border-[#0B3A5B] bg-[#DCEAE5]">
        <MapContainer center={MAKASSAR_CENTER} zoom={MAKASSAR_ZOOM} className="h-[58dvh] min-h-[300px] w-full" scrollWheelZoom={false}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {!error && [...cells].map(([key, { coords, categories }]) => {
            const label = [...categories].sort().join(", ");
            return (
              <Marker key={key} icon={pointIcon} position={coords} title={label} alt={label}>
                <Popup>{label}</Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>
    </main>
  );
}
