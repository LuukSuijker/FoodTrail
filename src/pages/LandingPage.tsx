import { Link, useNavigate } from "react-router-dom";

const FEATURES = [
  { icon: "🗺️", title: "Interactieve kaart", text: "Zie al je bezochte plekken als pins op één persoonlijke kaart." },
  { icon: "⭐", title: "Beoordelingen", text: "Sterren, prijsniveau, keuken, gerecht, notities en een foto per bezoek." },
  { icon: "📊", title: "Recap", text: "Statistieken over je culinaire jaar: favoriete keuken, top-plekken en meer." },
  { icon: "🍜", title: "Wishlist", text: "Bewaar plekken die je nog wilt proberen en vind ze terug op de kaart." },
];

export default function LandingPage() {
  const navigate = useNavigate();

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      {/* Publieke header */}
      <header
        className="landing-header"
        style={{
          display: "flex",
          alignItems: "center",
          gap: 16,
          padding: "1rem 1.5rem",
          maxWidth: 1160,
          margin: "0 auto",
          width: "100%",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 800, fontSize: "1.2rem" }}>
          <span style={{ fontSize: "1.5rem" }}>🍽️</span> FoodTrail
        </div>
        <nav className="landing-nav" style={{ display: "flex", gap: 4, marginLeft: 12 }}>
          <Link className="landing-link" to="/kaart">Kaart</Link>
          <Link className="landing-link" to="/bezoeken">Bezoeken</Link>
          <Link className="landing-link" to="/recap">Recap</Link>
          <Link className="landing-link" to="/wishlist">Wishlist</Link>
        </nav>
        <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
          <Link className="btn btn-ghost btn-sm" to="/login">Inloggen</Link>
          <Link className="btn btn-primary btn-sm" to="/login?mode=register">Account maken</Link>
        </div>
      </header>

      {/* Hero */}
      <section
        style={{
          flex: 1,
          display: "grid",
          gridTemplateColumns: "1fr",
          placeItems: "center",
          textAlign: "center",
          padding: "3rem 1.5rem 4rem",
          background:
            "radial-gradient(1200px 500px at 50% -10%, var(--brand-soft), transparent 70%)",
        }}
      >
        <div style={{ maxWidth: 680 }}>
          <span className="chip chip-brand" style={{ marginBottom: 18 }}>
            🍴 Jouw persoonlijke culinaire kaart
          </span>
          <h1 style={{ fontSize: "clamp(2.2rem, 6vw, 3.4rem)", lineHeight: 1.08, margin: "0.3em 0" }}>
            Onthoud elke plek waar je<br />
            <span style={{ color: "var(--brand)" }}>lekker</span> hebt gegeten.
          </h1>
          <p style={{ fontSize: "1.1rem", color: "var(--muted)", maxWidth: 520, margin: "0 auto 1.8rem" }}>
            Leg restaurants, cafés en eetplekken vast, beoordeel je favorieten en
            zie je smaakavonturen groeien op de kaart. Gratis en helemaal lokaal.
          </p>
          <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
            <button className="btn btn-primary" style={{ padding: "0.85rem 1.5rem" }} onClick={() => navigate("/login?mode=register")}>
              🍽️ Begin je FoodTrail
            </button>
            <button className="btn btn-ghost" style={{ padding: "0.85rem 1.5rem" }} onClick={() => navigate("/kaart")}>
              Bekijk de kaart
            </button>
          </div>
          <p className="muted" style={{ fontSize: "0.82rem", marginTop: 14 }}>
            Je kunt vrij rondkijken — inloggen hoeft pas als je iets wilt opslaan of bekijken.
          </p>
        </div>
      </section>

      {/* Features */}
      <section style={{ maxWidth: 1000, margin: "0 auto 4rem", padding: "0 1.5rem", width: "100%" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1.1rem" }}>
          {FEATURES.map((f) => (
            <div key={f.title} className="card" style={{ padding: "1.4rem" }}>
              <div style={{ fontSize: "2rem" }}>{f.icon}</div>
              <h3 style={{ marginTop: 10 }}>{f.title}</h3>
              <p className="muted" style={{ margin: 0, fontSize: "0.9rem" }}>{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <footer style={{ textAlign: "center", padding: "1.5rem", color: "var(--muted)", fontSize: "0.85rem" }}>
        🍽️ FoodTrail — gemaakt om je culinaire reis te bewaren.
      </footer>
    </div>
  );
}
