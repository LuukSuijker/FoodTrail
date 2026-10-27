import { useState } from "react";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";
import type { BillingPlan } from "../types";
import { euro } from "../utils";

interface Props {
  plan: BillingPlan;
  onClose: () => void;
  onSuccess: (reference: string) => void;
}

export default function CheckoutModal({ plan, onClose, onSuccess }: Props) {
  const { updateUser } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Demo-betaalgegevens (Stripe-testkaart). Worden NIET verstuurd of opgeslagen.
  const [card, setCard] = useState("4242 4242 4242 4242");
  const [exp, setExp] = useState("12/34");
  const [cvc, setCvc] = useState("123");

  const pay = async () => {
    setBusy(true);
    setError("");
    try {
      // Kunstmatige vertraging zodat het op een echte afrekening lijkt.
      await new Promise((r) => setTimeout(r, 900));
      const res = await api.checkout(plan.interval);
      updateUser(res.user);
      onSuccess(res.payment.reference);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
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
        padding: "8vh 1rem",
        overflowY: "auto",
      }}
    >
      <div
        onMouseDown={(e) => e.stopPropagation()}
        className="card"
        style={{ width: "min(420px, 100%)", padding: "1.5rem", boxShadow: "var(--shadow-lg)" }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
          <h2 style={{ margin: 0 }}>Afrekenen</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} disabled={busy}>✕</button>
        </div>

        {/* Demo-melding */}
        <div className="chip chip-teal" style={{ marginBottom: 14 }}>
          🔒 Demo — er wordt niets afgeschreven
        </div>

        {/* Ordersamenvatting */}
        <div className="card" style={{ padding: "0.9rem 1rem", background: "var(--surface-2)", marginBottom: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <strong>FoodTrail Plus</strong>
              <div className="muted" style={{ fontSize: "0.82rem" }}>{plan.label} · opzegbaar</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontWeight: 800, fontSize: "1.2rem" }}>{euro(plan.amountCents)}</div>
              <div className="muted" style={{ fontSize: "0.78rem" }}>per {plan.per}</div>
            </div>
          </div>
        </div>

        {error && <div className="error-banner" style={{ marginBottom: 14 }}>{error}</div>}

        <div className="stack" style={{ gap: "0.8rem" }}>
          <div>
            <label>Kaartnummer</label>
            <input value={card} onChange={(e) => setCard(e.target.value)} inputMode="numeric" disabled={busy} />
          </div>
          <div className="grid-2">
            <div>
              <label>Vervaldatum</label>
              <input value={exp} onChange={(e) => setExp(e.target.value)} disabled={busy} />
            </div>
            <div>
              <label>CVC</label>
              <input value={cvc} onChange={(e) => setCvc(e.target.value)} disabled={busy} />
            </div>
          </div>

          <button className="btn btn-primary btn-block" onClick={pay} disabled={busy} style={{ marginTop: 4 }}>
            {busy ? (
              <>
                <span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> Verwerken…
              </>
            ) : (
              `Betaal ${euro(plan.amountCents)}`
            )}
          </button>
          <p className="muted" style={{ fontSize: "0.75rem", textAlign: "center", margin: 0 }}>
            Dit is een gesimuleerde betaling. In productie zou hier een echte
            Stripe-betaling plaatsvinden.
          </p>
        </div>
      </div>
    </div>
  );
}
