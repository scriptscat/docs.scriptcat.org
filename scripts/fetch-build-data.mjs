#!/usr/bin/env node
// Collects the data the site bakes at build time. Three outputs, deliberately
// different in kind:
//
//   * src/data/landing-stats.json — the four landing-page vanity metrics
//     (GitHub stars, community script count, install/user count across the three
//     web stores, the aggregated contributor list), from the `---- Metric N ----`
//     sections. Committed, because CI builds from the snapshot.
//   * src/data/docs-ads.json — the docs site's self-sold banner ads, from the
//     `---- docs site ads ----` section. The docs site is a static Docusaurus
//     build with no server, so the creative is chosen once per build, by asking
//     the scriptlist advertise API once per locale. **Generated, gitignored.**
//   * src/data/sponsors.json — sponsors managed in scriptcat-server, from the
//     `---- sponsors ----` section. **Generated, gitignored.**
//
// All are needed before `docusaurus build` can resolve its imports, but CI
// must stay off the network: `--offline` writes empty ads and sponsor files if
// (and only if) they are missing, without touching the network or the committed metrics.
// Same for `pnpm start` (see the `prestart` script).
//
// Robustness contract: the metrics must NEVER regress to 0. The script reads the
// previously committed src/data/landing-stats.json first; if any single metric
// fails, times out, or returns an implausible value, the previous committed
// value for that metric is kept. The ads and sponsors follow the same rule
// against their previous files. The script exits 0 unless it cannot write.
//
// Usage:
//   node scripts/fetch-build-data.mjs            # prebuild: metrics + ads + sponsors
//   node scripts/fetch-build-data.mjs --offline  # CI / prestart: empty ads and sponsor files only
//   GITHUB_TOKEN=<pat> node scripts/fetch-build-data.mjs   # avoids the 60/hr
//                                                             # unauthenticated
//                                                             # GitHub rate limit
//   DOCS_ADS_API=http://localhost:8080/api/v2 node scripts/fetch-build-data.mjs
//                                                             # point the ad
//                                                             # bake at a local API
//   SPONSORS_API=http://localhost:18080/api/v1 node scripts/fetch-build-data.mjs
//                                                             # same for sponsors

import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join, dirname, relative } from "node:path";
import { EMPTY_SPONSORS, parseSponsors } from "./lib/sponsors.mjs";

const ROOT = new URL("..", import.meta.url).pathname;
const OUT_FILE = join(ROOT, "src", "data", "landing-stats.json");
// 生成物，不入库：文档站广告随每次构建刷新，提交它只会制造 diff 噪音。
const ADS_FILE = join(ROOT, "src", "data", "docs-ads.json");
const SPONSORS_FILE = join(ROOT, "src", "data", "sponsors.json");
// `--offline`：只补空的广告与赞助商数据文件（CI / pnpm start 需要 import 能解析），
// 不联网、不动已提交的首页统计。
const OFFLINE = process.argv.includes("--offline");

// Repos whose contributor lists get aggregated (deduped) into one number/list.
// Edit this array to add or remove repos.
const CONTRIBUTOR_REPOS = [
  "scriptscat/scriptcat",
  "scriptscat/docs.scriptcat.org",
  "scriptscat/scriptlist-frontend",
  "scriptscat/tampermonkey-learn-guide",
];

// Logins (exact, lowercased) that are bots/AI helpers and must be excluded from
// the human contributor list. `user.type === "Bot"`, a `[bot]` suffix, and a
// trailing "-bot" are also filtered separately.
const BOT_DENYLIST = new Set([
  "actions-user",
  "github-actions",
  "dependabot",
  "renovate",
  "renovate-bot",
  "crowdin-bot",
  "weblate",
  "imgbot",
  "codecov",
  "codecov-commenter",
  "snyk-bot",
  "semantic-release-bot",
  "greenkeeper",
  "allcontributors",
  "fossabot",
  "claude",
  "claude-bot",
  "copilot",
  "github-copilot",
  "cursor",
  "cursoragent",
  "devin-ai-integration",
]);

// Store detail pages block obvious bots, so pretend to be a real browser.
const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

const REQUEST_TIMEOUT_MS = 15000;

// Fallback used only when no committed src/data/build-data.json exists yet.
// Real-ish seeds so the first build has a valid file; CI overwrites it.
const DEFAULT_STATS = {
  updatedAt: null,
  stars: 4836,
  scripts: 3150,
  users: 100000,
  usersByStore: { chrome: null, edge: null, firefox: null },
  contributors: { count: 210, list: [] },
};

