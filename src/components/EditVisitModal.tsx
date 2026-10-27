import { useState } from "react";
import { api } from "../api";
import type { Visit } from "../types";
import StarRating from "./StarRating";
import { CUISINES } from "../constants";

interface Props {
  visit: Visit;
  onClose: () => void;
  onSaved: (v: Visit) => void;
  onDelete?: (id: number) => Promise<void> | void;
}

export default function EditVisitModal({ visit, onClose, onSaved, onDelete }: Props) {
  const [rating, setRating] = useState<number | null>(visit.rating);
  const [cuisine, setCuisine] = useState(visit.cuisine ?? "");
  const [price, setPrice] = useState<number | null>(visit.price_level);
  const [dish, setDish] = useState(visit.dish ?? "");
  const [notes, setNotes] = useState(visit.notes ?? "");
  const [date, setDate] = useState(visit.visited_on);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const r = await api.updateVisit(visit.id, {
        visited_on: date,
        cuisine: cuisine || null,
        rating: rating,
        price_level: price,
        dish: dish || null,
        notes: notes || null,
      });
      onSaved(r.visit);
    } catch (err) {
      setError((err as Error).message);
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!confirm("Dit bezoek verwijderen?")) return;
    setSaving(true);
    try {
      await onDelete?.(visit.id);
    } catch (err) {
      setError((err as Error).message);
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
        style={{ width: "min(520px, 100%)", padding: "1.5rem", boxShadow: "var(--shadow-lg)" }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
          <h2 style={{ margin: 0 }}>Bezoek bewerken</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>✕</button>
        </div>

        <div className="card" style={{ padding: "0.6rem 0.85rem", background: "var(--surface-2)", marginBottom: "1rem" }}>
          <strong>{visit.place_name}</strong>
          {visit.address && <div style={{ fontSize: "0.8rem", color: "var(--muted)" }}>📍 {visit.address}</div>}
        </div>

        {error && <div className="error-banner" style={{ marginBottom: "1rem" }}>{error}</div>}

        <div className="stack">
          <div className="grid-2">
            <div>
              <label>Datum</label>
              <input type="date" value={date} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div>
              <label>Keuken</label>
              <select value={cuisine} onChange={(e) => setCuisine(e.target.value)}>
                <option value="">Kies…</option>
                {CUISINES.map((c) => <option key={c} value={c}>{c}</option>)}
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
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
          </div>

          <div className="row" style={{ justifyContent: "space-between" }}>
            <button type="button" className="btn btn-danger" onClick={remove} disabled={saving}>Verwijderen</button>
            <button className="btn btn-primary" disabled={saving}>
              {saving ? "Opslaan…" : "Wijzigingen opslaan"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
