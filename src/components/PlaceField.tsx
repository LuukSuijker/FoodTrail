import { useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, Marker, useMap, useMapEvents } from "react-leaflet";
import BaseTiles from "./BaseTiles";
import type { LatLngExpression, Marker as LeafletMarker } from "leaflet";
import PlaceSearch from "./PlaceSearch";
import { visitIcon } from "./mapIcons";
import type { PlaceResult, SelectedPlace } from "../types";

interface Props {
  value: SelectedPlace | null;
  onChange: (place: SelectedPlace | null) => void;
}

function Recenter({ pos }: { pos: LatLngExpression }) {
  const map = useMap();
  useEffect(() => {
    map.setView(pos, Math.max(map.getZoom(), 15));
  }, [pos, map]);
  return null;
}

function ClickToPlace({ onPlace }: { onPlace: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onPlace(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

export default function PlaceField({ value, onChange }: Props) {
  const [tab, setTab] = useState<"search" | "manual">("search");

  // Handmatige modus
  const [manualName, setManualName] = useState("");
  const [manualAddr, setManualAddr] = useState("");
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null);
  const markerRef = useRef<LeafletMarker>(null);

  // Zodra naam + locatie bekend zijn, geef de gekozen plek door.
  useEffect(() => {
    if (tab !== "manual") return;
    if (manualName.trim() && pos) {
      onChange({ name: manualName.trim(), address: manualAddr, lat: pos.lat, lng: pos.lng });
    } else {
      onChange(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [manualName, manualAddr, pos, tab]);

  const switchTab = (t: "search" | "manual") => {
    onChange(null);
    setTab(t);
  };

  const onSearchSelect = (p: PlaceResult) => {
    onChange({ name: p.name, address: p.address, lat: p.lat, lng: p.lng });
  };

  const onAddressSelect = (p: PlaceResult) => {
    setManualAddr(p.address);
    setPos({ lat: p.lat, lng: p.lng });
    if (!manualName.trim()) setManualName(p.name);
  };

  const dragEnd = () => {
    const m = markerRef.current;
    if (m) {
      const ll = m.getLatLng();
      setPos({ lat: ll.lat, lng: ll.lng });
    }
  };

  const mapCenter = useMemo<LatLngExpression>(() => {
    if (tab === "search" && value) return [value.lat, value.lng];
    if (pos) return [pos.lat, pos.lng];
    return [52.09, 5.12]; // Nederland als startpunt
  }, [tab, value, pos]);

  return (
    <div>
      {/* Tabs */}
      <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
        <button
          type="button"
          onClick={() => switchTab("search")}
          className="btn btn-sm"
          style={{
            flex: 1,
            background: tab === "search" ? "var(--brand)" : "var(--surface-2)",
            color: tab === "search" ? "var(--on-brand)" : "var(--muted)",
          }}
        >
          🔍 Zoeken
        </button>
        <button
          type="button"
          onClick={() => switchTab("manual")}
          className="btn btn-sm"
          style={{
            flex: 1,
            background: tab === "manual" ? "var(--brand)" : "var(--surface-2)",
            color: tab === "manual" ? "var(--on-brand)" : "var(--muted)",
          }}
        >
          ✏️ Handmatig
        </button>
      </div>

      {tab === "search" ? (
        <>
          <PlaceSearch onSelect={onSearchSelect} mode="food" />
          <p className="muted" style={{ fontSize: "0.78rem", margin: "6px 2px 0" }}>
            Alleen restaurants, cafés en eetgelegenheden. Staat je plek er niet bij?
            Gebruik <strong>Handmatig</strong>.
          </p>
          {value && (
            <div className="card" style={{ overflow: "hidden", marginTop: 10 }}>
              <div style={{ height: 150 }}>
                <MapContainer
                  key={`${value.lat},${value.lng}`}
                  center={[value.lat, value.lng]}
                  zoom={15}
                  maxZoom={19}
                  style={{ height: "100%", width: "100%" }}
                  scrollWheelZoom={false}
                  dragging={false}
                >
                  <BaseTiles />
                  <Marker position={[value.lat, value.lng]} icon={visitIcon} />
                </MapContainer>
              </div>
              <div style={{ padding: "0.6rem 0.8rem" }}>
                <strong>{value.name}</strong>
                <div style={{ fontSize: "0.8rem", color: "var(--muted)" }}>{value.address}</div>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="stack" style={{ gap: "0.7rem" }}>
          <div>
            <label>Naam van de plek</label>
            <input
              value={manualName}
              onChange={(e) => setManualName(e.target.value)}
              placeholder="Bijv. Bij Ons Thuis"
            />
          </div>
          <div>
            <label>Zoek het adres (om de kaart te plaatsen)</label>
            <PlaceSearch onSelect={onAddressSelect} mode="address" placeholder="Straat, plaats…" />
          </div>

          <div className="card" style={{ overflow: "hidden" }}>
            <div style={{ height: 190 }}>
              <MapContainer
                center={mapCenter}
                zoom={pos ? 15 : 7}
                maxZoom={19}
                style={{ height: "100%", width: "100%" }}
                scrollWheelZoom
              >
                <BaseTiles />
                <ClickToPlace onPlace={(lat, lng) => setPos({ lat, lng })} />
                {pos && <Recenter pos={[pos.lat, pos.lng]} />}
                {pos && (
                  <Marker
                    position={[pos.lat, pos.lng]}
                    icon={visitIcon}
                    draggable
                    ref={markerRef}
                    eventHandlers={{ dragend: dragEnd }}
                  />
                )}
              </MapContainer>
            </div>
            <div style={{ padding: "0.5rem 0.75rem", fontSize: "0.78rem", color: "var(--muted)" }}>
              {pos
                ? "📍 Sleep de pin of klik op de kaart om de locatie te verfijnen."
                : "Zoek een adres of klik op de kaart om een pin te plaatsen."}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
