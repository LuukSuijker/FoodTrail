import { useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, Marker, Popup, useMap, useMapEvents } from "react-leaflet";
import BaseTiles from "../components/BaseTiles";
import MarkerClusterGroupImport from "react-leaflet-cluster";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import type { LatLngBoundsExpression } from "leaflet";
import { api } from "../api";
import { useData } from "../context/DataContext";
import { clusterIcon, poiMarker, visitIcon, wishIcon } from "../components/mapIcons";
import StarRating from "../components/StarRating";
import AddVisitModal from "../components/AddVisitModal";
import EditVisitModal from "../components/EditVisitModal";
import { cuisineEmoji, formatDate } from "../utils";
import type { NearbyPlace, SelectedPlace, Visit } from "../types";

// react-leaflet-cluster is pure CommonJS; Vite 8 levert in dev soms het module-object
// ({ default: Component }) i.p.v. de component zelf. Beide vormen afvangen.
const MarkerClusterGroup = ((MarkerClusterGroupImport as unknown as { default?: typeof MarkerClusterGroupImport })
  .default ?? MarkerClusterGroupImport) as typeof MarkerClusterGroupImport;

const NEARBY_ZOOM = 15; // vanaf dit zoomniveau tonen we nabije restaurants

function FitBounds({ points }: { points: [number, number][] }) {
  const map = useMap();
  useMemo(() => {
    if (points.length === 0) return;
    if (points.length === 1) map.setView(points[0], 14);
    else map.fitBounds(points as LatLngBoundsExpression, { padding: [60, 60] });
  }, [points, map]);
  return null;
}

// Meet afstand in meters (ruwe benadering) om POI's aan bezoeken te koppelen.
function metersBetween(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const dLat = (aLat - bLat) * 111320;
  const dLng = (aLng - bLng) * 111320 * Math.cos((aLat * Math.PI) / 180);
  return Math.sqrt(dLat * dLat + dLng * dLng);
}

