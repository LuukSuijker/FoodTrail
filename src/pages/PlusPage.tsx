import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";
import type { BillingPlan, Payment } from "../types";
import { euro, formatDate } from "../utils";
import CheckoutModal from "../components/CheckoutModal";

const FREE_FEATURES = [
  "Onbeperkt bezoeken registreren",
  "Interactieve kaart met al je plekken",
  "Wishlist & handmatig plekken toevoegen",
  "Basis-statistieken",
];

const PLUS_FEATURES = [
  "Álles van gratis, plus:",
  "Geavanceerde Recap: grafieken & trends",
  "Jaaroverzicht — jouw ‘Wrapped’",
  "Best beoordeelde plekken-ranglijst",
  "Data-export (JSON & CSV)",
  "Meer kaartthema's & collecties — binnenkort",
];

function Check({ children, muted }: { children: ReactNode; muted?: boolean }) {
  return (
    <li style={{ display: "flex", gap: 10, alignItems: "flex-start", padding: "5px 0", color: muted ? "var(--muted)" : "var(--ink)" }}>
      <span style={{ color: "var(--teal)", fontWeight: 700 }}>✓</span>
      <span style={{ fontSize: "0.92rem" }}>{children}</span>
    </li>
  );
}

export default function PlusPage() {
  const { user, updateUser } = useAuth();
  const [plans, setPlans] = useState<BillingPlan[]>([]);
  const [interval, setInterval] = useState<"monthly" | "yearly">("yearly");
  const [checkout, setCheckout] = useState<BillingPlan | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [history, setHistory] = useState<Payment[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.getPlans().then((r) => setPlans(r.plans)).catch(() => {});
  }, []);

  useEffect(() => {
    if (user?.isPlus) api.billingHistory().then((r) => setHistory(r.payments)).catch(() => {});
  }, [user?.isPlus]);

  const selectedPlan = plans.find((p) => p.interval === interval);

  const cancel = async () => {
    setBusy(true);
    try {
      const r = await api.cancelPlus();
      updateUser(r.user);
    } finally {
      setBusy(false);
    }
  };
  const resume = async () => {
    setBusy(true);
    try {
      const r = await api.resumePlus();
      updateUser(r.user);
    } finally {
      setBusy(false);
    }
  };

  // ---- Successcherm direct na upgrade (heeft voorrang) ----
  if (success) {
    return (
      <div className="page" style={{ maxWidth: 520, margin: "0 auto", padding: "4rem 1.25rem", textAlign: "center" }}>
        <div style={{ fontSize: "3.5rem" }}>🎉</div>
        <h1>Welkom bij Plus!</h1>
        <p className="muted">Je geavanceerde Recap en data-export zijn nu ontgrendeld.</p>
        <div className="chip" style={{ margin: "10px auto" }}>Betaalreferentie: {success}</div>
        <div style={{ marginTop: 20, display: "flex", gap: 10, justifyContent: "center" }}>
          <Link className="btn btn-primary" to="/recap">Bekijk je Recap</Link>
          <Link className="btn btn-ghost" to="/plus" onClick={() => setSuccess(null)}>Beheer abonnement</Link>
        </div>
      </div>
    );
  }

  // ---- Actieve Plus-leden: beheer ----
  if (user?.isPlus) {
    return (
      <div className="page" style={{ maxWidth: 720, margin: "0 auto", padding: "1.5rem 1.25rem 4rem" }}>
        <div className="card" style={{ padding: "1.5rem", background: "linear-gradient(135deg, var(--brand-soft), var(--teal-soft))" }}>
          <span className="chip chip-brand" style={{ marginBottom: 10 }}>💎 FoodTrail Plus</span>
          <h1 style={{ margin: "0 0 4px" }}>Je bent Plus-lid 🎉</h1>
          <p className="muted" style={{ margin: 0 }}>
            {user.autoRenew
              ? `Verlengt automatisch op ${user.plusUntil ? formatDate(user.plusUntil) : "—"}.`
              : `Je Plus loopt af op ${user.plusUntil ? formatDate(user.plusUntil) : "—"} en wordt niet verlengd.`}
          </p>
          <div className="row" style={{ marginTop: 16 }}>
            {user.autoRenew ? (
              <button className="btn btn-ghost" onClick={cancel} disabled={busy}>Abonnement opzeggen</button>
            ) : (
              <button className="btn btn-teal" onClick={resume} disabled={busy}>Verlengen weer aanzetten</button>
            )}
          </div>
        </div>

        <h3 style={{ marginTop: "2rem" }}>Jouw Plus-voordelen</h3>
        <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
          {PLUS_FEATURES.slice(1).map((f) => (
            <Check key={f} muted={f.includes("binnenkort")}>{f}</Check>
          ))}
        </ul>

        {history.length > 0 && (
          <>
            <h3 style={{ marginTop: "2rem" }}>Betaalgeschiedenis</h3>
            <div className="card" style={{ overflow: "hidden" }}>
              {history.map((p, i) => (
                <div key={p.reference} style={{ display: "flex", justifyContent: "space-between", padding: "0.7rem 1rem", borderBottom: i < history.length - 1 ? "1px solid var(--border)" : "none" }}>
                  <div>
                    <strong>{euro(p.amount_cents)}</strong>{" "}
                    <span className="muted" style={{ fontSize: "0.82rem" }}>· {p.interval === "yearly" ? "jaar" : "maand"}</span>
                    <div className="muted" style={{ fontSize: "0.75rem" }}>Ref: {p.reference}</div>
                  </div>
                  <div className="muted" style={{ fontSize: "0.82rem" }}>{formatDate(p.created_at)}</div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    );
  }

  // ---- Upgrade-scherm ----
  return (
    <div className="page" style={{ maxWidth: 900, margin: "0 auto", padding: "1.5rem 1.25rem 4rem" }}>
      <div style={{ textAlign: "center", marginBottom: "1.5rem" }}>
        <span className="chip chip-brand" style={{ marginBottom: 10 }}>💎 FoodTrail Plus</span>
        <h1 style={{ marginBottom: 4 }}>Haal meer uit je culinaire reis</h1>
        <p className="muted" style={{ margin: 0 }}>Loggen blijft altijd gratis. Plus voegt diepere inzichten en export toe.</p>
      </div>

      {/* Interval-schakelaar */}
      <div style={{ display: "flex", justifyContent: "center", marginBottom: "1.5rem" }}>
        <div style={{ display: "inline-flex", background: "var(--surface-2)", borderRadius: 999, padding: 4 }}>
          {(["monthly", "yearly"] as const).map((iv) => (
            <button
              key={iv}
              onClick={() => setInterval(iv)}
              className="btn btn-sm"
              style={{
                borderRadius: 999,
                background: interval === iv ? "var(--surface)" : "transparent",
                boxShadow: interval === iv ? "var(--shadow-sm)" : "none",
                color: "var(--ink)",
              }}
            >
              {iv === "monthly" ? "Maandelijks" : "Jaarlijks"}
              {iv === "yearly" && <span className="chip chip-teal" style={{ marginLeft: 6, fontSize: "0.68rem" }}>-33%</span>}
            </button>
          ))}
        </div>
      </div>

      {/* Plan-vergelijking */}
      <div className="cols-2" style={{ alignItems: "start" }}>
        <div className="card" style={{ padding: "1.5rem" }}>
          <h3 style={{ marginBottom: 2 }}>Gratis</h3>
          <div style={{ fontSize: "1.8rem", fontWeight: 800 }}>{euro(0)}<span className="muted" style={{ fontSize: "0.9rem", fontWeight: 400 }}> /altijd</span></div>
          <ul style={{ listStyle: "none", padding: 0, margin: "1rem 0 0" }}>
            {FREE_FEATURES.map((f) => <Check key={f}>{f}</Check>)}
          </ul>
          <div className="chip" style={{ marginTop: 16 }}>Je huidige plan</div>
        </div>

        <div className="card" style={{ padding: "1.5rem", border: "2px solid var(--brand)", position: "relative" }}>
          <span className="chip chip-brand" style={{ position: "absolute", top: -12, right: 16 }}>Aanbevolen</span>
          <h3 style={{ marginBottom: 2 }}>Plus 💎</h3>
          {selectedPlan && (
            <div style={{ fontSize: "1.8rem", fontWeight: 800 }}>
              {euro(selectedPlan.interval === "yearly" && selectedPlan.perMonthCents ? selectedPlan.perMonthCents : selectedPlan.amountCents)}
              <span className="muted" style={{ fontSize: "0.9rem", fontWeight: 400 }}> /maand</span>
              {selectedPlan.interval === "yearly" && (
                <div className="muted" style={{ fontSize: "0.8rem", fontWeight: 400 }}>{euro(selectedPlan.amountCents)} per jaar, jaarlijks gefactureerd</div>
              )}
            </div>
          )}
          <ul style={{ listStyle: "none", padding: 0, margin: "1rem 0 0" }}>
            {PLUS_FEATURES.map((f, i) => (
              <Check key={f} muted={i === 0 || f.includes("binnenkort")}>{f}</Check>
            ))}
          </ul>
          <button
            className="btn btn-primary btn-block"
            style={{ marginTop: 18 }}
            disabled={!selectedPlan}
            onClick={() => selectedPlan && setCheckout(selectedPlan)}
          >
            Upgrade naar Plus
          </button>
        </div>
      </div>

      {checkout && (
        <CheckoutModal
          plan={checkout}
          onClose={() => setCheckout(null)}
          onSuccess={(ref) => {
            setCheckout(null);
            setSuccess(ref);
          }}
        />
      )}
    </div>
  );
}
