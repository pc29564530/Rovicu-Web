// The country list of the app's CountryPicker (source "sport_entities"):
// every ISO country, plus the sides that play as their own country in sport.
// The app loads these from /api/get-sport-entities, which needs a login, so
// the site builds the same list. Each item's `name` is what the API's
// country filter matches.

const EXTRA = [
  { name: "England", code: "ENG", sub: "gbeng" },
  { name: "Scotland", code: "SCO", sub: "gbsct" },
  { name: "Wales", code: "WAL", sub: "gbwls" },
  { name: "Northern Ireland", code: "NIR" },
  { name: "West Indies", code: "WI" },
];

// Region codes that are not countries.
const SKIP = new Set(["EU", "EZ", "UN", "QO", "XA", "XB", "ZZ", "AC", "CP", "DG", "EA", "IC", "TA", "CQ"]);

export const flagEmoji = (alpha2) =>
  alpha2 ? alpha2.toUpperCase().replace(/./g, (c) => String.fromCodePoint(127397 + c.charCodeAt(0))) : null;

// England, Scotland and Wales have tag-sequence flags built from their
// ISO 3166-2 code, as the app draws them.
const subdivisionFlag = (tag) =>
  String.fromCodePoint(0x1f3f4) +
  [...tag].map((c) => String.fromCodePoint(0xe0000 + c.charCodeAt(0))).join("") +
  String.fromCodePoint(0xe007f);

function build() {
  const names = new Intl.DisplayNames(["en"], { type: "region", fallback: "none" });
  const out = [];
  for (let a = 65; a <= 90; a++) {
    for (let b = 65; b <= 90; b++) {
      const code = String.fromCharCode(a, b);
      if (SKIP.has(code)) continue;
      const name = names.of(code);
      if (name && name !== code) out.push({ name, code, flag: flagEmoji(code) });
    }
  }
  for (const e of EXTRA) out.push({ name: e.name, code: e.code, flag: e.sub ? subdivisionFlag(e.sub) : null });
  return out.sort((x, y) => x.name.localeCompare(y.name));
}

export const COUNTRIES = build();

export const findCountry = (name) =>
  name ? COUNTRIES.find((c) => c.name.toLowerCase() === name.toLowerCase()) ?? null : null;

// countryFromCode names a visitor's country from its ISO code; Great Britain
// plays as England, so a UK visitor starts there.
export function countryFromCode(code) {
  if (!code || code.length !== 2) return null;
  if (code.toUpperCase() === "GB") return "England";
  return COUNTRIES.find((c) => c.code === code.toUpperCase())?.name ?? null;
}
