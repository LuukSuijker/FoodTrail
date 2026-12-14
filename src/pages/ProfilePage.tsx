import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";
import { useData } from "../context/DataContext";
import type { Payment } from "../types";
import { euro, formatDate } from "../utils";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="card" style={{ padding: "1.25rem 1.4rem", marginBottom: "1.25rem" }}>
      <h3 style={{ marginTop: 0 }}>{title}</h3>
      {children}
    </div>
  );
}

function Feedback({ msg }: { msg: { type: "ok" | "err"; text: string } | null }) {
  if (!msg) return null;
  return (
    <div
      className={msg.type === "err" ? "error-banner" : ""}
      style={
        msg.type === "ok"
          ? { background: "rgba(47,158,111,.12)", color: "var(--success)", border: "1px solid rgba(47,158,111,.3)", padding: "0.6rem 0.85rem", borderRadius: "var(--radius-sm)", fontSize: "0.88rem" }
          : { marginTop: 0 }
      }
    >
      {msg.text}
    </div>
  );
}

export default function ProfilePage() {
  const { user, updateUser, logout } = useAuth();
  const { visits, wishlist } = useData();

  const [name, setName] = useState(user?.name ?? "");
  const [nameMsg, setNameMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [email, setEmail] = useState(user?.email ?? "");
  const [emailPw, setEmailPw] = useState("");
  const [emailMsg, setEmailMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [curPw, setCurPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [pwMsg, setPwMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [delPw, setDelPw] = useState("");
  const [delOpen, setDelOpen] = useState(false);
  const [delMsg, setDelMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [history, setHistory] = useState<Payment[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.billingHistory().then((r) => setHistory(r.payments)).catch(() => {});
  }, []);

  if (!user) return null;

  const saveName = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setNameMsg(null);
    try {
      const r = await api.updateProfile(name.trim());
      updateUser(r.user);
      setNameMsg({ type: "ok", text: "Naam bijgewerkt." });
    } catch (err) { setNameMsg({ type: "err", text: (err as Error).message }); }
    finally { setBusy(false); }
  };

  const saveEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setEmailMsg(null);
    try {
      const r = await api.updateEmail(email.trim(), emailPw);
      updateUser(r.user);
      setEmailPw("");
      setEmailMsg({ type: "ok", text: "E-mailadres bijgewerkt." });
    } catch (err) { setEmailMsg({ type: "err", text: (err as Error).message }); }
    finally { setBusy(false); }
  };

  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setPwMsg(null);
    try {
      await api.updatePassword(curPw, newPw);
      setCurPw(""); setNewPw("");
      setPwMsg({ type: "ok", text: "Wachtwoord gewijzigd. Andere apparaten zijn uitgelogd." });
    } catch (err) { setPwMsg({ type: "err", text: (err as Error).message }); }
    finally { setBusy(false); }
  };

  const deleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirm("Weet je het zeker? Al je bezoeken worden definitief verwijderd.")) return;
    setBusy(true); setDelMsg(null);
    try {
      await api.deleteAccount(delPw);
      window.location.href = "/";
    } catch (err) { setDelMsg({ type: "err", text: (err as Error).message }); setBusy(false); }
  };

  const initial = user.name?.[0]?.toUpperCase() ?? "?";

  return (
    <div className="page" style={{ maxWidth: 680, margin: "0 auto", padding: "1.5rem 1.25rem 4rem" }}>
      <h1>Profiel</h1>

      {/* Overzicht */}
      <div className="card" style={{ padding: "1.4rem", marginBottom: "1.25rem", display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ width: 56, height: 56, borderRadius: 99, background: "linear-gradient(135deg, var(--brand), var(--teal))", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: "1.4rem" }}>
          {initial}
        </div>
        <div style={{ flex: 1, minWidth: 160 }}>
          <div style={{ fontWeight: 700, fontSize: "1.1rem" }}>{user.name}</div>
          <div className="muted" style={{ fontSize: "0.88rem" }}>{user.email}</div>
          {user.createdAt && <div className="muted" style={{ fontSize: "0.78rem" }}>Lid sinds {formatDate(user.createdAt)}</div>}
        </div>
        <div style={{ display: "flex", gap: 20, textAlign: "center" }}>
          <div><div style={{ fontWeight: 800, fontSize: "1.3rem" }}>{visits.length}</div><div className="muted" style={{ fontSize: "0.72rem" }}>bezoeken</div></div>
          <div><div style={{ fontWeight: 800, fontSize: "1.3rem" }}>{wishlist.length}</div><div className="muted" style={{ fontSize: "0.72rem" }}>wishlist</div></div>
        </div>
      </div>

      {/* Abonnement */}
      <Section title="Abonnement">
        {user.isPlus ? (
          <div>
            <span className="chip chip-brand">💎 FoodTrail Plus</span>
            <p className="muted" style={{ fontSize: "0.9rem", marginBottom: 12 }}>
              {user.autoRenew
                ? `Verlengt automatisch op ${user.plusUntil ? formatDate(user.plusUntil) : "—"}.`
                : `Loopt af op ${user.plusUntil ? formatDate(user.plusUntil) : "—"}.`}
            </p>
            <Link className="btn btn-ghost btn-sm" to="/plus">Abonnement beheren</Link>
          </div>
        ) : (
          <div>
            <span className="chip">Gratis plan</span>
            <p className="muted" style={{ fontSize: "0.9rem", marginBottom: 12 }}>
              Upgrade naar Plus voor geavanceerde Recap en data-export.
            </p>
            <Link className="btn btn-teal btn-sm" to="/plus">💎 Upgrade naar Plus</Link>
          </div>
        )}

        {history.length > 0 && (
          <div style={{ marginTop: 18 }}>
            <div className="muted" style={{ fontSize: "0.8rem", fontWeight: 600, marginBottom: 6 }}>Betaalgeschiedenis</div>
            {history.map((p) => (
              <div key={p.reference} style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem", padding: "0.35rem 0", borderBottom: "1px solid var(--border)" }}>
                <span>{euro(p.amount_cents)} · {p.interval === "yearly" ? "jaar" : "maand"} <span className="muted">({p.reference})</span></span>
                <span className="muted">{formatDate(p.created_at)}</span>
              </div>
            ))}
          </div>
        )}
      </Section>

      {/* Naam */}
      <Section title="Naam">
        <form onSubmit={saveName} className="stack">
          <input value={name} onChange={(e) => setName(e.target.value)} />
          <Feedback msg={nameMsg} />
          <div><button className="btn btn-primary btn-sm" disabled={busy || !name.trim()}>Naam opslaan</button></div>
        </form>
      </Section>

      {/* E-mail */}
      <Section title="E-mailadres wijzigen">
        <form onSubmit={saveEmail} className="stack">
          <div>
            <label>Nieuw e-mailadres</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label>Huidig wachtwoord (ter bevestiging)</label>
            <input type="password" value={emailPw} onChange={(e) => setEmailPw(e.target.value)} placeholder="••••••••" />
          </div>
          <Feedback msg={emailMsg} />
          <div><button className="btn btn-primary btn-sm" disabled={busy || !emailPw}>E-mail opslaan</button></div>
        </form>
      </Section>

      {/* Wachtwoord */}
      <Section title="Wachtwoord wijzigen">
        <form onSubmit={savePassword} className="stack">
          <div>
            <label>Huidig wachtwoord</label>
            <input type="password" value={curPw} onChange={(e) => setCurPw(e.target.value)} placeholder="••••••••" />
          </div>
          <div>
            <label>Nieuw wachtwoord</label>
            <input type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} placeholder="Minstens 8 tekens" minLength={8} />
          </div>
          <Feedback msg={pwMsg} />
          <div><button className="btn btn-primary btn-sm" disabled={busy || !curPw || !newPw}>Wachtwoord wijzigen</button></div>
        </form>
      </Section>

      {/* Sessie */}
      <Section title="Sessie">
        <div className="row" style={{ flexWrap: "wrap" }}>
          <button className="btn btn-ghost" onClick={logout}>Uitloggen</button>
          <button
            className="btn btn-ghost"
            onClick={async () => {
              if (!confirm("Op alle apparaten uitloggen, inclusief dit apparaat?")) return;
              await api.logoutAll();
              window.location.href = "/";
            }}
          >
            Uitloggen op alle apparaten
          </button>
        </div>
        <p className="muted" style={{ fontSize: "0.8rem", marginBottom: 0 }}>
          Gebruik dit als je denkt dat iemand anders toegang heeft tot je account.
        </p>
      </Section>

      {/* Gevarenzone */}
      <div className="card" style={{ padding: "1.25rem 1.4rem", border: "1px solid rgba(214,69,69,.35)" }}>
        <h3 style={{ marginTop: 0, color: "var(--danger)" }}>Gevarenzone</h3>
        <p className="muted" style={{ fontSize: "0.88rem" }}>
          Je account, bezoeken, foto's en wishlist worden definitief verwijderd. Dit kan niet ongedaan worden gemaakt.
        </p>
        <p className="muted" style={{ fontSize: "0.8rem" }}>
          Uitzondering: gegevens van betalingen (bedrag, datum, referentie, naam en e-mail) zijn we wettelijk
          verplicht 7 jaar te bewaren voor de belastingadministratie. Ze worden losgekoppeld van je account,
          nergens anders voor gebruikt en daarna automatisch verwijderd.
        </p>
        {!delOpen ? (
          <button className="btn btn-danger" style={{ border: "1px solid var(--danger)" }} onClick={() => setDelOpen(true)}>
            Account verwijderen
          </button>
        ) : (
          <form onSubmit={deleteAccount} className="stack" style={{ maxWidth: 320 }}>
            <div>
              <label>Bevestig met je wachtwoord</label>
              <input type="password" value={delPw} onChange={(e) => setDelPw(e.target.value)} placeholder="••••••••" />
            </div>
            <Feedback msg={delMsg} />
            <div className="row">
              <button className="btn btn-danger" style={{ border: "1px solid var(--danger)" }} disabled={busy || !delPw}>
                Definitief verwijderen
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => { setDelOpen(false); setDelPw(""); setDelMsg(null); }}>
                Annuleren
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