async function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

// Coerce a value to an integer, tolerating comma-grouped strings ("100,000").
function toInt(value) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? Math.trunc(value) : NaN;
  }
  if (typeof value === "string") {
    const n = parseInt(value.replace(/[,\s]/g, ""), 10);
    return Number.isFinite(n) ? n : NaN;
  }
  return NaN;
}

function isPlausible(n) {
  return Number.isInteger(n) && n > 0;
}

// ---- Metric 1: GitHub stars --------------------------------------------------

async function fetchStars(previous) {
  try {
    const res = await fetchWithTimeout("https://scriptcat.org/api/v2/github-stats");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const stars = toInt(json?.data?.stars);
    if (!isPlausible(stars)) throw new Error(`implausible value: ${json?.data?.stars}`);
    console.log(`[stars] fetched ${stars}`);
    return stars;
  } catch (err) {
    console.warn(`[stars] failed (${err.message}); keeping previous ${previous}`);
    return previous;
  }
}

// ---- Metric 2: community script count ---------------------------------------

async function fetchScripts(previous) {
  try {
    const res = await fetchWithTimeout("https://scriptcat.org/api/v2/scripts?size=1");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const total = toInt(json?.data?.total);
    if (!isPlausible(total)) throw new Error(`implausible value: ${json?.data?.total}`);
    console.log(`[scripts] fetched ${total}`);
    return total;
  } catch (err) {
    console.warn(`[scripts] failed (${err.message}); keeping previous ${previous}`);
    return previous;
  }
}

// ---- Metric 3: install/user count per store ---------------------------------

