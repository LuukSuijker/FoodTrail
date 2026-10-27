import { useEffect } from "react";
import { useMap } from "react-leaflet";
import L from "leaflet";
import "maplibre-gl/dist/maplibre-gl.css";
import "@maplibre/maplibre-gl-leaflet";
import { useTheme } from "../context/ThemeContext";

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
    const layer = L.maplibreGL({
      style: STYLES[theme === "dark" ? "dark" : "light"],
      attribution: ATTRIBUTION,
    } as L.LeafletMaplibreGLOptions).addTo(map);
    return () => {
      map.removeLayer(layer);
    };
  }, [map, theme]);

  return null;
}
