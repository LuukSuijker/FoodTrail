import { useState } from "react";
import { api } from "../api";
import type { SelectedPlace, Visit } from "../types";
import PlaceField from "./PlaceField";
import StarRating from "./StarRating";
import { CUISINES } from "../constants";

interface Props {
  onClose: () => void;
  onCreated: (v: Visit) => void;
  presetPlace?: SelectedPlace | null;
}

export default function AddVisitModal({ onClose, onCreated, presetPlace }: Props) {
  const [place, setPlace] = useState<SelectedPlace | null>(presetPlace ?? null);
  const [rating, setRating] = useState<number | null>(null);
  const [cuisine, setCuisine] = useState("");
  const [price, setPrice] = useState<number | null>(null);
  const [dish, setDish] = useState("");
  const [notes, setNotes] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const onPhoto = (f: File | null) => {
    setPhoto(f);
    setPreview(f ? URL.createObjectURL(f) : null);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!place) {
      setError("Kies eerst een plek.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const fd = new FormData();
      fd.set("place_name", place.name);
      fd.set("address", place.address);
      fd.set("lat", String(place.lat));
      fd.set("lng", String(place.lng));
      fd.set("visited_on", date);
      if (rating) fd.set("rating", String(rating));
      if (price) fd.set("price_level", String(price));
      if (cuisine) fd.set("cuisine", cuisine);
      if (dish) fd.set("dish", dish);
      if (notes) fd.set("notes", notes);
      if (photo) fd.set("photo", photo);
      const r = await api.createVisit(fd);
      onCreated(r.visit);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      onMouseDown={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(20,15,12,.55)",
        backdropFilter: "blur(3px)",
        zIndex: 2000,
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "center",
        padding: "5vh 1rem",
        overflowY: "auto",
      }}
    >
      <form
        onMouseDown={(e) => e.stopPropagation()}
        onSubmit={submit}
        className="card"
        style={{ width: "min(560px, 100%)", padding: "1.5rem", boxShadow: "var(--shadow-lg)" }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
          <h2 style={{ margin: 0 }}>Nieuw bezoek</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>✕</button>
        </div>

        {error && <div className="error-banner" style={{ marginBottom: "1rem" }}>{error}</div>}

        <div className="stack">
          <div>
            <label>Waar heb je gegeten?</label>
            {presetPlace ? (
              <div className="card" style={{ padding: "0.7rem 0.9rem", background: "var(--surface-2)", display: "flex", gap: 10, alignItems: "center" }}>
                <span style={{ fontSize: "1.3rem" }}>📍</span>
                <div style={{ flex: 1 }}>
                  <strong>{presetPlace.name}</strong>
                  {presetPlace.address && <div style={{ fontSize: "0.8rem", color: "var(--muted)" }}>{presetPlace.address}</div>}
                </div>
              </div>
            ) : (
              <PlaceField value={place} onChange={setPlace} />
            )}
          </div>

          <div className="grid-2">
            <div>
              <label>Datum</label>
              <input type="date" value={date} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div>
              <label>Keuken</label>
              <select value={cuisine} onChange={(e) => setCuisine(e.target.value)}>
                <option value="">Kies…</option>
                {CUISINES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid-2">
            <div>
              <label>Beoordeling</label>
              <div style={{ paddingTop: 4 }}>
                <StarRating value={rating} onChange={setRating} />
              </div>
            </div>
            <div>
              <label>Prijsniveau</label>
              <div style={{ display: "flex", gap: 4, paddingTop: 2 }}>
                {[1, 2, 3, 4].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPrice(price === p ? null : p)}
                    className="btn btn-sm"
                    style={{
                      flex: 1,
                      background: price !== null && p <= price ? "var(--teal)" : "var(--surface-2)",
                      color: price !== null && p <= price ? "#fff" : "var(--muted)",
                    }}
                  >€</button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label>Gerecht (optioneel)</label>
            <input value={dish} onChange={(e) => setDish(e.target.value)} placeholder="Bijv. truffelpasta" />
          </div>

          <div>
            <label>Notities (optioneel)</label>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="Wat vond je ervan?" />
          </div>

          <div>
            <label>Foto (optioneel)</label>
            {preview ? (
              <div style={{ position: "relative" }}>
                <img src={preview} alt="" style={{ width: "100%", height: 160, objectFit: "cover", borderRadius: "var(--radius-sm)" }} />
                <button type="button" className="btn btn-sm" onClick={() => onPhoto(null)}
                  style={{ position: "absolute", top: 8, right: 8 }}>Verwijderen</button>
              </div>
            ) : (
              <input type="file" accept="image/*" onChange={(e) => onPhoto(e.target.files?.[0] || null)} />
            )}
          </div>

          <button className="btn btn-primary btn-block" disabled={saving}>
            {saving ? "Opslaan…" : "Bezoek opslaan"}
          </button>
        </div>
      </form>
    </div>
  );
}
