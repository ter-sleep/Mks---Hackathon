import { useMemo, useRef } from "react";
import L from "leaflet";
import {
  MapContainer,
  Marker,
  TileLayer,
  useMapEvents,
} from "react-leaflet";
import { MAKASSAR_ZOOM } from "@/data/mockIssues";

interface MiniPickerMapProps {
  center: [number, number];
  coords: [number, number] | null;
  onChangeCoords: (next: [number, number]) => void;
}

const pinIcon = L.divIcon({
  className: "",
  html: `<div style="width:32px;height:32px;display:flex;align-items:center;justify-content:center;transform:translate(-16px,-30px);">
    <svg width="32" height="32" viewBox="0 0 24 24" fill="#C0392B" stroke="#0B3A5B" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/>
      <circle cx="12" cy="10" r="3" fill="#FFFFFF"/>
    </svg>
  </div>`,
  iconSize: [0, 0],
  iconAnchor: [0, 0],
});

function ClickAndDragMarker({ coords, onChangeCoords }: Omit<MiniPickerMapProps, "center">) {
  const markerRef = useRef<L.Marker>(null);

  useMapEvents({
    click(e) {
      onChangeCoords([
        Number(e.latlng.lat.toFixed(5)),
        Number(e.latlng.lng.toFixed(5)),
      ]);
    },
  });

  const eventHandlers = useMemo(
    () => ({
      dragend() {
        const marker = markerRef.current;
        if (marker != null) {
          const pos = marker.getLatLng();
          onChangeCoords([
            Number(pos.lat.toFixed(5)),
            Number(pos.lng.toFixed(5)),
          ]);
        }
      },
    }),
    [onChangeCoords]
  );

  return coords ? (
    <Marker
      draggable
      eventHandlers={eventHandlers}
      position={coords}
      ref={markerRef}
      icon={pinIcon}
    />
  ) : null;
}

export function MiniPickerMap({ center, coords, onChangeCoords }: MiniPickerMapProps) {
  return (
    <div className="h-[300px] w-full overflow-hidden rounded-xl border-2 border-[#0B3A5B] bg-[#DCEAE5]">
      <MapContainer
        center={center}
        zoom={MAKASSAR_ZOOM + 1}
        className="h-full w-full"
        scrollWheelZoom
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ClickAndDragMarker coords={coords} onChangeCoords={onChangeCoords} />
      </MapContainer>
    </div>
  );
}
