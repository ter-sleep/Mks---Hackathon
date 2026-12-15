import { useEffect, useMemo, useRef, useState } from "react";
import { geoJSON } from "leaflet";
import type { Feature, Geometry } from "geojson";
import {
  CircleMarker,
  GeoJSON,
  MapContainer,
  Popup,
  TileLayer,
  Tooltip,
  useMap,
} from "react-leaflet";
import { MAKASSAR_CENTER, MAKASSAR_ZOOM } from "@/data/mockIssues";
import { getDistrictBoundary } from "@/lib/districts";
import { formatRecurrenceText, getPriorityMeta } from "@/lib/utils";
import { isFirebaseConfigured } from "@/lib/firebase";
import type { IssuePoint, MergedReport } from "@/types/resilience";

export interface ScoredIssuePoint extends IssuePoint {
  score: number;
}

interface DashboardMapProps {
  points: ScoredIssuePoint[];
  selectedId: string | null;
  district: string;
  onSelectPoint: (id: string) => void;
}

function MapFocusController({
  selectedPoint,
  district,
  boundary,
}: {
  selectedPoint: ScoredIssuePoint | undefined;
  district: string;
  boundary: Feature<Geometry> | undefined;
}) {
  const map = useMap();
  const previousDistrict = useRef<string | null>(null);

  useEffect(() => {
    if (previousDistrict.current === district) return;
    previousDistrict.current = district;
    if (boundary) map.fitBounds(geoJSON(boundary).getBounds(), { padding: [24, 24], maxZoom: 14 });
    else map.setView(MAKASSAR_CENTER, MAKASSAR_ZOOM);
  }, [district, boundary, map]);

  useEffect(() => {
    if (selectedPoint && district === "Semua") {
      map.panTo(selectedPoint.publicCoords, { animate: true });
    }
  }, [selectedPoint?.id, district, map]);

  return null;
}

function MapReportPreview({ report }: { report: MergedReport }) {
  const { id, photoUrl, photoCaption, description, aiAnalysis } = report;
  const [photo, setPhoto] = useState<{ url: string } | { error: true } | null>(null);

  useEffect(() => {
    if (photoUrl || !isFirebaseConfigured()) return;
    let active = true;
    void import("@/lib/reportStore")
      .then(({ getReportPhoto }) => active ? getReportPhoto(id) : undefined)
      .then((url) => {
        if (active && url) setPhoto({ url });
      })
      .catch((error: unknown) => {
        if (active) {
          console.error("Foto laporan tidak dapat dimuat.", error);
          setPhoto({ error: true });
        }
      });
    return () => { active = false; };
  }, [id, photoUrl]);

  const url = photoUrl || (photo && "url" in photo ? photo.url : undefined);
  return (
    <div className="space-y-2 border-t border-[#BFCFD8] pt-2">
      <div><strong>Keterangan warga:</strong> {description || "Tidak ada keterangan."}</div>
      <div>
        <strong>{aiAnalysis.correctedByOfficer ? "Temuan petugas:" : "Temuan AI:"}</strong>{" "}
        {aiAnalysis.visualFinding} {aiAnalysis.isUncertain && <span>(Tidak pasti)</span>}
      </div>
      {url ? (
        <img src={url} alt={photoCaption || "Foto laporan"} className="max-h-40 w-full rounded-md object-contain" />
      ) : (
        <div role="status">{photo || !isFirebaseConfigured() ? "Foto tidak tersedia." : "Memuat foto..."}</div>
      )}
    </div>
  );
}

