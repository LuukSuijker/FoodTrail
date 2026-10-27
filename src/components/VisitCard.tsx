import type { Visit } from "../types";
import { cuisineEmoji, formatDate, priceLabel } from "../utils";
import StarRating from "./StarRating";

interface Props {
  visit: Visit;
  onDelete?: (id: number) => void;
  onEdit?: (visit: Visit) => void;
  onClick?: () => void;
}

export default function VisitCard({ visit, onDelete, onEdit, onClick }: Props) {
  return (
    <div className="card" style={{ overflow: "hidden", display: "flex", flexDirection: "column" }}>
      {visit.photo ? (
        <img
          src={visit.photo}
          alt={visit.place_name}
          onClick={onClick}
          style={{ width: "100%", height: 160, objectFit: "cover", cursor: onClick ? "pointer" : "default" }}
        />
      ) : (
        <div
          onClick={onClick}
          style={{
            height: 90,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "2.4rem",
            background: "linear-gradient(135deg, var(--brand-soft), var(--teal-soft))",
            cursor: onClick ? "pointer" : "default",
          }}
        >
          {cuisineEmoji(visit.cuisine)}
        </div>
      )}

      <div style={{ padding: "0.85rem 1rem", flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
          <strong style={{ fontSize: "1.02rem" }}>{visit.place_name}</strong>
          <div style={{ display: "flex", gap: 2, marginTop: -2 }}>
            {onEdit && (
              <button
                className="btn btn-ghost btn-sm"
                style={{ padding: "0.15rem 0.4rem", border: "none" }}
                onClick={() => onEdit(visit)}
                title="Bewerken"
              >✏️</button>
            )}
            {onDelete && (
              <button
                className="btn btn-danger btn-sm"
                style={{ padding: "0.15rem 0.4rem" }}
                onClick={() => onDelete(visit.id)}
                title="Verwijderen"
              >🗑</button>
            )}
          </div>
        </div>

        {visit.address && (
          <div style={{ fontSize: "0.8rem", color: "var(--muted)" }}>📍 {visit.address}</div>
        )}

        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          {visit.rating && <StarRating value={visit.rating} readOnly size={16} />}
          {visit.price_level && (
            <span className="chip chip-teal">{priceLabel(visit.price_level)}</span>
          )}
          {visit.cuisine && <span className="chip chip-brand">{visit.cuisine}</span>}
        </div>

        {visit.dish && (
          <div style={{ fontSize: "0.85rem" }}>🍴 <em>{visit.dish}</em></div>
        )}
        {visit.notes && (
          <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--muted)" }}>“{visit.notes}”</p>
        )}

        <div style={{ marginTop: "auto", fontSize: "0.78rem", color: "var(--muted)", paddingTop: 4 }}>
          {formatDate(visit.visited_on)}
        </div>
      </div>
    </div>
  );
}
