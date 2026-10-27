import { useMemo, useState } from "react";
import { useData } from "../context/DataContext";
import VisitCard from "../components/VisitCard";
import EditVisitModal from "../components/EditVisitModal";
import type { Visit } from "../types";

export default function VisitsPage() {
  const { visits, updateVisit, removeVisit, loading } = useData();
  const [q, setQ] = useState("");
  const [cuisine, setCuisine] = useState("");
  const [sort, setSort] = useState<"recent" | "rating" | "name">("recent");
  const [editing, setEditing] = useState<Visit | null>(null);

  const cuisines = useMemo(
    () => Array.from(new Set(visits.map((v) => v.cuisine).filter(Boolean))) as string[],
    [visits],
  );

  const filtered = useMemo(() => {
    let list = visits.filter((v) => {
      const matchesQ =
        !q ||
        v.place_name.toLowerCase().includes(q.toLowerCase()) ||
        (v.address || "").toLowerCase().includes(q.toLowerCase()) ||
        (v.dish || "").toLowerCase().includes(q.toLowerCase());
      const matchesC = !cuisine || v.cuisine === cuisine;
      return matchesQ && matchesC;
    });
    list = [...list].sort((a, b) => {
      if (sort === "rating") return (b.rating || 0) - (a.rating || 0);
      if (sort === "name") return a.place_name.localeCompare(b.place_name);
      return b.visited_on.localeCompare(a.visited_on);
    });
    return list;
  }, [visits, q, cuisine, sort]);

  return (
    <div className="page" style={{ maxWidth: 1100, margin: "0 auto", padding: "1.5rem 1.25rem 4rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12, marginBottom: "1.25rem" }}>
        <div>
          <h1 style={{ marginBottom: 2 }}>Mijn bezoeken</h1>
          <p className="muted" style={{ margin: 0 }}>{visits.length} plekken vastgelegd</p>
        </div>
      </div>

      <div className="card filters" style={{ padding: "0.85rem", marginBottom: "1.5rem", display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: 10 }}>
        <input placeholder="🔍 Zoek op naam, adres of gerecht…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={cuisine} onChange={(e) => setCuisine(e.target.value)}>
          <option value="">Alle keukens</option>
          {cuisines.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
          <option value="recent">Nieuwste eerst</option>
          <option value="rating">Hoogste beoordeling</option>
          <option value="name">Naam (A–Z)</option>
        </select>
      </div>

      {loading ? (
        <div style={{ display: "flex", justifyContent: "center", padding: "3rem" }}><div className="spinner" /></div>
      ) : filtered.length === 0 ? (
        <div className="card" style={{ padding: "3rem", textAlign: "center" }}>
          <div style={{ fontSize: "2.5rem" }}>🍽️</div>
          <h3>{visits.length === 0 ? "Nog geen bezoeken" : "Geen resultaten"}</h3>
          <p className="muted">
            {visits.length === 0
              ? "Voeg je eerste bezoek toe om te beginnen."
              : "Pas je filters aan om meer te zien."}
          </p>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))", gap: "1.1rem" }}>
          {filtered.map((v) => (
            <VisitCard key={v.id} visit={v} onDelete={removeVisit} onEdit={setEditing} />
          ))}
        </div>
      )}

      {editing && (
        <EditVisitModal
          visit={editing}
          onClose={() => setEditing(null)}
          onSaved={(v) => {
            updateVisit(v);
            setEditing(null);
          }}
          onDelete={async (id) => {
            await removeVisit(id);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}