export function DashboardMap({
  points,
  selectedId,
  district,
  onSelectPoint,
}: DashboardMapProps) {
  const selectedPoint = points.find((p) => p.id === selectedId);
  const boundary = useMemo(() => getDistrictBoundary(district), [district]);
  const [openPopupId, setOpenPopupId] = useState<string | null>(null);

  return (
    <div className="relative isolate h-[400px] w-full overflow-hidden rounded-xl border-2 border-[#0B3A5B] bg-[#DCEAE5] lg:h-[470px]">
      <MapContainer
        center={MAKASSAR_CENTER}
        zoom={MAKASSAR_ZOOM}
        className="h-full w-full"
        scrollWheelZoom
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapFocusController selectedPoint={selectedPoint} district={district} boundary={boundary} />
        {boundary && (
          <GeoJSON
            key={district}
            data={boundary}
            interactive={false}
            style={{ color: "#087f78", weight: 3, fillColor: "#20a99a", fillOpacity: 0.18 }}
          />
        )}
        {district !== "Semua" && !boundary && (
          <div role="status" className="absolute right-3 top-12 z-[400] rounded-lg bg-white px-2.5 py-1 text-xs text-[#96281B] shadow-sm">
            Batas kecamatan tidak tersedia.
          </div>
        )}

        {points.map((pt) => {
          const priority = getPriorityMeta(pt.score);
          const isSelected = pt.id === selectedId;
          const report = pt.reports[pt.reports.length - 1];
          return (
            <CircleMarker
              key={pt.id}
              center={pt.publicCoords}
              radius={isSelected ? 13 : 10}
              pathOptions={{
                color: "#FFFFFF",
                weight: isSelected ? 4 : 2.5,
                fillColor: priority.colorHex,
                fillOpacity: 0.95,
              }}
              eventHandlers={{
                click: () => onSelectPoint(pt.id),
                popupopen: () => setOpenPopupId(pt.id),
                popupclose: () => setOpenPopupId((id) => id === pt.id ? null : id),
              }}
            >
              <Tooltip permanent direction="top" offset={[0, -12]}>{pt.category}</Tooltip>
              <Popup maxWidth={260} maxHeight={255}>
                <div className="min-w-[180px] space-y-1 text-xs text-[#0B3A5B]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-serif text-sm font-bold">
                      {pt.name}
                    </span>
                    <span
                      className="rounded-full px-2 py-0.5 text-[11px] font-bold text-white"
                      style={{ backgroundColor: priority.colorHex }}
                    >
                      Skor {pt.score}
                    </span>
                  </div>
                  <p className="text-[#5B6B7B]">
                    {pt.district} • {pt.category}
                  </p>
                  <p className="font-medium">Alasan: {formatRecurrenceText(pt.reasonSummary)}</p>
                  {openPopupId === pt.id && report && <MapReportPreview key={report.id} report={report} />}
                  <p className="text-[11px] italic text-[#5B6B7B]">
                    Lokasi publik dikaburkan (radius klaster)
                  </p>
                </div>
              </Popup>
            </CircleMarker>
          );
        })}
      </MapContainer>
      {boundary && (
        <div className="pointer-events-none absolute right-3 top-12 z-[400] max-w-[65%] rounded-lg border border-[#1A8A7E] bg-white/95 px-2.5 py-1 text-right text-xs font-semibold text-[#0B3A5B] shadow-sm">
          Kec. {district}<br /><span className="font-normal">Batas indikatif BPS 2020</span>
        </div>
      )}

      {/* Legenda warna & teks prioritas di pojok peta */}
      <div
        className="absolute bottom-3 left-3 z-[400] rounded-xl border-2 border-[#0B3A5B] bg-white/95 px-3 py-2 text-xs shadow-md backdrop-blur-xs"
        aria-label="Legenda skor prioritas peta"
      >
        <p className="mb-1.5 font-bold text-[#0B3A5B]">Legenda Prioritas</p>
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded-full border-2 border-white bg-[#C0392B] ring-1 ring-[#0B3A5B]/30" />
            <span className="font-medium text-[#0B3A5B]">
              Tinggi (skor ≥ 70)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded-full border-2 border-white bg-[#F2A900] ring-1 ring-[#0B3A5B]/30" />
            <span className="font-medium text-[#0B3A5B]">
              Sedang (skor 40–69)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded-full border-2 border-white bg-[#1A8A7E] ring-1 ring-[#0B3A5B]/30" />
            <span className="font-medium text-[#0B3A5B]">
              Rendah (skor &lt; 40)
            </span>
          </div>
        </div>
      </div>

      {/* Badge Data SIMULASI di pojok kanan atas peta */}
      <div className="pointer-events-none absolute right-3 top-3 z-[400] rounded-full border border-[#0B3A5B]/40 bg-[#FEF6E0]/95 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#0B3A5B] shadow-xs">
        {isFirebaseConfigured() ? "Data Warga" : "Data SIMULASI"}
      </div>
    </div>
  );
}