async function fetchFirefoxUsers() {
  const res = await fetchWithTimeout(
    "https://addons.mozilla.org/api/v5/addons/addon/scriptcat/",
    { headers: { "User-Agent": BROWSER_UA, Accept: "application/json" } }
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  const n = toInt(json?.average_daily_users);
  if (!isPlausible(n)) throw new Error(`implausible value: ${json?.average_daily_users}`);
  return n;
}

async function fetchEdgeUsers() {
  const res = await fetchWithTimeout(
    "https://microsoftedge.microsoft.com/addons/getproductdetailsbycrxid/liilgpjgabokdklappibcjfablkpcekh",
    { headers: { "User-Agent": BROWSER_UA, Accept: "application/json" } }
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  const n = toInt(json?.activeInstallCount);
  if (!isPlausible(n)) throw new Error(`implausible value: ${json?.activeInstallCount}`);
  return n;
}

async function fetchChromeUsers() {
  const urls = [
    "https://chromewebstore.google.com/detail/ndcooeababalnlpkfedmmbbbgkljhpjf",
    "https://chrome.google.com/webstore/detail/ndcooeababalnlpkfedmmbbbgkljhpjf",
  ];
  for (const url of urls) {
    try {
      const res = await fetchWithTimeout(url, {
        headers: { "User-Agent": BROWSER_UA, "Accept-Language": "en-US,en;q=0.9" },
        redirect: "follow",
      });
      if (!res.ok) continue;
      const html = await res.text();
      // The store renders e.g. `100,000 users</div>` in the badge row.
      const match =
        html.match(/([\d,]+)\+?\s*users\s*<\/div>/i) ||
        html.match(/>\s*([\d,]+)\+?\s*users\s*</i);
      if (match) {
        const n = toInt(match[1]);
        if (isPlausible(n)) return n;
      }
    } catch {
      // try the next URL
    }
  }
  throw new Error("could not parse user count from any Chrome store URL");
}

async function fetchUsers(prevByStore) {
  const stores = [
    ["chrome", fetchChromeUsers],
    ["edge", fetchEdgeUsers],
    ["firefox", fetchFirefoxUsers],
  ];
  const usersByStore = { chrome: null, edge: null, firefox: null, ...prevByStore };

  for (const [key, fn] of stores) {
    try {
      const n = await fn();
      usersByStore[key] = n;
      console.log(`[users:${key}] fetched ${n}`);
    } catch (err) {
      const kept = prevByStore?.[key] ?? null;
      usersByStore[key] = kept;
      console.warn(`[users:${key}] failed (${err.message}); keeping previous ${kept}`);
    }
  }

  // Sum the three stores. null (no fetch, no previous) counts as 0 but stays
  // null in usersByStore.
  const users = ["chrome", "edge", "firefox"].reduce((sum, key) => {
    const v = usersByStore[key];
    return sum + (Number.isInteger(v) && v > 0 ? v : 0);
  }, 0);

  console.log(
    `[users] total = ${users} (chrome=${usersByStore.chrome}, edge=${usersByStore.edge}, firefox=${usersByStore.firefox})`
  );
  return { users, usersByStore };
}

// ---- Metric 4: aggregated contributors --------------------------------------

function parseNextLink(linkHeader) {
  if (!linkHeader) return null;
  for (const part of linkHeader.split(",")) {
    const m = part.match(/<([^>]+)>\s*;\s*rel="next"/);
    if (m) return m[1];
  }
  return null;
}

function githubHeaders() {
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "scriptcat-build-data",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
    headers["X-GitHub-Api-Version"] = "2022-11-28";
  }
  return headers;
}

function isBot(user) {
  if (!user || typeof user.login !== "string") return true;
  if (user.type === "Bot") return true;
  if (/\[bot\]$/i.test(user.login)) return true;
  const login = user.login.toLowerCase();
  if (login.endsWith("-bot")) return true;
  if (BOT_DENYLIST.has(login)) return true;
  return false;
}

// Returns { status: "ok" | "notfound", contributors: [...] } or throws on a
// non-404 network/HTTP error (rate limit, timeout, etc.).
async function fetchRepoContributors(repo, headers) {
  let url = `https://api.github.com/repos/${repo}/contributors?per_page=100&anon=0`;
  const collected = [];
  while (url) {
    const res = await fetchWithTimeout(url, { headers });
    if (res.status === 404) {
      return { status: "notfound", contributors: [] };
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const page = await res.json();
    if (!Array.isArray(page)) throw new Error("unexpected response shape");
    collected.push(...page);
    url = parseNextLink(res.headers.get("link"));
  }
  return { status: "ok", contributors: collected };
}

async function fetchContributors(previous) {
  const headers = githubHeaders();
  const hasToken = Boolean(process.env.GITHUB_TOKEN || process.env.GH_TOKEN);
  console.log(
    `[contributors] auth: ${hasToken ? "token present" : "UNAUTHENTICATED (60 req/hr limit)"}`
  );

  const merged = new Map(); // lowercased login -> { login, avatar, url, contributions }
  let errorCount = 0;
  let okCount = 0;

  for (const repo of CONTRIBUTOR_REPOS) {
    try {
      const { status, contributors } = await fetchRepoContributors(repo, headers);
      if (status === "notfound") {
        console.warn(`[contributors] ${repo}: 404, skipping`);
        continue;
      }
      okCount++;
      for (const user of contributors) {
        if (isBot(user)) continue;
        const key = user.login.toLowerCase();
        const contributions = toInt(user.contributions) || 0;
        const existing = merged.get(key);
        if (existing) {
          existing.contributions += contributions;
        } else {
          merged.set(key, {
            login: user.login,
            avatar: user.avatar_url,
            url: user.html_url,
            contributions,
          });
        }
      }
      console.log(`[contributors] ${repo}: ${contributors.length} raw`);
    } catch (err) {
      errorCount++;
      console.warn(`[contributors] ${repo}: failed (${err.message}); skipping`);
    }
  }

  const list = [...merged.values()].sort((a, b) => b.contributions - a.contributions);
  const count = list.length;
  const prevCount = toInt(previous?.count) || 0;
  const prevList = Array.isArray(previous?.list) ? previous.list : [];

  // Never regress. Accept the fresh result only if we got real data AND either
  // nothing errored, or the new count is at least the previous (a partial fetch
  // that would shrink the number is discarded in favour of the committed value).
  if (count > 0 && (errorCount === 0 || count >= prevCount)) {
    console.log(
      `[contributors] aggregated ${count} unique human contributors from ${okCount} repo(s)`
    );
    return { count, list };
  }

  console.warn(
    `[contributors] incomplete (got ${count}, ${errorCount} repo error(s)); keeping previous count=${prevCount}, list=${prevList.length}`
  );
  return { count: prevCount, list: prevList };
}

// ---- docs site ads ----------------------------------------------------------
//
// docs.scriptcat.org bakes its self-sold banner into the static HTML, because the
// site has no server at request time. One request per locale, keyed by the
// language the scriptlist admin can target (zh-Hans -> zh-CN, zh-Hant -> zh-TW,
// everything else passed through; locales outside that set only match ads that
// target all languages).
//
// Same contract as the metrics above: a failed request keeps the previous entry
// for that locale (a network blip must not blank the ad), while an intentional
// "no ad" from the backend is written as null. AdSense entries are written as
// null too: the docs site renders images only.

const CHECK_CONFIG_FILE = join(ROOT, "scripts", "check-config.json");
const ADS_API = (
  process.env.DOCS_ADS_API || "https://scriptcat.org/api/v2"
).replace(/\/+$/, "");
const ADS_API_ORIGIN = new URL(ADS_API).origin;
const ADS_SLOT = process.env.DOCS_ADS_SLOT || "docs-banner";
const AD_LANG = { "zh-Hans": "zh-CN", "zh-Hant": "zh-TW" };

function loadLocales() {
  const config = JSON.parse(readFileSync(CHECK_CONFIG_FILE, "utf8"));
  if (!Array.isArray(config.locales) || config.locales.length === 0) {
    throw new Error(`${CHECK_CONFIG_FILE} has no locales array`);
  }
  return config.locales;
}

// Relative resource URLs (what the admin form stores) become absolute so the
// static HTML works from docs.scriptcat.org.
function absoluteAdURL(url) {
  if (!url) return "";
  return url.startsWith("/") ? `${ADS_API_ORIGIN}${url}` : url;
}

// Returns { ok: true, entry } or { ok: false, reason } (failure keeps baseline).
async function fetchDocsAd(locale) {
  const adLang = AD_LANG[locale] ?? locale;
  const url =
    `${ADS_API}/advertise?slot=${encodeURIComponent(ADS_SLOT)}` +
    `&lang=${encodeURIComponent(adLang)}`;

  let res;
  try {
    res = await fetchWithTimeout(url);
  } catch (err) {
    return {
      ok: false,
      reason: err.name === "AbortError" ? "timeout" : err.message,
    };
  }
  if (!res.ok) return { ok: false, reason: `HTTP ${res.status}` };

  let json;
  try {
    json = await res.json();
  } catch (err) {
    return { ok: false, reason: `bad JSON (${err.message})` };
  }
  if (json?.code !== 0) return { ok: false, reason: `code ${json?.code}: ${json?.msg}` };

  const ad = json?.data?.ad;
  if (!ad) return { ok: true, entry: null };
  if ((ad.ad_type || "image") !== "image") {
    return { ok: true, entry: null, note: `ad_type=${ad.ad_type}` };
  }

  const light = absoluteAdURL(ad.image_url_light);
  const dark = absoluteAdURL(ad.image_url_dark);
  if (!light && !dark) return { ok: true, entry: null, note: "no image" };

  return {
    ok: true,
    entry: {
      id: ad.id,
      title: ad.title || "",
      image_url_light: light,
      image_url_dark: dark,
      click_url:
        `${ADS_API}/advertise/${ad.id}/click` +
        `?slot=${encodeURIComponent(ADS_SLOT)}&lang=${encodeURIComponent(adLang)}`,
    },
  };
}

async function fetchDocsAds(previous) {
  const locales = loadLocales();
  const baseline = previous?.[ADS_SLOT] ?? {};
  const next = {};
  let shown = 0;
  let kept = 0;

  for (const locale of locales) {
    const result = await fetchDocsAd(locale);
    if (!result.ok) {
      const keptEntry = baseline[locale] ?? null;
      next[locale] = keptEntry;
      if (keptEntry) kept += 1;
      console.warn(
        `[ads:${locale}] failed (${result.reason}); keeping previous${keptEntry ? "" : " (none)"}`
      );
      continue;
    }
    next[locale] = result.entry;
    if (result.entry) {
      shown += 1;
      console.log(`[ads:${locale}] ad #${result.entry.id} "${result.entry.title}"`);
    } else {
      console.log(`[ads:${locale}] no ad${result.note ? ` (${result.note})` : ""}`);
    }
  }

  console.log(`[ads] slot=${ADS_SLOT}: ${shown} ad(s), ${kept} kept from previous build`);
  return { ...previous, [ADS_SLOT]: next };
}

// ---- sponsors ---------------------------------------------------------------
//
// Sponsors are managed in scriptcat-server's admin and shared with the
// extension. The response also contains seats that have not started yet; pages
// decide by time in the browser, so a seat opens and closes without a rebuild.

const SPONSORS_API = (process.env.SPONSORS_API || "https://ext.scriptcat.org/api/v1").replace(/\/+$/, "");

async function fetchSponsors(previous) {
  try {
    const res = await fetchWithTimeout(`${SPONSORS_API}/system/sponsors`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const sponsors = parseSponsors((await res.json())?.data, new URL(SPONSORS_API).origin);
    const count = sponsors.tiers.reduce((sum, tier) => sum + tier.sponsors.length, 0);
    console.log(`[sponsors] fetched ${count}`);
    return sponsors;
  } catch (err) {
    console.warn(`[sponsors] failed (${err.message}); keeping previous`);
    return previous;
  }
}

// 读上一次生成的数据；文件不存在（全新 clone / CI）时用 empty。
function loadGenerated(file, empty) {
  if (!existsSync(file)) return empty;
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch (err) {
    console.warn(`[init] could not parse existing ${relative(ROOT, file)} (${err.message}); starting empty`);
    return empty;
  }
}

function writeJSON(file, data) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
}

// `--offline`：文件已存在（本地跑过真实抓取）就原样保留，免得把真实数据洗掉。
function ensureFileOffline(file, empty) {
  if (existsSync(file)) {
    console.log(`[offline] keeping ${relative(ROOT, file)}`);
    return;
  }
  writeJSON(file, { updatedAt: new Date().toISOString(), ...empty });
  console.log(`[offline] wrote empty ${relative(ROOT, file)}`);
}

// ---- main -------------------------------------------------------------------

function loadPrevious() {
  if (existsSync(OUT_FILE)) {
    try {
      return JSON.parse(readFileSync(OUT_FILE, "utf8"));
    } catch (err) {
      console.warn(
        `[init] could not parse existing ${relative(ROOT, OUT_FILE)} (${err.message}); using seed defaults`
      );
    }
  } else {
    console.log(`[init] no existing ${relative(ROOT, OUT_FILE)}; using seed defaults`);
  }
  return structuredClone(DEFAULT_STATS);
}

async function main() {
  if (OFFLINE) {
    ensureFileOffline(ADS_FILE, { slots: {} });
    ensureFileOffline(SPONSORS_FILE, EMPTY_SPONSORS);
    return;
  }

  const previous = loadPrevious();
  const prevUsersByStore = previous.usersByStore ?? {
    chrome: null,
    edge: null,
    firefox: null,
  };
  const prevContributors = previous.contributors ?? { count: 0, list: [] };

  const previousAds = loadGenerated(ADS_FILE, {}).slots ?? {};
  const { placements, tiers } = loadGenerated(SPONSORS_FILE, EMPTY_SPONSORS);

  const [stars, scripts, usersResult, contributors, ads, sponsors] = await Promise.all([
    fetchStars(previous.stars ?? DEFAULT_STATS.stars),
    fetchScripts(previous.scripts ?? DEFAULT_STATS.scripts),
    fetchUsers(prevUsersByStore),
    fetchContributors(prevContributors),
    // Ads must never take the whole run down: fall back to the previous bake.
    fetchDocsAds(previousAds).catch((err) => {
      console.warn(`[ads] failed (${err.message}); keeping previous`);
      return previousAds;
    }),
    fetchSponsors({ placements, tiers }),
  ]);

  const updatedAt = new Date().toISOString();
  const stats = {
    updatedAt,
    stars,
    scripts,
    users: usersResult.users,
    usersByStore: usersResult.usersByStore,
    contributors,
  };

  try {
    writeJSON(OUT_FILE, stats);
    writeJSON(ADS_FILE, { updatedAt, slots: ads });
    writeJSON(SPONSORS_FILE, { updatedAt, ...sponsors });
    console.log(`\n[done] wrote ${[OUT_FILE, ADS_FILE, SPONSORS_FILE].map((f) => relative(ROOT, f)).join(", ")}`);
  } catch (err) {
    console.error(`[fatal] could not write build data: ${err.message}`);
    process.exit(1);
  }
}

main().catch((err) => {
  // All metric fetches are individually guarded, so reaching here is unexpected.
  // We could not produce a file, so surface a failure exit code.
  console.error(`[fatal] unexpected error: ${err.stack || err.message}`);
  process.exit(1);
});
