interface Props {
  value: number | null;
  onChange?: (v: number) => void;
  size?: number;
  readOnly?: boolean;
}

export default function StarRating({ value, onChange, size = 22, readOnly }: Props) {
  const stars = [1, 2, 3, 4, 5];
  return (
    <div style={{ display: "inline-flex", gap: 2 }} role="radiogroup" aria-label="Beoordeling">
      {stars.map((s) => {
        const active = value !== null && s <= value;
        return (
          <button
            key={s}
            type="button"
            disabled={readOnly}
            onClick={() => onChange?.(s)}
            aria-label={`${s} ster${s > 1 ? "ren" : ""}`}
            aria-checked={active}
            role="radio"
            style={{
              background: "none",
              border: "none",
              padding: 0,
              lineHeight: 0,
              cursor: readOnly ? "default" : "pointer",
              color: active ? "var(--amber)" : "var(--border-strong)",
            }}
          >
            <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z" />
            </svg>
          </button>
        );
      })}
    </div>
  );
}
