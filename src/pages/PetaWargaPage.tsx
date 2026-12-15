import { useEffect, useState } from "react";
import { geoJSON, icon } from "leaflet";
import markerUrl from "leaflet/dist/images/marker-icon.png";
import markerRetinaUrl from "leaflet/dist/images/marker-icon-2x.png";
import { GeoJSON, MapContainer, Marker, Popup, TileLayer, Tooltip, useMap } from "react-leaflet";
import { Badge } from "@/components/ui/badge";
import { useResilience } from "@/context/ResilienceContext";
import { INITIAL_ISSUE_POINTS, MAKASSAR_CENTER, MAKASSAR_DISTRICTS, MAKASSAR_ZOOM } from "@/data/mockIssues";
import { districtBoundaries, getDistrictBoundary, getDistrictName, isWithinDistrict } from "@/lib/districts";
import { isFirebaseConfigured } from "@/lib/firebase";
import { toPublicGrid, type PublicPoint } from "@/lib/publicPoints";

const pointIcon = icon({
  iconUrl: markerUrl,
  iconRetinaUrl: markerRetinaUrl,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

const categoryDetails: Record<PublicPoint["category"], string> = {
  Drainase: "Contoh: saluran tersumbat, genangan, atau banjir. Hindari melintasi genangan jika kedalamannya tidak diketahui.",
  Sampah: "Contoh: tumpukan sampah atau tempat sampah meluap.",
  Lainnya: "Laporan di luar kategori sampah dan drainase.",
};

// Only bundled fixtures may expose report content in a public popup.
const demoReports = new Map(INITIAL_ISSUE_POINTS.flatMap((issue) => {
  const report = issue.reports.find(({ photoUrl }) => photoUrl);
  return report ? [[`${toPublicGrid(issue.publicCoords)}:${issue.category}`, report] as const] : [];
}));

function DistrictView({ district }: { district: string }) {
  const map = useMap();
  const boundary = getDistrictBoundary(district);

  useEffect(() => {
    map.closePopup();
    if (boundary) {
      map.fitBounds(geoJSON(boundary).getBounds(), { padding: [24, 24], maxZoom: 14 });
    } else {
      map.setView(MAKASSAR_CENTER, MAKASSAR_ZOOM);
    }
  }, [boundary, map]);

  return boundary && (
    <GeoJSON
      key={district}
      data={boundary}
      interactive={false}
      style={{ color: "#087f78", weight: 3, fillColor: "#20a99a", fillOpacity: 0.18 }}
    />
  );
}

export function PetaWargaPage() {
  const isDemoMode = !isFirebaseConfigured();
  const { issues } = useResilience();
  const [points, setPoints] = useState<PublicPoint[] | null>(null);
  const [error, setError] = useState(false);
  const [district, setDistrict] = useState("Semua");
  const [showLabels, setShowLabels] = useState(true);
  const [showDistricts, setShowDistricts] = useState(false);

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

  const visiblePoints: PublicPoint[] | null = isDemoMode
    ? issues.flatMap(({ category, publicCoords, reports }) =>
      reports.map(() => ({ category, grid: toPublicGrid(publicCoords) })))
    : points;
  const cells = new Map<string, { coords: [number, number]; categories: Map<PublicPoint["category"], number> }>();
  const boundary = getDistrictBoundary(district);
  for (const { category, grid: [lat, lng] } of visiblePoints ?? []) {
    const key = `${lat},${lng}`;
    const cell = cells.get(key) ?? { coords: [lat / 100, lng / 100], categories: new Map() };
    cell.categories.set(category, (cell.categories.get(category) ?? 0) + 1);
    cells.set(key, cell);
  }
  const filteredCells = [...cells].filter(([, { coords }]) => !boundary || isWithinDistrict(coords, boundary));

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 space-y-3 px-4 py-7 sm:px-6">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="font-serif text-3xl font-extrabold">Peta Warga</h1>
        {isDemoMode && <Badge variant="simulasi">SIMULASI</Badge>}
      </div>
      <p className="text-sm text-[#5B6B7B]">
        Pilih titik untuk melihat kategori laporan. Posisi dibulatkan ke grid sekitar 1 km, bukan lokasi kejadian yang persis.
      </p>
      <div className="flex flex-wrap items-end gap-x-5 gap-y-3 rounded-xl border border-[#BFCFD8] bg-white px-4 py-3 text-sm">
        <label className="flex min-w-0 flex-col gap-1 font-semibold">
          Kecamatan
          <select
            value={district}
            onChange={(event) => setDistrict(event.target.value)}
            className="rounded-lg border border-[#BFCFD8] bg-white px-3 py-2"
          >
            <option value="Semua">Semua kecamatan</option>
            {[...MAKASSAR_DISTRICTS].sort().map((name) => <option key={name}>{name}</option>)}
          </select>
        </label>
        <label className="flex min-h-10 items-center gap-2 font-semibold">
          <input type="checkbox" checked={showLabels} onChange={(event) => setShowLabels(event.target.checked)} />
          Tampilkan label kategori
        </label>
        <label className="flex min-h-10 items-center gap-2 font-semibold">
          <input type="checkbox" checked={showDistricts} onChange={(event) => setShowDistricts(event.target.checked)} />
          Tampilkan batas semua kecamatan
        </label>
      </div>
      {(boundary || showDistricts) && (
        <p className="text-xs text-[#5B6B7B]">
          Batas indikatif BPS 2020. Filter memakai pusat grid perkiraan; titik dekat batas bisa masuk kecamatan lain.
        </p>
      )}
      {error ? (
        <p role="alert" className="text-sm text-[#96281B]">Peta laporan gagal dimuat. Muat ulang halaman untuk mencoba lagi.</p>
      ) : visiblePoints === null ? (
        <p role="status" className="text-sm">Memuat titik laporan...</p>
      ) : (
        <p role="status" className="text-sm">
          {filteredCells.length > 0
            ? `${filteredCells.length} area laporan${boundary ? ` di ${district}` : ""}.`
            : boundary ? `Belum ada area laporan yang tampil di ${district}.` : "Belum ada titik laporan di peta warga."}
        </p>
      )}
      <div className="isolate overflow-hidden rounded-xl border-2 border-[#0B3A5B] bg-[#DCEAE5]">
        <MapContainer center={MAKASSAR_CENTER} zoom={MAKASSAR_ZOOM} className="h-[58dvh] min-h-[300px] w-full" scrollWheelZoom={false}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {showDistricts && (
            <GeoJSON
              data={districtBoundaries}
              style={{ color: "#0B3A5B", weight: 1.5, dashArray: "4 4", fillColor: "#20a99a", fillOpacity: 0.06 }}
              onEachFeature={(feature, layer) => {
                const name = getDistrictName(feature.properties.name);
                layer.bindTooltip(name, { sticky: true });
                layer.on("click", () => setDistrict(name));
              }}
            />
          )}
          <DistrictView district={district} />
          {!error && filteredCells.map(([key, { coords, categories }]) => {
            const sortedCategories = [...categories].sort(([a], [b]) => a.localeCompare(b));
            const label = sortedCategories.map(([category]) => category).join(", ");
            return (
              <Marker key={key} icon={pointIcon} position={coords} title={label} alt={label}>
                {showLabels && <Tooltip permanent direction="top" offset={[0, -40]}>{label}</Tooltip>}
                <Popup maxWidth={260} maxHeight={300}>
                  <div className="space-y-2 text-sm text-[#0B3A5B]">
                    <h2 className="font-serif text-base font-bold">Laporan di area ini</h2>
                    <ul className="space-y-2">
                      {sortedCategories.map(([category, count]) => {
                        const example = isDemoMode ? demoReports.get(`${key}:${category}`) : undefined;
                        return (
                          <li key={category} className="rounded-lg bg-[#F0F6F5] p-2">
                            <strong>{category} · {count} laporan</strong>
                            <div>{categoryDetails[category]}</div>
                            {example && (
                              <div className="mt-2 space-y-1">
                                <Badge variant="simulasi">SIMULASI</Badge>
                                <div>{example.description}</div>
                                <img src={example.photoUrl} alt={example.photoCaption} width={640} height={420} className="h-auto w-full rounded-md" />
                              </div>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                    <div className="text-xs text-[#5B6B7B]">
                      Kategori bukan konfirmasi kejadian. Foto asli dan lokasi persis tidak ditampilkan.
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>
    </main>
  );
}
