import L from "leaflet";

export function pinIcon(color: string, emoji = "🍽️"): L.DivIcon {
  return L.divIcon({
    className: "ft-pin",
    html: `
      <div style="position:relative;width:34px;height:44px;">
        <svg width="34" height="44" viewBox="0 0 34 44" xmlns="http://www.w3.org/2000/svg">
          <path d="M17 0C7.6 0 0 7.5 0 16.8 0 29 17 44 17 44s17-15 17-27.2C34 7.5 26.4 0 17 0z"
            fill="${color}" stroke="rgba(0,0,0,.15)" stroke-width="1"/>
          <circle cx="17" cy="16.5" r="11" fill="rgba(255,255,255,.92)"/>
        </svg>
        <span style="position:absolute;top:6px;left:0;width:34px;text-align:center;font-size:14px;line-height:22px;">${emoji}</span>
      </div>`,
    iconSize: [34, 44],
    iconAnchor: [17, 44],
    popupAnchor: [0, -40],
  });
}

export const visitIcon = pinIcon("#e4572e");
export const wishIcon = pinIcon("#17877a", "⭐");

// Nog niet bezochte eetgelegenheid: subtiele, open stip (duidelijk anders dan bezocht).
export function poiIcon(): L.DivIcon {
  return L.divIcon({
    className: "ft-pin",
    html: `
      <div style="width:24px;height:24px;border-radius:50%;background:rgba(255,255,255,.95);
        border:2px solid #8a7c6f;box-shadow:0 1px 3px rgba(0,0,0,.25);
        display:flex;align-items:center;justify-content:center;font-size:12px;">🍴</div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    popupAnchor: [0, -12],
  });
}

// Cluster-icoon met aantal (bij uitzoomen).
export function clusterIcon(count: number): L.DivIcon {
  const size = count < 10 ? 38 : count < 100 ? 46 : 54;
  return L.divIcon({
    html: `<div style="width:${size}px;height:${size}px;border-radius:50%;
        background:rgba(228,87,46,.9);color:#fff7f2;border:3px solid rgba(255,255,255,.85);
        box-shadow:0 2px 8px rgba(0,0,0,.3);display:flex;align-items:center;justify-content:center;
        font-weight:800;font-size:${count < 100 ? 15 : 13}px;">${count}</div>`,
    className: "ft-cluster",
    iconSize: [size, size],
  });
}

export const poiMarker = poiIcon();
