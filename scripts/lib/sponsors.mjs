// The sponsor data baked into the static pages. Same rules as the extension
// (scriptcat src/pkg/sponsors.ts): a malformed entry is dropped, a malformed
// response is an error so that the caller keeps the previous bake.

const LOGO_PATH = /^\/api\/v1\/system\/sponsors\/logos\/[0-9a-f]{64}$/;
const STYLES = new Set(["large", "medium", "small"]);

export const EMPTY_SPONSORS = {
  placements: { sponsor: false, changelog: false, home: false, install: false },
  tiers: [],
};

const isRecord = (value) => typeof value === "object" && value !== null && !Array.isArray(value);

const text = (value) =>
  isRecord(value)
    ? Object.fromEntries(Object.entries(value).filter(([, v]) => typeof v === "string" && v))
    : {};

function isHttps(value) {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function parseSponsor(raw, origin) {
  if (!isRecord(raw) || typeof raw.id !== "string") return [];
  const name = text(raw.name);
  if (!name.en || !isHttps(raw.url) || !LOGO_PATH.test(raw.logo)) return [];
  if (raw.logo_dark !== "" && !LOGO_PATH.test(raw.logo_dark)) return [];
  if (typeof raw.start_at !== "number" || typeof raw.end_at !== "number") return [];
  return [
    {
      id: raw.id,
      name,
      tagline: text(raw.tagline),
      logo: origin + raw.logo,
      logoDark: raw.logo_dark && origin + raw.logo_dark,
      url: raw.url,
      startAt: raw.start_at,
      endAt: raw.end_at,
    },
  ];
}

export function parseSponsors(raw, origin) {
  if (!isRecord(raw) || !isRecord(raw.placements) || !Array.isArray(raw.tiers)) {
    throw new Error("unexpected response shape");
  }
  const shown = (placement) => raw.placements[placement] === true;
  return {
    placements: {
      sponsor: shown("docs_sponsor"),
      changelog: shown("docs_changelog"),
      home: shown("docs_home"),
      install: shown("docs_install"),
    },
    tiers: raw.tiers
      .filter((tier) => isRecord(tier) && STYLES.has(tier.style) && Array.isArray(tier.sponsors))
      .map((tier) => ({
        id: tier.id,
        style: tier.style,
        name: text(tier.name),
        sponsors: tier.sponsors.flatMap((sponsor) => parseSponsor(sponsor, origin)),
      })),
  };
}
