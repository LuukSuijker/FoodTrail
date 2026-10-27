import { useState } from "react";
import { api } from "../api";
import { useData } from "../context/DataContext";
import PlaceField from "../components/PlaceField";
import type { SelectedPlace } from "../types";
import { formatDate } from "../utils";

export default function WishlistPage() {
  const { wishlist, addWish, removeWish } = useData();
  const [adding, setAdding] = useState(false);
  const [selected, setSelected] = useState<SelectedPlace | null>(null);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const save = async () => {
    if (!selected) return;
    setBusy(true);
    setError("");
    try {
      const r = await api.addWishlist({
        place_name: selected.name,
        address: selected.address,
        lat: selected.lat,
        lng: selected.lng,
        notes: notes || null,
      });
      addWish(r.item);
      setSelected(null);
      setNotes("");
      setAdding(false);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page" style={{ maxWidth: 800, margin: "0 auto", padding: "1.5rem 1.25rem 4rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
        <div>
          <h1 style={{ marginBottom: 2 }}>Wishlist</h1>
          <p className="muted" style={{ margin: 0 }}>Plekken die je nog wilt proberen ⭐</p>
        </div>
        {!adding && (
          <button className="btn btn-teal" onClick={() => setAdding(true)}>+ Toevoegen</button>
        )}
      </div>

      {adding && (
        <div className="card" style={{ padding: "1.25rem", marginBottom: "1.5rem" }}>
          {error && <div className="error-banner" style={{ marginBottom: "1rem" }}>{error}</div>}
          <div className="stack">
            <div>
              <label>Welke plek?</label>
              <PlaceField value={selected} onChange={setSelected} />
            </div>
            <div>
              <label>Notitie (optioneel)</label>
              <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Bijv. aanrader van een vriend" />
            </div>
            <div className="row">
              <button className="btn btn-teal" disabled={!selected || busy} onClick={save}>
                {busy ? "Opslaan…" : "Opslaan"}
              </button>
              <button className="btn btn-ghost" onClick={() => { setAdding(false); setSelected(null); setError(""); }}>
                Annuleren
              </button>
            </div>
          </div>
        </div>
      )}

      {wishlist.length === 0 ? (
        <div className="card" style={{ padding: "3rem", textAlign: "center" }}>
          <div style={{ fontSize: "2.5rem" }}>⭐</div>
          <h3>Je wishlist is leeg</h3>
          <p className="muted">Voeg plekken toe die je graag een keer wilt bezoeken.</p>
        </div>
      ) : (
        <div className="stack">
          {wishlist.map((w) => (
            <div key={w.id} className="card" style={{ padding: "1rem 1.15rem", display: "flex", alignItems: "center", gap: 12 }}>
              <span style={{ fontSize: "1.5rem" }}>⭐</span>
              <div style={{ flex: 1 }}>
                <strong>{w.place_name}</strong>
                {w.address && <div style={{ fontSize: "0.8rem", color: "var(--muted)" }}>📍 {w.address}</div>}
                {w.notes && <div style={{ fontSize: "0.85rem", marginTop: 2 }}>“{w.notes}”</div>}
                <div style={{ fontSize: "0.75rem", color: "var(--muted)", marginTop: 2 }}>Toegevoegd {formatDate(w.created_at)}</div>
              </div>
              <button className="btn btn-danger btn-sm" onClick={() => removeWish(w.id)}>🗑</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