// Houdt zoom + bounds bij en meldt wijzigingen (voor het laden van nabije plekken).
function ViewWatcher({
  onView,
  onInteract,
}: {
  onView: (zoom: number, s: number, w: number, n: number, e: number) => void;
  onInteract: () => void;
}) {
  const map = useMapEvents({
    dragstart: onInteract,
    zoomstart: onInteract,
    moveend: () => {
      const b = map.getBounds();
      onView(map.getZoom(), b.getSouth(), b.getWest(), b.getNorth(), b.getEast());
    },
  });
  useEffect(() => {
    const b = map.getBounds();
    onView(map.getZoom(), b.getSouth(), b.getWest(), b.getNorth(), b.getEast());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

export default function MapPage() {
  const { visits, wishlist, addVisit, updateVisit, removeVisit } = useData();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [nearby, setNearby] = useState<NearbyPlace[]>([]);
  const [loadingNearby, setLoadingNearby] = useState(false);
  const [zoomedIn, setZoomedIn] = useState(false);
  const [presetAdd, setPresetAdd] = useState<SelectedPlace | null>(null);
  const [editVisit, setEditVisit] = useState<Visit | null>(null);
  const [showIntro, setShowIntro] = useState(true);
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Bezoeken groeperen per plek (zelfde restaurant = één pin met teller).
  const visitedPlaces = useMemo(() => {
    const map = new Map<string, { name: string; address: string | null; lat: number; lng: number; visits: Visit[] }>();
    for (const v of visits) {
      const key = `${v.lat.toFixed(4)},${v.lng.toFixed(4)}`;
      const g = map.get(key);
      if (g) g.visits.push(v);
      else map.set(key, { name: v.place_name, address: v.address, lat: v.lat, lng: v.lng, visits: [v] });
    }
    return [...map.values()];
  }, [visits]);

  // Opslaan vereist een account: gasten gaan eerst naar de login en keren terug naar de kaart.
  const openAdd = (place: SelectedPlace) => {
    if (user) setPresetAdd(place);
    else navigate(`/login?redirect=${encodeURIComponent("/kaart")}`);
  };

  const isVisited = (lat: number, lng: number) =>
    visits.some((v) => metersBetween(v.lat, v.lng, lat, lng) < 60);

  // Nog niet bezochte nabije plekken (bezochte tonen we al als eigen pin).
  const unvisitedNearby = useMemo(
    () => nearby.filter((p) => !isVisited(p.lat, p.lng)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [nearby, visits],
  );

  const onView = (zoom: number, s: number, w: number, n: number, e: number) => {
    const inRange = zoom >= NEARBY_ZOOM;
    setZoomedIn(inRange);
    if (!inRange) {
      setNearby([]);
      return;
    }
    if (debounce.current) clearTimeout(debounce.current);
    debounce.current = setTimeout(async () => {
      setLoadingNearby(true);
      try {
        const r = await api.nearby(s, w, n, e);
        setNearby(r.places);
      } catch {
        /* stil */
      } finally {
        setLoadingNearby(false);
      }
    }, 500);
  };

  const points = useMemo<[number, number][]>(
    () => [
      ...visits.map((v) => [v.lat, v.lng] as [number, number]),
      ...wishlist.map((w) => [w.lat, w.lng] as [number, number]),
    ],
    [visits, wishlist],
  );

  return (
    <div className="map-shell" style={{ position: "relative" }}>
      <MapContainer center={[52.09, 5.12]} zoom={7} maxZoom={19} style={{ height: "100%", width: "100%" }} scrollWheelZoom>
        <BaseTiles />
        <FitBounds points={points} />
        <ViewWatcher onView={onView} onInteract={() => setShowIntro(false)} />

        {/* Bezochte plekken — geclusterd bij uitzoomen */}
        <MarkerClusterGroup
          key={visitedPlaces.length}
          chunkedLoading
          showCoverageOnHover={false}
          maxClusterRadius={50}
          iconCreateFunction={(cluster: { getChildCount: () => number }) => clusterIcon(cluster.getChildCount())}
        >
          {visitedPlaces.map((p) => {
            const recent = p.visits[0];
            return (
              <Marker key={`${p.lat},${p.lng}`} position={[p.lat, p.lng]} icon={visitIcon}>
                <Popup>
                  <div style={{ minWidth: 190 }}>
                    <div style={{ fontWeight: 700, fontSize: "1rem" }}>
                      {cuisineEmoji(recent.cuisine)} {p.name}
                    </div>
                    {p.address && <div style={{ fontSize: "0.78rem", color: "#888" }}>{p.address}</div>}
                    <div style={{ fontSize: "0.75rem", color: "var(--brand-dark, #c2410c)", margin: "3px 0" }}>
                      ✓ {p.visits.length}× bezocht
                    </div>
                    {recent.rating && <StarRating value={recent.rating} readOnly size={15} />}
                    {recent.photo && (
                      <img src={recent.photo} alt="" style={{ width: "100%", height: 80, objectFit: "cover", borderRadius: 8, margin: "6px 0" }} />
                    )}
                    <div style={{ fontSize: "0.72rem", color: "#999" }}>Laatste: {formatDate(recent.visited_on)}</div>
                    <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => setPresetAdd({ name: p.name, address: p.address ?? "", lat: p.lat, lng: p.lng })}
                      >＋ Nog een bezoek</button>
                      <button className="btn btn-ghost btn-sm" onClick={() => setEditVisit(recent)}>✏️ Bewerk</button>
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MarkerClusterGroup>

        {/* Wishlist */}
        {wishlist.map((w) => (
          <Marker key={`w${w.id}`} position={[w.lat, w.lng]} icon={wishIcon}>
            <Popup>
              <div style={{ minWidth: 160 }}>
                <div style={{ fontWeight: 700 }}>⭐ {w.place_name}</div>
                {w.address && <div style={{ fontSize: "0.78rem", color: "#888" }}>{w.address}</div>}
                <button
                  className="btn btn-primary btn-sm"
                  style={{ marginTop: 8 }}
                  onClick={() => setPresetAdd({ name: w.place_name, address: w.address ?? "", lat: w.lat, lng: w.lng })}
                >＋ Ik ben hier geweest</button>
              </div>
            </Popup>
          </Marker>
        ))}

        {/* Nabije, nog niet bezochte restaurants (alleen ingezoomd) */}
        {unvisitedNearby.map((p) => (
          <Marker key={`p${p.id}`} position={[p.lat, p.lng]} icon={poiMarker}>
            <Popup>
              <div style={{ minWidth: 170 }}>
                <div style={{ fontWeight: 700 }}>{p.name}</div>
                {p.address && <div style={{ fontSize: "0.78rem", color: "#888" }}>{p.address}</div>}
                {p.cuisine && <div style={{ fontSize: "0.75rem", color: "#888" }}>🍴 {p.cuisine}</div>}
                <div style={{ fontSize: "0.72rem", color: "#999", margin: "3px 0" }}>Nog niet bezocht</div>
                <button
                  className="btn btn-primary btn-sm"
                  style={{ marginTop: 6 }}
                  onClick={() => openAdd({ name: p.name, address: p.address, lat: p.lat, lng: p.lng })}
                >{user ? "＋ Bezoek toevoegen" : "Log in om toe te voegen"}</button>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      {/* Legenda */}
      <div className="card" style={{ position: "absolute", bottom: 20, left: 20, zIndex: 900, padding: "0.6rem 0.9rem", fontSize: "0.8rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 3 }}>🍽️ Bezocht ({visitedPlaces.length})</div>
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 3 }}>⭐ Wishlist ({wishlist.length})</div>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>🍴 In de buurt {zoomedIn ? `(${unvisitedNearby.length})` : ""}</div>
      </div>

      {/* Hint / laad-indicator */}
      <div className="card" style={{ position: "absolute", top: 16, left: "50%", transform: "translateX(-50%)", zIndex: 900, padding: "0.5rem 0.9rem", fontSize: "0.82rem", display: "flex", alignItems: "center", gap: 8 }}>
        {loadingNearby ? (
          <><span className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} /> Restaurants in de buurt laden…</>
        ) : zoomedIn ? (
          <>🍴 Klik een restaurant aan om een bezoek toe te voegen</>
        ) : (
          <>🔍 Zoom in om restaurants in de buurt te zien</>
        )}
      </div>

      {showIntro && !zoomedIn && visits.length === 0 && wishlist.length === 0 && (
        <div className="card" style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)", zIndex: 900, padding: "1.5rem 2rem", textAlign: "center", maxWidth: 320 }}>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => setShowIntro(false)}
            aria-label="Sluiten"
            style={{ position: "absolute", top: 8, right: 8, border: "none", padding: "0.2rem 0.45rem" }}
          >✕</button>
          <div style={{ fontSize: "2.5rem" }}>🗺️</div>
          {user ? (
            <>
              <h3>Je kaart is nog leeg</h3>
              <p className="muted" style={{ fontSize: "0.9rem" }}>
                Zoom in op een plek waar je gegeten hebt en klik op het restaurant, of gebruik <strong>+ Bezoek</strong> bovenin.
              </p>
            </>
          ) : (
            <>
              <h3>Ontdek eetplekken</h3>
              <p className="muted" style={{ fontSize: "0.9rem" }}>
                Zoom in om restaurants en cafés in de buurt te zien. Log in om je eigen bezoeken bij te houden.
              </p>
              <button className="btn btn-primary btn-sm" onClick={() => navigate("/login?mode=register&redirect=%2Fkaart")}>
                Account maken
              </button>
            </>
          )}
        </div>
      )}

      {presetAdd && (
        <AddVisitModal
          presetPlace={presetAdd}
          onClose={() => setPresetAdd(null)}
          onCreated={(v) => {
            addVisit(v);
            setPresetAdd(null);
          }}
        />
      )}
      {editVisit && (
        <EditVisitModal
          visit={editVisit}
          onClose={() => setEditVisit(null)}
          onSaved={(v) => {
            updateVisit(v);
            setEditVisit(null);
          }}
          onDelete={async (id) => {
            await removeVisit(id);
            setEditVisit(null);
          }}
        />
      )}
    </div>
  );
}
