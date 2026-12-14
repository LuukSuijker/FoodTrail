import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// Alleen interne paden toestaan (voorkomt open redirects via ?redirect=).
// "//evil.com" en "/\evil.com" lezen browsers als externe URL, dus die weigeren we.
function safeRedirect(value: string | null): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return "/kaart";
  }
  return value;
}

export default function AuthPage() {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const redirect = safeRedirect(params.get("redirect"));

  const [mode, setMode] = useState<"login" | "register">(
    params.get("mode") === "register" ? "register" : "login",
  );
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Al ingelogd (of net ingelogd)? Ga naar de bedoelde bestemming.
  useEffect(() => {
    if (user) navigate(redirect, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (mode === "login") await login(email, password);
      else await register(name, email, password);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-grid" style={{ minHeight: "100vh" }}>
      {/* Sfeer-paneel */}
      <div
        className="auth-hero"
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "3rem",
          color: "#fff7f2",
          background:
            "linear-gradient(140deg, #e4572e 0%, #c2410c 55%, #17877a 140%)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10, fontWeight: 800, fontSize: "1.3rem" }}>
          <span style={{ fontSize: "1.6rem" }}>🍽️</span> FoodTrail
        </div>
        <div>
          <h1 style={{ fontSize: "2.6rem", lineHeight: 1.1, color: "#fff7f2" }}>
            Elk gerecht<br />vertelt een verhaal.
          </h1>
          <p style={{ fontSize: "1.05rem", opacity: 0.92, maxWidth: 380 }}>
            Leg vast waar je gegeten hebt, beoordeel je favorieten en zie jouw
            culinaire reis groeien op een persoonlijke kaart.
          </p>
        </div>
        <div style={{ display: "flex", gap: "1.5rem", opacity: 0.9, fontSize: "0.9rem" }}>
          <span>📍 Kaart</span>
          <span>⭐ Beoordelingen</span>
          <span>📊 Recap</span>
        </div>
      </div>

      {/* Formulier */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "2rem" }}>
        <form onSubmit={submit} style={{ width: "min(360px, 100%)" }}>
          <Link to="/" style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "0.85rem", color: "var(--muted)", marginBottom: "1.2rem" }}>
            ← Terug naar home
          </Link>
          <h2 style={{ fontSize: "1.7rem" }}>
            {mode === "login" ? "Welkom terug" : "Maak een account"}
          </h2>
          <p className="muted" style={{ marginBottom: "1.5rem" }}>
            {mode === "login"
              ? "Log in om je culinaire kaart te bekijken."
              : "Begin met het vastleggen van je smaakavonturen."}
          </p>

          {error && <div className="error-banner" style={{ marginBottom: "1rem" }}>{error}</div>}

          <div className="stack">
            {mode === "register" && (
              <div>
                <label>Naam</label>
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Je naam" required />
              </div>
            )}
            <div>
              <label>E-mail</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="jij@voorbeeld.nl" required />
            </div>
            <div>
              <label>Wachtwoord</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === "register" ? "Minstens 8 tekens" : "••••••••"}
                minLength={mode === "register" ? 8 : undefined}
                autoComplete={mode === "register" ? "new-password" : "current-password"}
                required
              />
            </div>
            <button className="btn btn-primary btn-block" disabled={busy}>
              {busy ? "Bezig…" : mode === "login" ? "Inloggen" : "Account aanmaken"}
            </button>
          </div>

          <p style={{ marginTop: "1.5rem", textAlign: "center", fontSize: "0.9rem" }} className="muted">
            {mode === "login" ? "Nog geen account? " : "Al een account? "}
            <button
              type="button"
              onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}
              style={{ background: "none", border: "none", color: "var(--brand)", fontWeight: 700, cursor: "pointer" }}
            >
              {mode === "login" ? "Registreer" : "Inloggen"}
            </button>
          </p>
        </form>
      </div>
    </div>
  );
}
