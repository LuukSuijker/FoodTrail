import { useEffect, useRef, useState } from "react";
import { api } from "../api";
import type { PlaceResult } from "../types";

interface Props {
  onSelect: (place: PlaceResult) => void;
  placeholder?: string;
  mode?: "food" | "address";
}

// Zoekt pas bij Enter of de zoekknop — niet tijdens het typen. Auto-complete is
// verboden door het Nominatim-gebruiksbeleid (operations.osmfoundation.org/policies/nominatim/).
export default function PlaceSearch({ onSelect, placeholder, mode = "food" }: Props) {
  const [query, setQuery] = useState("");
  const [searchedFor, setSearchedFor] = useState<string | null>(null);
  const [results, setResults] = useState<PlaceResult[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [active, setActive] = useState(-1);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const q = query.trim();
  const canSearch = q.length >= 3 && !loading;

  const search = async () => {
    if (!canSearch) return;
    setLoading(true);
    setError("");
    try {
      const r = await api.searchPlaces(q, mode);
      setResults(r.results);
    } catch (err) {
      setResults([]);
      setError((err as Error).message);
    } finally {
      setSearchedFor(q);
      setOpen(true);
      setActive(-1);
      setLoading(false);
    }
  };

  const choose = (p: PlaceResult) => {
    onSelect(p);
    setQuery(p.name);
    setSearchedFor(p.name);
    setOpen(false);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      // Altijd afvangen: dit veld staat vaak in een <form> die anders verstuurd wordt.
      e.preventDefault();
      if (open && active >= 0 && results[active]) choose(results[active]);
      else search();
      return;
    }
    if (!open || results.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  // Resultaten horen bij een eerdere zoekterm zodra je verder typt.
  const stale = searchedFor !== null && searchedFor !== q;
  const showPanel = open && !stale && searchedFor !== null;

  const panelStyle: React.CSSProperties = {
    position: "absolute",
    top: "calc(100% + 6px)",
    left: 0,
    right: 0,
    zIndex: 1200,
    boxShadow: "var(--shadow-lg)",
  };

  return (
    <div ref={boxRef} style={{ position: "relative" }}>
      <div style={{ display: "flex", gap: 6 }}>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setOpen(true)}
          onKeyDown={onKey}
          placeholder={placeholder || "Zoek een restaurant, café of bar…"}
          autoComplete="off"
          enterKeyHint="search"
        />
        <button
          type="button"
          className="btn btn-primary"
          onClick={search}
          disabled={!canSearch}
          aria-label="Zoeken"
          style={{ flexShrink: 0, minWidth: 64 }}
        >
          {loading ? <span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> : "Zoek"}
        </button>
      </div>
      {q.length > 0 && q.length < 3 && (
        <div className="muted" style={{ fontSize: "0.75rem", margin: "4px 2px 0" }}>Typ minstens 3 tekens.</div>
      )}

      {showPanel && (
        <div className="card" style={{ ...panelStyle, maxHeight: 300, overflowY: "auto", padding: 4 }}>
          {error ? (
            <div style={{ padding: "0.7rem", color: "var(--danger)", fontSize: "0.85rem" }}>{error}</div>
          ) : results.length === 0 ? (
            <div style={{ padding: "0.7rem", color: "var(--muted)", fontSize: "0.85rem" }}>Geen plekken gevonden.</div>
          ) : (
            results.map((r, i) => (
              <button
                key={r.id}
                type="button"
                onClick={() => choose(r)}
                onMouseEnter={() => setActive(i)}
                style={{
                  display: "block",
                  width: "100%",
                  textAlign: "left",
                  border: "none",
                  background: i === active ? "var(--surface-2)" : "transparent",
                  borderRadius: 8,
                  padding: "0.55rem 0.7rem",
                }}
              >
                <div style={{ fontWeight: 600, color: "var(--ink)" }}>{r.name}</div>
                <div style={{ fontSize: "0.8rem", color: "var(--muted)" }}>{r.address}</div>
              </button>
            ))
          )}
          <div style={{ fontSize: "0.7rem", color: "var(--muted)", padding: "0.35rem 0.7rem 0.2rem", borderTop: "1px solid var(--border)", marginTop: 4 }}>
            Zoekresultaten ©{" "}
            <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>-bijdragers
          </div>
        </div>
      )}
    </div>
  );
}
