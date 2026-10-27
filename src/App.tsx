import { useEffect, useState } from "react";
import {
  NavLink,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import { useTheme } from "./context/ThemeContext";
import { DataProvider, useData } from "./context/DataContext";
import LandingPage from "./pages/LandingPage";
import AuthPage from "./pages/AuthPage";
import MapPage from "./pages/MapPage";
import VisitsPage from "./pages/VisitsPage";
import RecapPage from "./pages/RecapPage";
import WishlistPage from "./pages/WishlistPage";
import PlusPage from "./pages/PlusPage";
import ProfilePage from "./pages/ProfilePage";
import AddVisitModal from "./components/AddVisitModal";

const NAV_ITEMS = [
  { to: "/kaart", label: "Kaart", icon: "🗺️" },
  { to: "/bezoeken", label: "Bezoeken", icon: "📖" },
  { to: "/recap", label: "Recap", icon: "📊" },
  { to: "/wishlist", label: "Wishlist", icon: "⭐" },
];

function NavItem({ to, label, icon }: { to: string; label: string; icon: string }) {
  return (
    <NavLink
      to={to}
      style={({ isActive }) => ({
        display: "flex",
        alignItems: "center",
        gap: 6,
        padding: "0.45rem 0.8rem",
        borderRadius: 999,
        fontWeight: 600,
        fontSize: "0.9rem",
        color: isActive ? "var(--brand-dark)" : "var(--muted)",
        background: isActive ? "var(--brand-soft)" : "transparent",
      })}
    >
      <span>{icon}</span>
      <span className="nav-label">{label}</span>
    </NavLink>
  );
}

function BottomNav() {
  return (
    <nav className="bottom-nav">
      {NAV_ITEMS.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          style={({ isActive }) => ({
            color: isActive ? "var(--brand)" : "var(--muted)",
            background: isActive ? "var(--brand-soft)" : "transparent",
          })}
        >
          <span className="bn-icon">{item.icon}</span>
          <span>{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}

function Shell() {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const { addVisit } = useData();
  const [showAdd, setShowAdd] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const [params, setParams] = useSearchParams();

  // Open het formulier automatisch als we hier komen via "Bezoek toevoegen" (bijv. na login).
  useEffect(() => {
    if (user && params.get("add") === "1") {
      setShowAdd(true);
      params.delete("add");
      setParams(params, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <header
        className="app-header"
        style={{
          height: 64,
          display: "flex",
          alignItems: "center",
          gap: 16,
          padding: "0 1.25rem",
          borderBottom: "1px solid var(--border)",
          background: "var(--surface)",
          position: "sticky",
          top: 0,
          zIndex: 1000,
        }}
      >
        <button
          onClick={() => navigate("/kaart")}
          style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 800, fontSize: "1.15rem", background: "none", border: "none", color: "var(--ink)", cursor: "pointer", padding: 0 }}
        >
          <span style={{ fontSize: "1.4rem" }}>🍽️</span>
          <span className="brand-text">FoodTrail</span>
        </button>

        <nav className="top-nav">
          {NAV_ITEMS.map((item) => (
            <NavItem key={item.to} {...item} />
          ))}
        </nav>

        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 10 }}>
          {user && (user.isPlus ? (
            <NavLink to="/plus" className="chip chip-brand" title="FoodTrail Plus" style={{ textDecoration: "none" }}>
              💎 <span className="add-label">Plus</span>
            </NavLink>
          ) : (
            <NavLink to="/plus" className="btn btn-teal btn-sm" title="Upgrade naar Plus">
              💎 <span className="add-label">Upgrade</span>
            </NavLink>
          ))}
          <button
            className="btn btn-primary"
            onClick={() =>
              user
                ? setShowAdd(true)
                : navigate(`/login?redirect=${encodeURIComponent(location.pathname + "?add=1")}`)
            }
          >
            <span style={{ fontSize: "1.1rem", lineHeight: 1 }}>＋</span>
            <span className="add-label">Bezoek</span>
          </button>
          <button className="btn btn-ghost btn-sm" onClick={toggle} title="Wissel thema" aria-label="Wissel thema">
            {theme === "light" ? "🌙" : "☀️"}
          </button>
          {!user ? (
            <NavLink to={`/login?redirect=${encodeURIComponent(location.pathname)}`} className="btn btn-ghost btn-sm">
              Inloggen
            </NavLink>
          ) : (
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <NavLink
              to="/profiel"
              title="Profiel"
              aria-label="Profiel"
              style={{
                width: 34,
                height: 34,
                borderRadius: 99,
                background: "linear-gradient(135deg, var(--brand), var(--teal))",
                color: "#fff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 700,
                fontSize: "0.9rem",
                textDecoration: "none",
              }}
            >
              {user?.name?.[0]?.toUpperCase()}
            </NavLink>
            <button className="btn btn-ghost btn-sm" onClick={logout} title="Uitloggen" aria-label="Uitloggen">
              <span className="logout-text">Uitloggen</span>
              <span className="logout-icon" aria-hidden>⎋</span>
            </button>
          </div>
          )}
        </div>
      </header>

      <main>
        <Outlet />
      </main>

      <BottomNav />

      {showAdd && (
        <AddVisitModal
          onClose={() => setShowAdd(false)}
          onCreated={(v) => {
            addVisit(v);
            setShowAdd(false);
          }}
        />
      )}
    </>
  );
}

// Gedeelde app-layout; ook gasten mogen hier in (bijv. de kaart).
function AppLayout() {
  return (
    <DataProvider>
      <Shell />
    </DataProvider>
  );
}

// Beschermt één pagina: gast wordt naar login gestuurd, met terugkeer-adres.
function RequireAuth({ children }: { children: JSX.Element }) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    const redirect = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?redirect=${redirect}`} replace />;
  }
  return children;
}

export default function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ height: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div className="spinner" style={{ width: 32, height: 32 }} />
      </div>
    );
  }

  return (
    <Routes>
      {/* Publiek */}
      <Route path="/" element={user ? <Navigate to="/kaart" replace /> : <LandingPage />} />
      <Route path="/login" element={<AuthPage />} />

      <Route element={<AppLayout />}>
        {/* Publiek: rondkijken op de kaart mag zonder account */}
        <Route path="/kaart" element={<MapPage />} />
        {/* Beschermd */}
        <Route path="/bezoeken" element={<RequireAuth><VisitsPage /></RequireAuth>} />
        <Route path="/recap" element={<RequireAuth><RecapPage /></RequireAuth>} />
        <Route path="/wishlist" element={<RequireAuth><WishlistPage /></RequireAuth>} />
        <Route path="/plus" element={<RequireAuth><PlusPage /></RequireAuth>} />
        <Route path="/profiel" element={<RequireAuth><ProfilePage /></RequireAuth>} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
