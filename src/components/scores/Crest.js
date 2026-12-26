/* eslint-disable @next/next/no-img-element -- remote crests from the data provider */

// Crest shows a team or competition logo, or its initials when there is none.
export default function Crest({ src, name = "", size = 20, round = false }) {
  const style = { width: size, height: size };
  if (src) {
    return (
      <img
        src={src}
        alt=""
        width={size}
        height={size}
        loading="lazy"
        style={style}
        className={`shrink-0 object-contain ${round ? "rounded-full bg-sc-raised" : ""}`}
      />
    );
  }
  const initials = name
    .split(/\s+/)
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <span
      aria-hidden="true"
      style={{ ...style, fontSize: Math.max(9, size * 0.4) }}
      className="grid shrink-0 place-items-center rounded-full bg-sc-raised font-bold text-sc-muted"
    >
      {initials || "?"}
    </span>
  );
}
