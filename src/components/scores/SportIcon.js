// SportIcon is a small picture of each sport's ball or kit, for the sports bar.
export default function SportIcon({ sport, size = 22 }) {
  const common = { "aria-hidden": true, viewBox: "0 0 120 120", width: size, height: size, className: "shrink-0" };
  if (sport === "cricket") {
    return (
      <svg {...common}>
        <g transform="rotate(38 60 60)">
          <rect x="54" y="2" width="12" height="42" rx="6" fill="#1d4ed8" />
          <path d="M45 46Q45 38 54 38H66Q75 38 75 46V104Q75 114 60 114Q45 114 45 104Z" fill="#f2c584" />
          <path d="M60 38H66Q75 38 75 46V104Q75 114 60 114Z" fill="#d79a4c" />
          <rect x="45" y="60" width="30" height="13" fill="#d3262b" />
        </g>
        <circle cx="94" cy="92" r="17" fill="#d3262b" />
        <path d="M81.2 83.5Q95.7 90.3 102.5 105.6" fill="none" stroke="#ffe9dc" strokeWidth="2.7" strokeDasharray="3.1 2" />
      </svg>
    );
  }
  if (sport === "badminton") {
    return (
      <svg {...common}>
        <g transform="rotate(32 60 60)">
          <path d="M49.8 82L13 31Q21 20 29 31Z M70.2 82L91 31Q99 20 107 31Z" fill="#dbe5fb" />
          <path d="M53.2 82L26 28Q34 16 42 28Z M66.8 82L78 28Q86 16 94 28Z M60 82L52 22Q60 8 68 22Z" fill="#ffffff" />
          <path d="M39 48Q60 56 81 48M47 65Q60 71 73 65" fill="none" stroke="#6f83b8" strokeWidth="2.5" />
          <path d="M45 80H75V90A15 17 0 0 1 45 90Z" fill="#fff3dc" />
          <rect x="44" y="77" width="32" height="8" rx="3" fill="#d3262b" />
        </g>
      </svg>
    );
  }
  return (
    <svg {...common}>
      <circle cx="60" cy="60" r="50" fill="#f4f7ff" />
      <polygon points="60,43 76.2,54.7 70,73.8 50,73.8 43.8,54.7" fill="#18224d" />
      <path
        d="M60 43V24M76.2 54.7L94.2 48.9M70 73.8L81.2 89.1M50 73.8L38.8 89.1M43.8 54.7L25.8 48.9"
        stroke="#8c99c4"
        strokeWidth="3"
      />
      <path d="M60 10L72 18L60 26L48 18Z M108 48L104 64L93 52Z M12 48L16 64L27 52Z M84 100L72 108L80 94Z M36 100L48 108L40 94Z" fill="#18224d" />
    </svg>
  );
}
