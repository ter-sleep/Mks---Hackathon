import { useEffect } from "react";
import {
  CircleMarker,
  MapContainer,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";
import { MAKASSAR_CENTER, MAKASSAR_ZOOM } from "@/data/mockIssues";
import { formatRecurrenceText, getPriorityMeta } from "@/lib/utils";
import { isFirebaseConfigured } from "@/lib/firebase";
import type { IssuePoint } from "@/types/resilience";

export interface ScoredIssuePoint extends IssuePoint {
  score: number;
}

interface DashboardMapProps {
  points: ScoredIssuePoint[];
  selectedId: string | null;
  onSelectPoint: (id: string) => void;
}

function MapFocusController({
  selectedPoint,
}: {
  selectedPoint: ScoredIssuePoint | undefined;
}) {
  const map = useMap();

  useEffect(() => {
    if (selectedPoint) {
      map.panTo(selectedPoint.publicCoords, { animate: true });
    }
  }, [selectedPoint, map]);

  return null;
}

export function DashboardMap({
  points,
  selectedId,
  onSelectPoint,
}: DashboardMapProps) {
  const selectedPoint = points.find((p) => p.id === selectedId);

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
        <MapFocusController selectedPoint={selectedPoint} />

        {points.map((pt) => {
          const priority = getPriorityMeta(pt.score);
          const isSelected = pt.id === selectedId;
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
              }}
            >
              <Popup>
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
                  <p className="text-[11px] italic text-[#5B6B7B]">
                    Lokasi publik dikaburkan (radius klaster)
                  </p>
                </div>
              </Popup>
            </CircleMarker>
          );
        })}
      </MapContainer>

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
