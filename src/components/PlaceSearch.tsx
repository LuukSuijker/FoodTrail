import { useEffect, useRef, useState } from "react";
import { api } from "../api";
import type { PlaceResult } from "../types";

interface Props {
  onSelect: (place: PlaceResult) => void;
  placeholder?: string;
  mode?: "food" | "address";
}

export default function PlaceSearch({ onSelect, placeholder, mode = "food" }: Props) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PlaceResult[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(-1);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (query.trim().length < 3) {
      setResults([]);
      return;
    }
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const r = await api.searchPlaces(query.trim(), mode);
        setResults(r.results);
        setOpen(true);
        setActive(-1);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [query, mode]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const choose = (p: PlaceResult) => {
    onSelect(p);
    setQuery(p.name);
    setOpen(false);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (!open || results.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      choose(results[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div ref={boxRef} style={{ position: "relative" }}>
      <div style={{ position: "relative" }}>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => results.length && setOpen(true)}
          onKeyDown={onKey}
          placeholder={placeholder || "Zoek een restaurant, café of bar…"}
          autoComplete="off"
        />
        {loading && (
          <div
            className="spinner"
            style={{ position: "absolute", right: 12, top: 10, width: 16, height: 16 }}
          />
        )}
      </div>

      {open && results.length > 0 && (
        <div
          className="card"
          style={{
            position: "absolute",
            top: "calc(100% + 6px)",
            left: 0,
            right: 0,
            zIndex: 1200,
            maxHeight: 280,
            overflowY: "auto",
            boxShadow: "var(--shadow-lg)",
            padding: 4,
          }}
        >
          {results.map((r, i) => (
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
          ))}
        </div>
      )}
      {open && !loading && query.trim().length >= 3 && results.length === 0 && (
        <div
          className="card"
          style={{
            position: "absolute",
            top: "calc(100% + 6px)",
            left: 0,
            right: 0,
            zIndex: 1200,
            padding: "0.7rem",
            color: "var(--muted)",
            fontSize: "0.85rem",
          }}
        >
          Geen plekken gevonden.
        </div>
      )}
    </div>
  );
}
