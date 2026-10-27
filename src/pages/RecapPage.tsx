import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Link } from "react-router-dom";
import { api } from "../api";
import type { Stats } from "../types";
import { monthLabel } from "../utils";
import StarRating from "../components/StarRating";

function PlusLock({ title, text }: { title: string; text: string }) {
  return (
    <div
      className="card"
      style={{
        padding: "2.5rem 1.5rem",
        textAlign: "center",
        marginTop: "1.5rem",
        background: "linear-gradient(135deg, var(--brand-soft), var(--teal-soft))",
        border: "1px dashed var(--border-strong)",
      }}
    >
      <div style={{ fontSize: "2.2rem" }}>💎</div>
      <h3 style={{ marginTop: 8 }}>{title}</h3>
      <p className="muted" style={{ maxWidth: 420, margin: "0 auto 1.2rem" }}>{text}</p>
      <Link className="btn btn-primary" to="/plus">Ontgrendel met Plus</Link>
    </div>
  );
}

function downloadExport(format: "json" | "csv") {
  const a = document.createElement("a");
  a.href = `/api/export?format=${format}`;
  a.download = `foodtrail-export.${format}`;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

const PIE_COLORS = ["#e4572e", "#17877a", "#ffc145", "#c2410c", "#0f5f56", "#e0a520", "#8a7c6f", "#d64545"];

function StatTile({ label, value, icon }: { label: string; value: string; icon: string }) {
  return (
    <div className="card" style={{ padding: "1.1rem 1.25rem" }}>
      <div style={{ fontSize: "1.5rem" }}>{icon}</div>
      <div style={{ fontSize: "1.9rem", fontWeight: 800, letterSpacing: "-0.03em", marginTop: 4 }}>{value}</div>
      <div className="muted" style={{ fontSize: "0.85rem" }}>{label}</div>
    </div>
  );
}

export default function RecapPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getStats().then(setStats).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div style={{ display: "flex", justifyContent: "center", padding: "4rem" }}><div className="spinner" /></div>;
  }
  if (!stats) return null;

  const { totals, byCuisine, byMonth, topRated, plus } = stats;
  const monthData = byMonth.map((m) => ({ ...m, label: monthLabel(m.month) }));

  return (
    <div className="page" style={{ maxWidth: 1100, margin: "0 auto", padding: "1.5rem 1.25rem 4rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ marginBottom: 2 }}>Recap</h1>
          <p className="muted" style={{ margin: 0 }}>Een overzicht van jouw culinaire reis.</p>
        </div>
        {plus && totals.totalVisits > 0 && (
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn btn-ghost btn-sm" onClick={() => downloadExport("json")}>⬇ JSON</button>
            <button className="btn btn-ghost btn-sm" onClick={() => downloadExport("csv")}>⬇ CSV</button>
          </div>
        )}
      </div>

      {totals.totalVisits === 0 ? (
        <div className="card" style={{ padding: "3rem", textAlign: "center", marginTop: "1.5rem" }}>
          <div style={{ fontSize: "2.5rem" }}>📊</div>
          <h3>Nog niets te tonen</h3>
          <p className="muted">Voeg bezoeken toe en je persoonlijke statistieken verschijnen hier.</p>
        </div>
      ) : (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "1rem", margin: "1.5rem 0" }}>
            <StatTile icon="🍽️" label="Bezoeken" value={String(totals.totalVisits)} />
            <StatTile icon="📍" label="Unieke plekken" value={String(totals.uniquePlaces)} />
            <StatTile icon="⭐" label="Gem. beoordeling" value={totals.avgRating ? `${totals.avgRating}` : "–"} />
            <StatTile icon="🏆" label="Favoriete keuken" value={totals.favoriteCuisine || "–"} />
          </div>

          {plus ? (
          <>
          {/* Wrapped-highlight (Plus) */}
          <div
            className="card"
            style={{
              padding: "1.4rem 1.5rem",
              margin: "0 0 1.25rem",
              color: "#fff7f2",
              background: "linear-gradient(135deg, #e4572e, #c2410c 60%, #17877a 150%)",
            }}
          >
            <span className="chip" style={{ background: "rgba(255,255,255,.2)", color: "#fff" }}>💎 Jouw FoodTrail Wrapped</span>
            <div style={{ display: "flex", gap: "2rem", flexWrap: "wrap", marginTop: 12 }}>
              <div><div style={{ fontSize: "1.7rem", fontWeight: 800 }}>{totals.totalVisits}</div><div style={{ opacity: .9, fontSize: ".85rem" }}>bezoeken</div></div>
              <div><div style={{ fontSize: "1.7rem", fontWeight: 800 }}>{totals.uniquePlaces}</div><div style={{ opacity: .9, fontSize: ".85rem" }}>unieke plekken</div></div>
              <div><div style={{ fontSize: "1.7rem", fontWeight: 800 }}>{byCuisine.length}</div><div style={{ opacity: .9, fontSize: ".85rem" }}>keukens geproefd</div></div>
              <div><div style={{ fontSize: "1.7rem", fontWeight: 800 }}>{totals.favoriteCuisine || "–"}</div><div style={{ opacity: .9, fontSize: ".85rem" }}>favoriet</div></div>
            </div>
          </div>

          <div className="cols-2">
            <div className="card" style={{ padding: "1.25rem" }}>
              <h3>Bezoeken per maand</h3>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={monthData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: "var(--muted)" }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "var(--muted)" }} axisLine={false} tickLine={false} />
                  <Tooltip
                    cursor={{ fill: "var(--surface-2)" }}
                    contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 10, color: "var(--ink)" }}
                  />
                  <Bar dataKey="count" name="Bezoeken" fill="#e4572e" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="card" style={{ padding: "1.25rem" }}>
              <h3>Keukens</h3>
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie data={byCuisine} dataKey="count" nameKey="cuisine" cx="50%" cy="50%" outerRadius={90} innerRadius={50} paddingAngle={2}>
                    {byCuisine.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 10, color: "var(--ink)" }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center" }}>
                {byCuisine.slice(0, 6).map((c, i) => (
                  <span key={c.cuisine} className="chip" style={{ background: "var(--surface-2)" }}>
                    <span style={{ width: 9, height: 9, borderRadius: 99, background: PIE_COLORS[i % PIE_COLORS.length], display: "inline-block" }} />
                    {c.cuisine} · {c.count}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {topRated.length > 0 && (
            <div className="card" style={{ padding: "1.25rem", marginTop: "1.25rem" }}>
              <h3>Best beoordeeld 🏅</h3>
              <div className="stack" style={{ gap: "0.6rem" }}>
                {topRated.map((t, i) => (
                  <div key={t.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "0.5rem 0", borderBottom: i < topRated.length - 1 ? "1px solid var(--border)" : "none" }}>
                    <span style={{ fontWeight: 800, color: "var(--muted)", width: 22 }}>{i + 1}</span>
                    <div style={{ flex: 1 }}>
                      <strong>{t.place_name}</strong>
                      {t.cuisine && <span className="chip chip-brand" style={{ marginLeft: 8 }}>{t.cuisine}</span>}
                      {t.address && <div style={{ fontSize: "0.78rem", color: "var(--muted)" }}>{t.address}</div>}
                    </div>
                    <StarRating value={t.rating} readOnly size={16} />
                  </div>
                ))}
              </div>
            </div>
          )}
          </>
          ) : (
            <PlusLock
              title="Ontgrendel je volledige Recap"
              text="Zie je bezoeken per maand, de verdeling van keukens, je best beoordeelde plekken, je jaaroverzicht én exporteer je data — met FoodTrail Plus."
            />
          )}
        </>
      )}
    </div>
  );
}
