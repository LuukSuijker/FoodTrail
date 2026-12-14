import { useEffect } from "react";
import { useMap } from "react-leaflet";
import { setWorkerUrl } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { maplibreGL } from "@maplibre/maplibre-gl-leaflet";
// MapLibre 6 tekent in een losse (ESM-)worker. Vite bundelt die apart en geeft de URL terug;
// zonder dit zoekt MapLibre de worker op een pad dat na het bundelen niet meer bestaat.
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import { useTheme } from "../context/ThemeContext";

setWorkerUrl(workerUrl);

// Eén kaartstijl voor de hele app: OpenFreeMap "Positron" / "Dark" (de CARTO-look).
// Gratis, ook commercieel, zonder API-key. Vector-tegels via MapLibre, als laag binnen Leaflet,
// zodat pins, clusters en popups gewoon Leaflet blijven.
const STYLES = {
  light: "https://tiles.openfreemap.org/styles/positron",
  dark: "https://tiles.openfreemap.org/styles/dark",
};

const ATTRIBUTION =
  '<a href="https://openfreemap.org" target="_blank">OpenFreeMap</a> &copy; <a href="https://www.openmaptiles.org/" target="_blank">OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>';

export default function BaseTiles() {
  const map = useMap();
  const { theme } = useTheme();

  useEffect(() => {
    const layer = maplibreGL({
      style: STYLES[theme === "dark" ? "dark" : "light"],
      // De bridge (≥ 0.1) leest de bronvermelding hieruit en zet hem in Leaflet's attributie-balk.
      attributionControl: { customAttribution: ATTRIBUTION },
    }).addTo(map);
    return () => {
      map.removeLayer(layer);
    };
  }, [map, theme]);

  return null;
}
