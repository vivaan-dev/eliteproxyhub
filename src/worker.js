import { connect } from "cloudflare:sockets";

const STORE_KEY = "eliteproxyhub:proxy-store:v1";
const VERIFY_KEY = "eliteproxyhub:verification:v2";
const LOCK_KEY = "eliteproxyhub:refresh-lock:v1";
const RATE_PREFIX = "eliteproxyhub:rate:v1";
const SOURCE_CURSOR_KEY = "eliteproxyhub:source-cursor:v1";
const PROXYHUB_FUNCTION_URL = "https://vwmhbpgwhfwuwtattset.supabase.co/functions/v1/fetch-proxies";
const VERIFIED_TTL_MS = 1000 * 60 * 60 * 24 * 7;
const STALE_TTL_MS = 1000 * 60 * 60 * 24 * 14;
const VALIDATE_BATCH_SIZE = 12;
const VALIDATE_CONCURRENCY = 3;
const VALIDATE_TIMEOUT_MS = 3000;
const BEST_PASS_THRESHOLD = 2;
const NORMAL_PASS_THRESHOLD = 1;
const BEST_LATENCY_MS = 250;
const NORMAL_LATENCY_MS = 900;
const MAX_CANDIDATE_POOL = 76000;
const STORE_BYTE_LIMIT = 23000000;
const CARRIED_CANDIDATE_LIMIT = 12000;
const PUBLIC_SOURCE_CONCURRENCY = 4;
const PUBLIC_SOURCE_BATCH_SIZE = 9;
const SOURCE_LINE_LIMIT = 800;
const SOURCE_RANGE_BYTES = 50000;
const DEFAULT_PUBLIC_SOURCE_SCORE = 30;
const BEST_RECHECK_MS = 1000 * 60 * 60 * 2;
const NORMAL_RECHECK_MS = 1000 * 60 * 60 * 4;
const AVERAGE_RECHECK_MS = 1000 * 60 * 60 * 8;
const FAILED_RETRY_MS = 1000 * 60 * 60 * 24;
const VERIFIED_RECHECK_BATCH_LIMIT = 8;
const NEW_CANDIDATE_BATCH_LIMIT = 3;
const FAILED_RETRY_BATCH_LIMIT = 1;
const ACCESS_TOKEN_TTL_SECONDS = 60 * 60 * 6;

const VALIDATION_ENDPOINTS = [
  { name: "example", host: "example.com", port: 80, path: "/", ok: [200] },
  { name: "gstatic", host: "www.gstatic.com", port: 80, path: "/generate_204", ok: [204] },
  { name: "cloudflare", host: "www.cloudflare.com", port: 80, path: "/cdn-cgi/trace", ok: [200, 301, 302] }
];

const PROXYHUB_BATCHES = [
  { label: "ALL", type: undefined, limit: 5000 },
  { label: "HTTP", type: "HTTP", limit: 5000 },
  { label: "SOCKS4", type: "SOCKS4", limit: 5000 },
  { label: "SOCKS5", type: "SOCKS5", limit: 5000 }
];

const EXTRA_TEXT_SOURCES = [
  { type: "HTTP", sourceScore: 32, url: "https://raw.githubusercontent.com/TheSpeedX/PROXY-List/master/http.txt" },
  { type: "SOCKS4", sourceScore: 32, url: "https://raw.githubusercontent.com/TheSpeedX/PROXY-List/master/socks4.txt" },
  { type: "SOCKS5", sourceScore: 32, url: "https://raw.githubusercontent.com/TheSpeedX/PROXY-List/master/socks5.txt" },
  { type: "HTTP", sourceScore: 38, name: "TheSpeedX/SOCKS-List", url: "https://raw.githubusercontent.com/TheSpeedX/SOCKS-List/master/http.txt" },
  { type: "SOCKS4", sourceScore: 38, name: "TheSpeedX/SOCKS-List", url: "https://raw.githubusercontent.com/TheSpeedX/SOCKS-List/master/socks4.txt" },
  { type: "SOCKS5", sourceScore: 38, name: "TheSpeedX/SOCKS-List", url: "https://raw.githubusercontent.com/TheSpeedX/SOCKS-List/master/socks5.txt" },
  { type: "HTTP", sourceScore: 44, url: "https://raw.githubusercontent.com/monosans/proxy-list/main/proxies/http.txt" },
  { type: "SOCKS4", sourceScore: 44, url: "https://raw.githubusercontent.com/monosans/proxy-list/main/proxies/socks4.txt" },
  { type: "SOCKS5", sourceScore: 44, url: "https://raw.githubusercontent.com/monosans/proxy-list/main/proxies/socks5.txt" },
  { type: "HTTP", sourceScore: 30, url: "https://raw.githubusercontent.com/Zaeem20/FREE_PROXIES_LIST/master/http.txt" },
  { type: "HTTPS", sourceScore: 30, url: "https://raw.githubusercontent.com/Zaeem20/FREE_PROXIES_LIST/master/https.txt" },
  { type: "SOCKS4", sourceScore: 30, url: "https://raw.githubusercontent.com/Zaeem20/FREE_PROXIES_LIST/master/socks4.txt" },
  { type: "SOCKS5", sourceScore: 30, url: "https://raw.githubusercontent.com/Zaeem20/FREE_PROXIES_LIST/master/socks5.txt" },
  { type: "HTTP", sourceScore: 46, url: "https://raw.githubusercontent.com/vakhov/fresh-proxy-list/master/http.txt" },
  { type: "SOCKS4", sourceScore: 46, url: "https://raw.githubusercontent.com/vakhov/fresh-proxy-list/master/socks4.txt" },
  { type: "SOCKS5", sourceScore: 46, url: "https://raw.githubusercontent.com/vakhov/fresh-proxy-list/master/socks5.txt" },
  { type: "HTTP", sourceScore: 35, url: "https://raw.githubusercontent.com/ErcinDedeoglu/proxies/main/proxies/http.txt" },
  { type: "SOCKS4", sourceScore: 35, url: "https://raw.githubusercontent.com/ErcinDedeoglu/proxies/main/proxies/socks4.txt" },
  { type: "SOCKS5", sourceScore: 35, url: "https://raw.githubusercontent.com/ErcinDedeoglu/proxies/main/proxies/socks5.txt" },
  { type: "HTTP", sourceScore: 35, url: "https://raw.githubusercontent.com/ALIILAPRO/Proxy/main/http.txt" },
  { type: "SOCKS4", sourceScore: 35, url: "https://raw.githubusercontent.com/ALIILAPRO/Proxy/main/socks4.txt" },
  { type: "SOCKS5", sourceScore: 35, url: "https://raw.githubusercontent.com/ALIILAPRO/Proxy/main/socks5.txt" },
  { type: "HTTP", sourceScore: 28, url: "https://raw.githubusercontent.com/sunny9577/proxy-scraper/master/proxies.txt" },
  { type: "HTTP", sourceScore: 22, url: "https://raw.githubusercontent.com/MuRongPIG/Proxy-Master/main/http.txt" },
  { type: "SOCKS4", sourceScore: 22, url: "https://raw.githubusercontent.com/MuRongPIG/Proxy-Master/main/socks4.txt" },
  { type: "SOCKS5", sourceScore: 22, url: "https://raw.githubusercontent.com/MuRongPIG/Proxy-Master/main/socks5.txt" },
  { type: "HTTP", sourceScore: 34, url: "https://raw.githubusercontent.com/proxy4parsing/proxy-list/main/http.txt" },
  { type: "AUTO", sourceScore: 55, url: "https://raw.githubusercontent.com/jetkai/proxy-list/main/online-proxies/txt/proxies.txt" },
  { type: "HTTP", sourceScore: 55, url: "https://raw.githubusercontent.com/jetkai/proxy-list/main/online-proxies/txt/proxies-http.txt" },
  { type: "SOCKS4", sourceScore: 55, url: "https://raw.githubusercontent.com/jetkai/proxy-list/main/online-proxies/txt/proxies-socks4.txt" },
  { type: "SOCKS5", sourceScore: 55, url: "https://raw.githubusercontent.com/jetkai/proxy-list/main/online-proxies/txt/proxies-socks5.txt" },
  { type: "AUTO", sourceScore: 34, url: "https://raw.githubusercontent.com/andigwandi/free-proxy/main/proxy_list.txt" },
  { type: "AUTO", sourceScore: 30, url: "https://raw.githubusercontent.com/almroot/proxylist/master/list.txt" },
  { type: "HTTP", sourceScore: 38, url: "https://raw.githubusercontent.com/rdavydov/proxy-list/main/proxies/http.txt" },
  { type: "SOCKS4", sourceScore: 38, url: "https://raw.githubusercontent.com/rdavydov/proxy-list/main/proxies/socks4.txt" },
  { type: "SOCKS5", sourceScore: 38, url: "https://raw.githubusercontent.com/rdavydov/proxy-list/main/proxies/socks5.txt" },
  { type: "SOCKS4", sourceScore: 36, url: "https://raw.githubusercontent.com/ShiftyTR/Proxy-List/master/socks4.txt" },
  { type: "SOCKS5", sourceScore: 36, url: "https://raw.githubusercontent.com/ShiftyTR/Proxy-List/master/socks5.txt" },
  { type: "AUTO", sourceScore: 34, name: "ShiftyTR/Proxy-List", url: "https://raw.githubusercontent.com/ShiftyTR/Proxy-List/master/proxy.txt" },
  { type: "HTTP", sourceScore: 24, name: "clarketm/proxy-list", url: "https://raw.githubusercontent.com/clarketm/proxy-list/master/proxy-list-raw.txt" },
  { type: "SOCKS5", sourceScore: 34, url: "https://raw.githubusercontent.com/hookzof/socks5_list/master/proxy.txt" },
  { type: "AUTO", sourceScore: 42, url: "https://raw.githubusercontent.com/proxifly/free-proxy-list/main/proxies/all/data.txt" },
  { type: "HTTP", sourceScore: 48, name: "proxifly/free-proxy-list", url: "https://raw.githubusercontent.com/proxifly/free-proxy-list/main/proxies/protocols/http/data.txt" },
  { type: "HTTPS", sourceScore: 48, name: "proxifly/free-proxy-list", url: "https://raw.githubusercontent.com/proxifly/free-proxy-list/main/proxies/protocols/https/data.txt" },
  { type: "SOCKS4", sourceScore: 48, name: "proxifly/free-proxy-list", url: "https://raw.githubusercontent.com/proxifly/free-proxy-list/main/proxies/protocols/socks4/data.txt" },
  { type: "SOCKS5", sourceScore: 48, name: "proxifly/free-proxy-list", url: "https://raw.githubusercontent.com/proxifly/free-proxy-list/main/proxies/protocols/socks5/data.txt" },
  { type: "AUTO", sourceScore: 50, name: "iplocate/free-proxy-list", url: "https://raw.githubusercontent.com/iplocate/free-proxy-list/main/all-proxies.txt" },
  { type: "HTTP", sourceScore: 50, name: "iplocate/free-proxy-list", url: "https://raw.githubusercontent.com/iplocate/free-proxy-list/main/protocols/http.txt" },
  { type: "HTTPS", sourceScore: 50, name: "iplocate/free-proxy-list", url: "https://raw.githubusercontent.com/iplocate/free-proxy-list/main/protocols/https.txt" },
  { type: "SOCKS4", sourceScore: 50, name: "iplocate/free-proxy-list", url: "https://raw.githubusercontent.com/iplocate/free-proxy-list/main/protocols/socks4.txt" },
  { type: "SOCKS5", sourceScore: 50, name: "iplocate/free-proxy-list", url: "https://raw.githubusercontent.com/iplocate/free-proxy-list/main/protocols/socks5.txt" },
  { type: "HTTPS", sourceScore: 39, name: "r00tee/Proxy-List", url: "https://raw.githubusercontent.com/r00tee/Proxy-List/main/Https.txt" },
  { type: "SOCKS4", sourceScore: 39, name: "r00tee/Proxy-List", url: "https://raw.githubusercontent.com/r00tee/Proxy-List/main/Socks4.txt" },
  { type: "SOCKS5", sourceScore: 39, name: "r00tee/Proxy-List", url: "https://raw.githubusercontent.com/r00tee/Proxy-List/main/Socks5.txt" },
  { type: "HTTP", sourceScore: 42, name: "fyvri/fresh-proxy-list", lineLimit: 600, rangeBytes: 42000, url: "https://raw.githubusercontent.com/fyvri/fresh-proxy-list/archive/storage/classic/http.txt" },
  { type: "HTTPS", sourceScore: 42, name: "fyvri/fresh-proxy-list", lineLimit: 600, rangeBytes: 42000, url: "https://raw.githubusercontent.com/fyvri/fresh-proxy-list/archive/storage/classic/https.txt" },
  { type: "SOCKS4", sourceScore: 42, name: "fyvri/fresh-proxy-list", lineLimit: 600, rangeBytes: 42000, url: "https://raw.githubusercontent.com/fyvri/fresh-proxy-list/archive/storage/classic/socks4.txt" },
  { type: "SOCKS5", sourceScore: 42, name: "fyvri/fresh-proxy-list", lineLimit: 600, rangeBytes: 42000, url: "https://raw.githubusercontent.com/fyvri/fresh-proxy-list/archive/storage/classic/socks5.txt" },
  { type: "AUTO", sourceScore: 48, name: "dpangestuw/Free-Proxy", url: "https://raw.githubusercontent.com/dpangestuw/Free-Proxy/refs/heads/main/All_proxies.txt" },
  { type: "HTTP", sourceScore: 48, name: "dpangestuw/Free-Proxy", url: "https://raw.githubusercontent.com/dpangestuw/Free-Proxy/refs/heads/main/http_proxies.txt" },
  { type: "SOCKS4", sourceScore: 48, name: "dpangestuw/Free-Proxy", url: "https://raw.githubusercontent.com/dpangestuw/Free-Proxy/refs/heads/main/socks4_proxies.txt" },
  { type: "SOCKS5", sourceScore: 48, name: "dpangestuw/Free-Proxy", url: "https://raw.githubusercontent.com/dpangestuw/Free-Proxy/refs/heads/main/socks5_proxies.txt" },
  { type: "HTTP", sourceScore: 37, name: "ProxyScraper/ProxyScraper", url: "https://raw.githubusercontent.com/ProxyScraper/ProxyScraper/main/http.txt" },
  { type: "SOCKS4", sourceScore: 37, name: "ProxyScraper/ProxyScraper", url: "https://raw.githubusercontent.com/ProxyScraper/ProxyScraper/main/socks4.txt" },
  { type: "SOCKS5", sourceScore: 37, name: "ProxyScraper/ProxyScraper", url: "https://raw.githubusercontent.com/ProxyScraper/ProxyScraper/main/socks5.txt" },
  { type: "HTTPS", sourceScore: 31, name: "roosterkid/openproxylist", url: "https://raw.githubusercontent.com/roosterkid/openproxylist/main/HTTPS_RAW.txt" },
  { type: "SOCKS4", sourceScore: 31, name: "roosterkid/openproxylist", url: "https://raw.githubusercontent.com/roosterkid/openproxylist/main/SOCKS4_RAW.txt" },
  { type: "SOCKS5", sourceScore: 31, name: "roosterkid/openproxylist", url: "https://raw.githubusercontent.com/roosterkid/openproxylist/main/SOCKS5_RAW.txt" },
  { type: "HTTP", sourceScore: 33, name: "gfpcom/free-proxy-list", lineLimit: 600, rangeBytes: 42000, url: "https://raw.githubusercontent.com/wiki/gfpcom/free-proxy-list/lists/http.txt" },
  { type: "HTTPS", sourceScore: 33, name: "gfpcom/free-proxy-list", lineLimit: 600, rangeBytes: 42000, url: "https://raw.githubusercontent.com/wiki/gfpcom/free-proxy-list/lists/https.txt" },
  { type: "SOCKS4", sourceScore: 33, name: "gfpcom/free-proxy-list", lineLimit: 600, rangeBytes: 42000, url: "https://raw.githubusercontent.com/wiki/gfpcom/free-proxy-list/lists/socks4.txt" },
  { type: "SOCKS5", sourceScore: 33, name: "gfpcom/free-proxy-list", lineLimit: 600, rangeBytes: 42000, url: "https://raw.githubusercontent.com/wiki/gfpcom/free-proxy-list/lists/socks5.txt" },
  { type: "HTTP", sourceScore: 26, name: "openproxylist.xyz", lineLimit: 300, url: "https://api.openproxylist.xyz/http.txt" },
  { type: "HTTPS", sourceScore: 26, name: "openproxylist.xyz", lineLimit: 300, url: "https://api.openproxylist.xyz/https.txt" },
  { type: "SOCKS4", sourceScore: 26, name: "openproxylist.xyz", lineLimit: 300, url: "https://api.openproxylist.xyz/socks4.txt" },
  { type: "SOCKS5", sourceScore: 26, name: "openproxylist.xyz", lineLimit: 300, url: "https://api.openproxylist.xyz/socks5.txt" },
  { type: "HTTP", sourceScore: 34, url: "https://api.proxyscrape.com/v2/?request=displayproxies&protocol=http&timeout=10000&country=all&ssl=all&anonymity=all" },
  { type: "SOCKS4", sourceScore: 34, url: "https://api.proxyscrape.com/v2/?request=displayproxies&protocol=socks4&timeout=10000&country=all" },
  { type: "SOCKS5", sourceScore: 34, url: "https://api.proxyscrape.com/v2/?request=displayproxies&protocol=socks5&timeout=10000&country=all" }
];

const CORE_PUBLIC_SOURCE_NAMES = new Set([
  "proxifly/free-proxy-list",
  "ProxyScrape API"
]);

const CATEGORY_META = {
  best: {
    label: "Best",
    hint: "Verified recently and fast enough for priority use",
    color: "good"
  },
  normal: {
    label: "Normal",
    hint: "Verified recently and usable",
    color: "blue"
  },
  average: {
    label: "Average",
    hint: "Verified but slower or lower confidence than Normal",
    color: "warn"
  },
  pending: {
    label: "Testing Queue",
    hint: "Collected candidates waiting for live verification",
    color: "muted"
  },
  worst: {
    label: "Worst",
    hint: "Failed verification or no longer trusted",
    color: "bad"
  }
};

const SECURITY_HEADERS = {
  "Content-Security-Policy": [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "media-src 'self' https://skybotsdeveloper.github.io",
    "connect-src 'self'",
    "frame-src https://challenges.cloudflare.com",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'"
  ].join("; "),
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Resource-Policy": "same-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "X-Robots-Tag": "noarchive, nosnippet"
};

function withSecurityHeaders(headers = {}) {
  const out = new Headers(headers);
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) out.set(key, value);
  return out;
}

function htmlResponse(body, init = {}) {
  const headers = withSecurityHeaders(init.headers);
  headers.set("Content-Type", "text/html; charset=UTF-8");
  headers.set("Cache-Control", "no-store");
  return new Response(body, { ...init, headers });
}

function jsonResponse(value, init = {}) {
  const headers = withSecurityHeaders(init.headers);
  headers.set("Content-Type", "application/json; charset=UTF-8");
  headers.set("Cache-Control", init.cacheControl || "no-store");
  return new Response(JSON.stringify(value), { ...init, headers });
}

function textResponse(value, init = {}) {
  const headers = withSecurityHeaders(init.headers);
  headers.set("Content-Type", init.contentType || "text/plain; charset=UTF-8");
  headers.set("Cache-Control", "no-store");
  return new Response(value, { ...init, headers });
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function numeric(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function normalizeType(type) {
  const value = String(type || "HTTP").toUpperCase();
  if (value.includes("SOCKS5")) return "SOCKS5";
  if (value.includes("SOCKS4")) return "SOCKS4";
  if (value.includes("HTTPS") || value.includes("CONNECT")) return "HTTPS";
  return "HTTP";
}

function normalizeHostPort(line) {
  const trimmed = String(line || "").trim();
  if (!trimmed || trimmed.startsWith("#")) return null;
  const withoutProtocol = trimmed.replace(/^(https?|socks4a?|socks5h?):\/\//i, "");
  const match = withoutProtocol.match(/^(\d{1,3}(?:\.\d{1,3}){3}):(\d{2,5})$/);
  if (!match) return null;
  const octets = match[1].split(".").map(Number);
  const port = Number(match[2]);
  if (octets.some((part) => part < 0 || part > 255) || port < 1 || port > 65535) return null;
  if (
    octets[0] === 0 ||
    octets[0] === 10 ||
    octets[0] === 127 ||
    octets[0] >= 224 ||
    (octets[0] === 100 && octets[1] >= 64 && octets[1] <= 127) ||
    (octets[0] === 169 && octets[1] === 254) ||
    (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31) ||
    (octets[0] === 192 && octets[1] === 168)
  ) return null;
  return { ip: octets.join("."), port };
}

function typeFromLine(line, fallback = "HTTP") {
  const value = String(line || "").trim().toLowerCase();
  if (value.startsWith("socks5://") || value.startsWith("socks5h://")) return "SOCKS5";
  if (value.startsWith("socks4://") || value.startsWith("socks4a://")) return "SOCKS4";
  if (value.startsWith("https://")) return "HTTPS";
  if (value.startsWith("http://")) return "HTTP";
  return normalizeType(fallback);
}

function verificationKey(proxy) {
  return `${normalizeType(proxy.type)}|${proxy.ip}|${proxy.port}`;
}

function normalizeProxy(raw, fallbackType = "HTTP", source = "unknown") {
  const ip = String(raw.ip || raw.host || "").trim();
  const port = numeric(raw.port, 0);
  if (!ip || !port) return null;
  const parsed = normalizeHostPort(`${ip}:${port}`);
  if (!parsed) return null;
  const type = normalizeType(raw.type || raw.protocol || fallbackType);
  const responseTime = numeric(raw.responseTime ?? raw.latency ?? raw.ping, 9999);
  const qualityScore = numeric(raw.qualityScore ?? raw.score, 0);
  const status = String(raw.status || "Untested");
  const anonymity = String(raw.anonymity || "Unknown");
  const proxy = {
    id: `${type.toLowerCase()}-${parsed.ip}-${parsed.port}`,
    type,
    ip: parsed.ip,
    port: parsed.port,
    country: String(raw.country || "Unknown"),
    countryCode: String(raw.countryCode || "XX").toUpperCase().slice(0, 2),
    responseTime,
    anonymity,
    status,
    protocol: type,
    qualityScore,
    source,
    sourceName: String(raw.sourceName || source),
    display: `${type.toLowerCase()}://${parsed.ip}:${parsed.port}`
  };
  proxy.score = scoreProxy(proxy);
  proxy.category = categoryForProxy(proxy);
  return proxy;
}

function scoreProxy(proxy) {
  const status = String(proxy.status || "").toLowerCase();
  const anonymity = String(proxy.anonymity || "").toLowerCase();
  const quality = clamp(numeric(proxy.qualityScore, 0), 0, 100);
  const latency = numeric(proxy.responseTime, 9999);
  let score = quality * 0.52;

  if (status === "online") score += 25;
  else if (status === "offline") score -= 28;
  else score += 4;

  if (latency <= 250) score += 22;
  else if (latency <= 500) score += 18;
  else if (latency <= 900) score += 13;
  else if (latency <= 1500) score += 8;
  else if (latency <= 2500) score += 3;
  else score -= 12;

  if (anonymity.includes("elite")) score += 10;
  else if (anonymity.includes("anonymous")) score += 6;
  else if (anonymity.includes("transparent")) score -= 4;

  if (proxy.source === "proxyhub") score += 8;
  return Math.round(clamp(score, 0, 100));
}

function categoryForProxy(proxy) {
  if (proxy.verification?.fresh && proxy.verification.passedCount >= BEST_PASS_THRESHOLD) return "best";
  if (proxy.verification?.fresh && proxy.verification.passedCount >= NORMAL_PASS_THRESHOLD) {
    const latency = numeric(proxy.responseTime, 9999);
    if (latency <= BEST_LATENCY_MS) return "best";
    if (latency <= NORMAL_LATENCY_MS) return "normal";
    return "average";
  }
  if (proxy.verification?.stale && proxy.verification.passedCount >= 1) return "average";
  if (!proxy.verification) return "pending";
  return "worst";
}

function betterProxy(a, b) {
  if (!a) return b;
  if (b.score !== a.score) return b.score > a.score ? b : a;
  if (b.responseTime !== a.responseTime) return b.responseTime < a.responseTime ? b : a;
  return a;
}

function summarize(proxies) {
  const counts = {
    total: proxies.length,
    best: 0,
    normal: 0,
    average: 0,
    pending: 0,
    worst: 0,
    http: 0,
    https: 0,
    socks4: 0,
    socks5: 0,
    online: 0,
    verified: 0,
    staleVerified: 0,
    pendingCandidates: 0,
    failed: 0,
    proxyhub: 0,
    publicSources: 0
  };
  for (const proxy of proxies) {
    counts[proxy.category] += 1;
    if (proxy.type === "HTTP") counts.http += 1;
    if (proxy.type === "HTTPS") counts.https += 1;
    if (proxy.type === "SOCKS4") counts.socks4 += 1;
    if (proxy.type === "SOCKS5") counts.socks5 += 1;
    if (proxy.status === "Online" || proxy.status === "Verified") counts.online += 1;
    if (proxy.verification?.fresh && proxy.verification.passedCount > 0) counts.verified += 1;
    if (proxy.verification?.stale) counts.staleVerified += 1;
    if (proxy.status === "Pending") counts.pendingCandidates += 1;
    if (proxy.status === "Failed") counts.failed += 1;
    if (proxy.source === "proxyhub") counts.proxyhub += 1;
    else counts.publicSources += 1;
  }
  return counts;
}

function emptyStore() {
  return {
    version: 1,
    brand: "EliteProxyHub",
    updatedAt: null,
    refreshReason: "empty",
    candidatePool: 0,
    sourceFeedCount: PROXYHUB_BATCHES.length + EXTRA_TEXT_SOURCES.length,
    validation: { checked: 0, passed: 0, strict: 0, selected: { verifiedRecheck: 0, newCandidate: 0, failedRetry: 0, fallback: 0 } },
    validationEndpoints: VALIDATION_ENDPOINTS.map(({ name, host, path }) => ({ name, url: `http://${host}${path}` })),
    counts: summarize([]),
    categories: CATEGORY_META,
    proxies: [],
    errors: []
  };
}

function jsonByteLength(value) {
  return new TextEncoder().encode(value).byteLength;
}

function serializeStoreWithinLimit(store, maxBytes = STORE_BYTE_LIMIT) {
  let body = JSON.stringify(store);
  let bytes = jsonByteLength(body);
  if (bytes <= maxBytes) return body;

  const original = store.proxies.length;
  const baseErrors = store.errors || [];
  let nextSize = Math.max(1, Math.floor(original * (maxBytes / bytes) * 0.96));
  while (store.proxies.length > nextSize) {
    store.proxies = store.proxies.slice(0, nextSize);
    store.candidatePool = store.proxies.length;
    store.counts = summarize(store.proxies);
    store.errors = [
      `Store trimmed from ${original} to ${store.proxies.length} proxies to stay within KV size limits.`,
      ...baseErrors
    ].slice(0, 20);
    body = JSON.stringify(store);
    bytes = jsonByteLength(body);
    if (bytes <= maxBytes) return body;
    nextSize = Math.max(1, Math.floor(store.proxies.length * 0.9));
  }
  return body;
}

async function fetchProxyHub(env, errors) {
  const key = env.PROXYHUB_ANON_KEY;
  if (!key) {
    errors.push("ProxyHub anon key is not configured.");
    return [];
  }

  const out = [];
  for (const batch of PROXYHUB_BATCHES) {
    try {
      const body = { limit: batch.limit };
      if (batch.type) body.type = batch.type;
      const response = await fetch(PROXYHUB_FUNCTION_URL, {
        method: "POST",
        headers: {
          "apikey": key,
          "Authorization": `Bearer ${key}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(body)
      });
      if (!response.ok) {
        errors.push(`ProxyHub ${batch.label}: HTTP ${response.status}`);
        continue;
      }
      const data = await response.json();
      if (!data.success || !Array.isArray(data.proxies)) {
        errors.push(`ProxyHub ${batch.label}: invalid payload`);
        continue;
      }
      for (const raw of data.proxies) {
        const proxy = normalizeProxy(raw, batch.type || raw.type, "proxyhub");
        if (proxy) out.push(proxy);
      }
    } catch (error) {
      errors.push(`ProxyHub ${batch.label}: ${error.message}`);
    }
  }
  return out;
}

function sourceNameFromUrl(url) {
  try {
    const parsed = new URL(url);
    if (parsed.hostname === "raw.githubusercontent.com") {
      const [, owner, repo] = parsed.pathname.split("/");
      if (owner && repo) return `${owner}/${repo}`;
    }
    if (parsed.hostname.includes("proxyscrape.com")) return "ProxyScrape API";
    return parsed.hostname.replace(/^www\./, "");
  } catch {
    return "public feed";
  }
}

function publicSourceName(source) {
  return source.name || sourceNameFromUrl(source.url);
}

async function selectPublicSources(env) {
  const core = [];
  const rotating = [];
  for (const source of EXTRA_TEXT_SOURCES) {
    if (CORE_PUBLIC_SOURCE_NAMES.has(publicSourceName(source))) core.push(source);
    else rotating.push(source);
  }
  const windowSize = Math.max(1, PUBLIC_SOURCE_BATCH_SIZE - core.length);
  const bucketCount = Math.max(1, Math.ceil(rotating.length / windowSize));
  let cursor = numeric(await env.ELITE_PROXY_KV.get(SOURCE_CURSOR_KEY), NaN);
  if (!Number.isFinite(cursor)) cursor = Math.floor(Date.now() / (15 * 60 * 1000));
  const bucket = cursor % bucketCount;
  await env.ELITE_PROXY_KV.put(SOURCE_CURSOR_KEY, String(cursor + 1), { expirationTtl: 60 * 60 * 24 * 30 });
  const start = bucket * windowSize;
  const batch = rotating.slice(start, start + windowSize);
  if (batch.length < windowSize && rotating.length > batch.length) {
    batch.push(...rotating.slice(0, windowSize - batch.length));
  }
  return [...core, ...batch];
}

function sourceHeaders(source, withRange = true) {
  const headers = { "User-Agent": "EliteProxyHub/1.0" };
  if (withRange && /raw\.githubusercontent\.com|cdn\.jsdelivr\.net/.test(source.url)) {
    headers.Range = `bytes=0-${numeric(source.rangeBytes, SOURCE_RANGE_BYTES)}`;
  }
  return headers;
}

function firstLines(text, limit) {
  const lines = [];
  let start = 0;
  for (let index = 0; index <= text.length && lines.length < limit; index += 1) {
    if (index === text.length || text.charCodeAt(index) === 10) {
      const line = text.slice(start, index).trim();
      if (line) lines.push(line);
      start = index + 1;
    }
  }
  return lines;
}

async function fetchPublicSources(env, errors) {
  const out = [];
  await runLimited(await selectPublicSources(env), PUBLIC_SOURCE_CONCURRENCY, async (source) => {
    try {
      let response = await fetch(source.url, {
        headers: sourceHeaders(source),
        cf: { cacheTtl: 600, cacheEverything: true }
      });
      if (response.status === 416) {
        response = await fetch(source.url, {
          headers: sourceHeaders(source, false),
          cf: { cacheTtl: 600, cacheEverything: true }
        });
      }
      if (!response.ok) {
        errors.push(`${source.url}: HTTP ${response.status}`);
        return;
      }
      const text = await response.text();
      const sourceName = publicSourceName(source);
      for (const line of firstLines(text, numeric(source.lineLimit, SOURCE_LINE_LIMIT))) {
        const parsed = normalizeHostPort(line);
        if (!parsed) continue;
        const sourceType = source.type === "AUTO" ? typeFromLine(line, "HTTP") : source.type;
        const proxy = normalizeProxy({
          type: sourceType,
          ip: parsed.ip,
          port: parsed.port,
          responseTime: 9999,
          status: "Untested",
          anonymity: "Unknown",
          qualityScore: numeric(source.sourceScore, DEFAULT_PUBLIC_SOURCE_SCORE),
          sourceName
        }, sourceType, "public");
        if (proxy) out.push(proxy);
      }
    } catch (error) {
      errors.push(`${source.url}: ${error.message}`);
    }
  });
  return out;
}

function mergeProxyLists(lists) {
  const map = new Map();
  for (const proxy of lists.flat()) {
    const key = `${proxy.type}|${proxy.ip}|${proxy.port}`;
    map.set(key, betterProxy(map.get(key), proxy));
  }
  return [...map.values()]
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (a.responseTime !== b.responseTime) return a.responseTime - b.responseTime;
      return a.display.localeCompare(b.display);
    })
    .slice(0, MAX_CANDIDATE_POOL);
}

async function loadVerification(env) {
  const data = await env.ELITE_PROXY_KV.get(VERIFY_KEY, "json");
  const records = Array.isArray(data?.records) ? data.records : Array.isArray(data) ? data : [];
  return new Map(records.map((record) => [record.key, record]));
}

async function saveVerification(env, map) {
  const passed = [];
  const failed = [];
  for (const record of map.values()) {
    if (numeric(record?.passedCount, 0) > 0 && verificationAge(record) <= STALE_TTL_MS) passed.push(record);
    else failed.push(record);
  }
  const records = passed.slice(0, 32000).concat(failed.slice(0, 13000));
  await env.ELITE_PROXY_KV.put(VERIFY_KEY, JSON.stringify({
    version: 2,
    updatedAt: new Date().toISOString(),
    records
  }), { expirationTtl: 60 * 60 * 24 * 14 });
}

function verificationAge(record) {
  return Date.now() - Date.parse(record?.verifiedAt || record?.lastCheckedAt || 0);
}

function verificationLastChecked(record) {
  return Date.parse(record?.lastCheckedAt || record?.verifiedAt || 0) || 0;
}

function recheckInterval(record) {
  const passedCount = numeric(record?.passedCount, 0);
  if (passedCount >= BEST_PASS_THRESHOLD) return BEST_RECHECK_MS;
  if (passedCount >= NORMAL_PASS_THRESHOLD) return NORMAL_RECHECK_MS;
  if (passedCount > 0) return AVERAGE_RECHECK_MS;
  return FAILED_RETRY_MS;
}

function applyVerification(candidate, record) {
  const proxy = { ...candidate };
  const passedCount = numeric(record?.passedCount, 0);
  const fresh = passedCount > 0 && verificationAge(record) <= VERIFIED_TTL_MS;
  const stale = passedCount > 0 && !fresh && verificationAge(record) <= STALE_TTL_MS;
  proxy.verification = {
    fresh,
    stale,
    passedCount,
    checkedAt: record?.lastCheckedAt || null,
    verifiedAt: record?.verifiedAt || null,
    endpoints: record?.passedEndpoints || [],
    failedEndpoints: record?.failedEndpoints || []
  };

  if (fresh) {
    proxy.status = "Verified";
    proxy.responseTime = numeric(record.averageMs, proxy.responseTime);
    proxy.score = clamp(58 + passedCount * 12 + Math.max(0, 20 - Math.floor(proxy.responseTime / 250)), 0, 100);
    proxy.category = categoryForProxy(proxy);
    return proxy;
  }

  if (stale) {
    proxy.status = "Recently Verified";
    proxy.responseTime = numeric(record.averageMs, proxy.responseTime);
    proxy.score = clamp(38 + passedCount * 10, 0, 62);
    proxy.category = categoryForProxy(proxy);
    return proxy;
  }

  proxy.status = record ? "Failed" : "Pending";
  proxy.score = record ? 12 : 20;
  proxy.category = record ? "worst" : "pending";
  return proxy;
}

function buildStoreFromCandidates(env, candidates, verificationMap, reason, startedAt, errors, validation) {
  const proxies = candidates
    .map((proxy) => applyVerification(proxy, verificationMap.get(verificationKey(proxy))))
    .sort((a, b) => {
      const categoryRank = { best: 0, normal: 1, average: 2, pending: 3, worst: 4 };
      if (categoryRank[a.category] !== categoryRank[b.category]) return categoryRank[a.category] - categoryRank[b.category];
      if (b.score !== a.score) return b.score - a.score;
      if (a.responseTime !== b.responseTime) return a.responseTime - b.responseTime;
      return a.display.localeCompare(b.display);
    });

  return {
    version: 2,
    brand: env.BRAND_NAME || "EliteProxyHub",
    updatedAt: new Date().toISOString(),
    refreshReason: reason,
    refreshMs: Date.now() - startedAt,
    candidatePool: candidates.length,
    sourceFeedCount: PROXYHUB_BATCHES.length + EXTRA_TEXT_SOURCES.length,
    validation,
    validationEndpoints: VALIDATION_ENDPOINTS.map(({ name, host, path }) => ({ name, url: `http://${host}${path}` })),
    counts: summarize(proxies),
    categories: CATEGORY_META,
    proxies,
    errors: errors.slice(0, 20)
  };
}

function candidateFromVerification(record) {
  if (!record || numeric(record.passedCount, 0) <= 0 || verificationAge(record) > STALE_TTL_MS) return null;
  return normalizeProxy({
    type: record.type,
    ip: record.ip,
    port: record.port,
    responseTime: numeric(record.averageMs, 9999),
    status: "Online",
    anonymity: "Verified",
    qualityScore: record.passedCount >= BEST_PASS_THRESHOLD ? 100 : 78
  }, record.type, "verified-import");
}

function includeVerifiedCandidates(candidates, verificationMap) {
  const map = new Map(candidates.map((proxy) => [verificationKey(proxy), proxy]));
  for (const record of verificationMap.values()) {
    if (map.has(record.key)) continue;
    const proxy = candidateFromVerification(record);
    if (proxy) map.set(record.key, proxy);
  }
  return [...map.values()];
}

function candidatesFromStore(store) {
  if (!Array.isArray(store?.proxies)) return [];
  return store.proxies.slice(0, CARRIED_CANDIDATE_LIMIT).map((proxy) => normalizeProxy({
    type: proxy.type,
    ip: proxy.ip,
    port: proxy.port,
    responseTime: numeric(proxy.responseTime, 9999),
    status: "Untested",
    anonymity: proxy.anonymity || "Unknown",
    qualityScore: clamp(numeric(proxy.score, DEFAULT_PUBLIC_SOURCE_SCORE), 15, 86),
    sourceName: proxy.sourceName || proxy.source
  }, proxy.type, proxy.source || "public")).filter(Boolean);
}

function timeout(ms, message = "timeout") {
  return new Promise((_, reject) => setTimeout(() => reject(new Error(message)), ms));
}

async function readMinimum(reader, minimum, timeoutMs) {
  const chunks = [];
  let length = 0;
  while (length < minimum) {
    const result = await Promise.race([reader.read(), timeout(timeoutMs)]);
    if (result.done) break;
    chunks.push(result.value);
    length += result.value.byteLength;
  }
  const out = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

function httpStatus(bytes) {
  const text = new TextDecoder().decode(bytes);
  return httpStatusText(text);
}

function httpStatusText(text) {
  const match = text.match(/^HTTP\/\d(?:\.\d)?\s+(\d{3})/i);
  return match ? Number(match[1]) : 0;
}

async function readHttpHeaderText(reader, timeoutMs, maxBytes = 8192) {
  const decoder = new TextDecoder();
  let text = "";
  while (!text.includes("\r\n\r\n") && text.length < maxBytes) {
    const result = await Promise.race([reader.read(), timeout(timeoutMs)]);
    if (result.done) break;
    text += decoder.decode(result.value, { stream: true });
  }
  text += decoder.decode();
  return text;
}

function endpointOk(code, endpoint) {
  return endpoint.ok?.includes(code) || (code >= 200 && code < 400);
}

function openSocket(proxy) {
  return connect({ hostname: proxy.ip, port: proxy.port });
}

async function testHttpProxy(proxy, endpoint) {
  const started = Date.now();
  const socket = openSocket(proxy);
  const writer = socket.writable.getWriter();
  const reader = socket.readable.getReader();
  try {
    const request = [
      `GET http://${endpoint.host}${endpoint.path} HTTP/1.1`,
      `Host: ${endpoint.host}`,
      "User-Agent: EliteProxyHubValidator/1.0",
      "Accept: */*",
      "Connection: close",
      "",
      ""
    ].join("\r\n");
    await writer.write(new TextEncoder().encode(request));
    const bytes = await readMinimum(reader, 12, VALIDATE_TIMEOUT_MS);
    const code = httpStatus(bytes);
    return { name: endpoint.name, ok: endpointOk(code, endpoint), code, ms: Date.now() - started };
  } finally {
    try { writer.releaseLock(); } catch {}
    try { reader.releaseLock(); } catch {}
    try { socket.close(); } catch {}
  }
}

async function testHttpsProxy(proxy, endpoint) {
  const started = Date.now();
  const socket = openSocket(proxy);
  const writer = socket.writable.getWriter();
  const reader = socket.readable.getReader();
  const encoder = new TextEncoder();
  try {
    const connectRequest = [
      `CONNECT ${endpoint.host}:${endpoint.port} HTTP/1.1`,
      `Host: ${endpoint.host}:${endpoint.port}`,
      "User-Agent: EliteProxyHubValidator/1.0",
      "Proxy-Connection: keep-alive",
      "",
      ""
    ].join("\r\n");
    await writer.write(encoder.encode(connectRequest));
    const tunnelHeader = await readHttpHeaderText(reader, VALIDATE_TIMEOUT_MS);
    const tunnelCode = httpStatusText(tunnelHeader);
    if (tunnelCode < 200 || tunnelCode >= 300) {
      return { name: endpoint.name, ok: false, code: tunnelCode, ms: Date.now() - started };
    }

    await writer.write(encoder.encode([
      `GET ${endpoint.path} HTTP/1.1`,
      `Host: ${endpoint.host}`,
      "User-Agent: EliteProxyHubValidator/1.0",
      "Accept: */*",
      "Connection: close",
      "",
      ""
    ].join("\r\n")));
    const bytes = await readMinimum(reader, 12, VALIDATE_TIMEOUT_MS);
    const code = httpStatus(bytes);
    return { name: endpoint.name, ok: endpointOk(code, endpoint), code, ms: Date.now() - started };
  } finally {
    try { writer.releaseLock(); } catch {}
    try { reader.releaseLock(); } catch {}
    try { socket.close(); } catch {}
  }
}

async function testSocks5Proxy(proxy, endpoint) {
  const started = Date.now();
  const socket = openSocket(proxy);
  const writer = socket.writable.getWriter();
  const reader = socket.readable.getReader();
  const encoder = new TextEncoder();
  try {
    await writer.write(new Uint8Array([0x05, 0x01, 0x00]));
    const hello = await readMinimum(reader, 2, VALIDATE_TIMEOUT_MS);
    if (hello[0] !== 0x05 || hello[1] !== 0x00) return { name: endpoint.name, ok: false, code: 0, ms: Date.now() - started };

    const host = encoder.encode(endpoint.host);
    const request = new Uint8Array(7 + host.length);
    request.set([0x05, 0x01, 0x00, 0x03, host.length], 0);
    request.set(host, 5);
    request[5 + host.length] = endpoint.port >> 8;
    request[6 + host.length] = endpoint.port & 0xff;
    await writer.write(request);
    const reply = await readMinimum(reader, 5, VALIDATE_TIMEOUT_MS);
    if (reply[0] !== 0x05 || reply[1] !== 0x00) return { name: endpoint.name, ok: false, code: 0, ms: Date.now() - started };

    await writer.write(encoder.encode([
      `GET ${endpoint.path} HTTP/1.1`,
      `Host: ${endpoint.host}`,
      "User-Agent: EliteProxyHubValidator/1.0",
      "Accept: */*",
      "Connection: close",
      "",
      ""
    ].join("\r\n")));
    const bytes = await readMinimum(reader, 12, VALIDATE_TIMEOUT_MS);
    const code = httpStatus(bytes);
    return { name: endpoint.name, ok: endpointOk(code, endpoint), code, ms: Date.now() - started };
  } finally {
    try { writer.releaseLock(); } catch {}
    try { reader.releaseLock(); } catch {}
    try { socket.close(); } catch {}
  }
}

async function testSocks4Proxy(proxy, endpoint) {
  const started = Date.now();
  const socket = openSocket(proxy);
  const writer = socket.writable.getWriter();
  const reader = socket.readable.getReader();
  const encoder = new TextEncoder();
  try {
    const host = encoder.encode(endpoint.host);
    const request = new Uint8Array(10 + host.length);
    request.set([0x04, 0x01, endpoint.port >> 8, endpoint.port & 0xff, 0x00, 0x00, 0x00, 0x01, 0x00], 0);
    request.set(host, 9);
    request[9 + host.length] = 0x00;
    await writer.write(request);
    const reply = await readMinimum(reader, 8, VALIDATE_TIMEOUT_MS);
    if (reply[1] !== 0x5a) return { name: endpoint.name, ok: false, code: 0, ms: Date.now() - started };

    await writer.write(encoder.encode([
      `GET ${endpoint.path} HTTP/1.1`,
      `Host: ${endpoint.host}`,
      "User-Agent: EliteProxyHubValidator/1.0",
      "Accept: */*",
      "Connection: close",
      "",
      ""
    ].join("\r\n")));
    const bytes = await readMinimum(reader, 12, VALIDATE_TIMEOUT_MS);
    const code = httpStatus(bytes);
    return { name: endpoint.name, ok: endpointOk(code, endpoint), code, ms: Date.now() - started };
  } finally {
    try { writer.releaseLock(); } catch {}
    try { reader.releaseLock(); } catch {}
    try { socket.close(); } catch {}
  }
}

async function testProxyEndpoint(proxy, endpoint) {
  try {
    const result = await Promise.race([
      proxy.type === "SOCKS5" ? testSocks5Proxy(proxy, endpoint) :
        proxy.type === "SOCKS4" ? testSocks4Proxy(proxy, endpoint) :
          proxy.type === "HTTPS" ? testHttpsProxy(proxy, endpoint) :
            testHttpProxy(proxy, endpoint),
      timeout(VALIDATE_TIMEOUT_MS + 900)
    ]);
    return result;
  } catch (error) {
    return { name: endpoint.name, ok: false, code: 0, ms: VALIDATE_TIMEOUT_MS, error: error.message };
  }
}

async function validateProxy(proxy) {
  const results = [];
  for (const endpoint of VALIDATION_ENDPOINTS) {
    results.push(await testProxyEndpoint(proxy, endpoint));
  }
  const passed = results.filter((result) => result.ok);
  const now = new Date().toISOString();
  return {
    key: verificationKey(proxy),
    type: proxy.type,
    ip: proxy.ip,
    port: proxy.port,
    display: proxy.display,
    lastCheckedAt: now,
    verifiedAt: passed.length > 0 ? now : null,
    passedCount: passed.length,
    passedEndpoints: passed.map((result) => result.name),
    failedEndpoints: results.filter((result) => !result.ok).map((result) => result.name),
    averageMs: passed.length ? Math.round(passed.reduce((sum, result) => sum + result.ms, 0) / passed.length) : 9999,
    results
  };
}

async function runLimited(items, concurrency, worker) {
  const results = [];
  let index = 0;
  async function next() {
    while (index < items.length) {
      const current = index++;
      results[current] = await worker(items[current], current);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, next));
  return results;
}

function sortForVerification(a, b) {
  if (b.passedCount !== a.passedCount) return b.passedCount - a.passedCount;
  if (a.lastChecked !== b.lastChecked) return a.lastChecked - b.lastChecked;
  if (b.proxy.score !== a.proxy.score) return b.proxy.score - a.proxy.score;
  return a.proxy.display.localeCompare(b.proxy.display);
}

function sortNewCandidates(a, b) {
  if (b.proxy.score !== a.proxy.score) return b.proxy.score - a.proxy.score;
  if (a.proxy.responseTime !== b.proxy.responseTime) return a.proxy.responseTime - b.proxy.responseTime;
  return a.proxy.display.localeCompare(b.proxy.display);
}

function selectValidationBatch(candidates, verificationMap) {
  const now = Date.now();
  const verifiedDue = [];
  const newCandidates = [];
  const failedRetry = [];
  const fallback = [];
  const selected = [];
  const selectedKeys = new Set();

  for (const proxy of candidates) {
    const record = verificationMap.get(verificationKey(proxy));
    const lastChecked = verificationLastChecked(record);
    const passedCount = numeric(record?.passedCount, 0);
    const entry = { proxy, record, lastChecked, passedCount };

    if (!record) {
      newCandidates.push(entry);
    } else if (passedCount > 0 && now - lastChecked >= recheckInterval(record)) {
      verifiedDue.push(entry);
    } else if (passedCount <= 0 && now - lastChecked >= FAILED_RETRY_MS) {
      failedRetry.push(entry);
    } else {
      fallback.push(entry);
    }
  }

  verifiedDue.sort(sortForVerification);
  newCandidates.sort(sortNewCandidates);
  failedRetry.sort(sortForVerification);
  fallback.sort(sortForVerification);

  function take(list, limit, bucket) {
    let taken = 0;
    for (const entry of list) {
      if (selected.length >= VALIDATE_BATCH_SIZE || limit <= 0) break;
      const key = verificationKey(entry.proxy);
      if (selectedKeys.has(key)) continue;
      selectedKeys.add(key);
      selected.push({ ...entry, bucket });
      limit -= 1;
      taken += 1;
    }
    return taken;
  }

  function takeWhere(list, limit, bucket, predicate) {
    let taken = 0;
    for (const entry of list) {
      if (selected.length >= VALIDATE_BATCH_SIZE || limit <= 0) break;
      if (!predicate(entry)) continue;
      const key = verificationKey(entry.proxy);
      if (selectedKeys.has(key)) continue;
      selectedKeys.add(key);
      selected.push({ ...entry, bucket });
      limit -= 1;
      taken += 1;
    }
    return taken;
  }

  take(verifiedDue, VERIFIED_RECHECK_BATCH_LIMIT, "verifiedRecheck");
  let newBudget = NEW_CANDIDATE_BATCH_LIMIT;
  newBudget -= takeWhere(newCandidates, 1, "newCandidate", (entry) => entry.proxy.type === "HTTPS");
  newBudget -= takeWhere(newCandidates, 1, "newCandidate", (entry) => entry.proxy.type === "SOCKS5" || entry.proxy.type === "SOCKS4");
  take(newCandidates, newBudget, "newCandidate");
  take(failedRetry, FAILED_RETRY_BATCH_LIMIT, "failedRetry");
  take(verifiedDue, VALIDATE_BATCH_SIZE, "verifiedRecheck");
  take(newCandidates, VALIDATE_BATCH_SIZE, "newCandidate");
  take(failedRetry, VALIDATE_BATCH_SIZE, "failedRetry");
  take(fallback, VALIDATE_BATCH_SIZE, "fallback");

  const buckets = selected.reduce((counts, entry) => {
    counts[entry.bucket] = (counts[entry.bucket] || 0) + 1;
    return counts;
  }, { verifiedRecheck: 0, newCandidate: 0, failedRetry: 0, fallback: 0 });

  return { batch: selected.map((entry) => entry.proxy), buckets };
}

async function validateCandidateBatch(candidates, verificationMap, errors) {
  const { batch, buckets } = selectValidationBatch(candidates, verificationMap);
  if (!batch.length) return { checked: 0, passed: 0, strict: 0 };
  try {
    const records = await runLimited(batch, VALIDATE_CONCURRENCY, validateProxy);
    for (const record of records) verificationMap.set(record.key, record);
    return {
      checked: records.length,
      passed: records.filter((record) => record.passedCount > 0).length,
      strict: records.filter((record) => record.passedCount >= BEST_PASS_THRESHOLD).length,
      selected: buckets,
      checkedAt: new Date().toISOString()
    };
  } catch (error) {
    errors.push(`validator: ${error.message}`);
    return { checked: 0, passed: 0, strict: 0, error: error.message };
  }
}

async function refreshProxyStore(env, reason = "manual") {
  const lock = await env.ELITE_PROXY_KV.get(LOCK_KEY);
  const currentStore = await env.ELITE_PROXY_KV.get(STORE_KEY, "json");
  if (lock && reason !== "force") {
    return currentStore || emptyStore();
  }

  await env.ELITE_PROXY_KV.put(LOCK_KEY, String(Date.now()), { expirationTtl: 180 });
  const errors = [];
  const startedAt = Date.now();
  const [proxyHub, publicSources] = await Promise.all([
    fetchProxyHub(env, errors),
    fetchPublicSources(env, errors)
  ]);
  const verificationMap = await loadVerification(env);
  const carriedCandidates = candidatesFromStore(currentStore);
  const candidates = includeVerifiedCandidates(mergeProxyLists([carriedCandidates, proxyHub, publicSources]), verificationMap);
  const validation = await validateCandidateBatch(candidates, verificationMap, errors);
  await saveVerification(env, verificationMap);
  const store = buildStoreFromCandidates(env, candidates, verificationMap, reason, startedAt, errors, validation);
  await env.ELITE_PROXY_KV.put(STORE_KEY, serializeStoreWithinLimit(store), { expirationTtl: 60 * 60 * 24 * 7 });
  return store;
}

async function getStore(env, ctx) {
  const store = await env.ELITE_PROXY_KV.get(STORE_KEY, "json");
  if (!store) {
    if (workerRefreshEnabled(env)) ctx.waitUntil(refreshProxyStore(env, "first-load"));
    return emptyStore();
  }
  const refreshMinutes = clamp(numeric(env.REFRESH_MINUTES, 15), 5, 180);
  const updated = store.updatedAt ? Date.parse(store.updatedAt) : 0;
  if (workerRefreshEnabled(env) && (!updated || Date.now() - updated > refreshMinutes * 60 * 1000)) {
    ctx.waitUntil(refreshProxyStore(env, "stale-read"));
  }
  return store;
}

function clientId(request) {
  return (request.headers.get("CF-Connecting-IP") || request.headers.get("X-Forwarded-For") || "local")
    .split(",")[0]
    .trim()
    .slice(0, 80);
}

async function rateLimit(env, request, scope, limit, windowSeconds) {
  const now = Math.floor(Date.now() / 1000);
  const bucket = Math.floor(now / windowSeconds);
  const key = `${RATE_PREFIX}:${scope}:${clientId(request)}:${bucket}`;
  const current = numeric(await env.ELITE_PROXY_KV.get(key), 0) + 1;
  await env.ELITE_PROXY_KV.put(key, String(current), { expirationTtl: windowSeconds + 90 });
  return current <= limit;
}

function scraperBlocked(request) {
  const ua = request.headers.get("User-Agent") || "";
  if (!ua.trim()) return true;
  return /(curl|wget|python-requests|requests|scrapy|go-http-client|httpclient|libwww|aiohttp|okhttp|node-fetch|axios|got|powershell|httpie|postman|insomnia|perl|ruby|php|java)/i.test(ua);
}

function isAdmin(request, env) {
  const expected = env.ADMIN_TOKEN;
  if (!expected) return false;
  const auth = request.headers.get("Authorization") || "";
  const url = new URL(request.url);
  return auth === `Bearer ${expected}` || url.searchParams.get("admin_token") === expected;
}

function workerRefreshEnabled(env) {
  return String(env.ENABLE_WORKER_REFRESH || "false").toLowerCase() === "true";
}

function accessSecret(env) {
  return String(env.ACCESS_TOKEN_SECRET || env.ADMIN_TOKEN || env.PROXYHUB_ANON_KEY || env.BRAND_NAME || "EliteProxyHub");
}

function base64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function randomTokenPart(length = 16) {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return base64Url(bytes);
}

function accessFingerprint(request) {
  const ua = (request.headers.get("User-Agent") || "").slice(0, 220);
  return `${clientId(request)}|${ua}`;
}

async function accessSignature(env, value) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(accessSecret(env)),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(value));
  return base64Url(new Uint8Array(signature));
}

function constantEqual(a, b) {
  if (a.length !== b.length) return false;
  let out = 0;
  for (let index = 0; index < a.length; index += 1) out |= a.charCodeAt(index) ^ b.charCodeAt(index);
  return out === 0;
}

async function createAccessToken(request, env) {
  const issuedAt = Math.floor(Date.now() / 1000);
  const nonce = randomTokenPart(12);
  const payload = `${issuedAt}.${nonce}`;
  const signature = await accessSignature(env, `${payload}|${accessFingerprint(request)}`);
  return `${payload}.${signature}`;
}

async function validAccessToken(request, env) {
  if (isAdmin(request, env)) return true;
  const url = new URL(request.url);
  const token = request.headers.get("X-Elite-Access") || url.searchParams.get("access") || "";
  const [issuedAtRaw, nonce, signature, extra] = token.split(".");
  if (extra || !issuedAtRaw || !nonce || !signature) return false;
  const issuedAt = Number(issuedAtRaw);
  if (!Number.isFinite(issuedAt)) return false;
  const now = Math.floor(Date.now() / 1000);
  if (issuedAt > now + 60 || now - issuedAt > ACCESS_TOKEN_TTL_SECONDS) return false;
  const expected = await accessSignature(env, `${issuedAtRaw}.${nonce}|${accessFingerprint(request)}`);
  return constantEqual(signature, expected);
}

function filterProxies(store, url) {
  const category = (url.searchParams.get("category") || "best").toLowerCase();
  const type = (url.searchParams.get("type") || "all").toUpperCase();
  const query = (url.searchParams.get("q") || "").trim().toLowerCase();
  let list = store.proxies || [];
  if (category !== "all" && CATEGORY_META[category]) list = list.filter((proxy) => proxy.category === category);
  if (["HTTP", "HTTPS", "SOCKS4", "SOCKS5"].includes(type)) list = list.filter((proxy) => proxy.type === type);
  if (query) {
    list = list.filter((proxy) =>
      proxy.ip.includes(query) ||
      String(proxy.port).includes(query) ||
      String(proxy.source || "").toLowerCase().includes(query) ||
      String(proxy.sourceName || "").toLowerCase().includes(query)
    );
  }
  return { category, type, query, list };
}

function publicProxy(proxy) {
  return {
    type: proxy.type,
    ip: proxy.ip,
    port: proxy.port,
    display: proxy.display,
    category: proxy.category,
    score: proxy.score,
    responseTime: proxy.responseTime,
    anonymity: proxy.anonymity,
    status: proxy.status,
    source: proxy.source,
    sourceName: proxy.sourceName || proxy.source,
    verifiedAt: proxy.verification?.verifiedAt || null,
    checkedAt: proxy.verification?.checkedAt || null,
    passedEndpoints: proxy.verification?.endpoints || []
  };
}

async function handleApiProxies(request, env, ctx) {
  const admin = isAdmin(request, env);
  const tokenOk = admin || await validAccessToken(request, env);
  if (!admin && (scraperBlocked(request) || !tokenOk)) {
    return jsonResponse({ error: "Protected endpoint" }, { status: 403 });
  }
  if (!await rateLimit(env, request, "api", 90, 600)) {
    return jsonResponse({ error: "Rate limit exceeded" }, { status: 429 });
  }
  const store = await getStore(env, ctx);
  const url = new URL(request.url);
  const maxLimit = clamp(numeric(env.MAX_PUBLIC_LIMIT, 60), 20, 100);
  const limit = clamp(numeric(url.searchParams.get("limit"), 40), 1, admin ? 1000 : maxLimit);
  const page = Math.max(1, numeric(url.searchParams.get("page"), 1));
  const { category, type, query, list } = filterProxies(store, url);
  const start = (page - 1) * limit;
  const items = list.slice(start, start + limit).map(publicProxy);
  return jsonResponse({
    brand: store.brand,
    updatedAt: store.updatedAt,
    candidatePool: store.candidatePool || store.proxies?.length || 0,
    sourceFeedCount: store.sourceFeedCount || PROXYHUB_BATCHES.length + EXTRA_TEXT_SOURCES.length,
    validation: store.validation || {},
    validationEndpoints: store.validationEndpoints || [],
    counts: store.counts,
    categories: store.categories,
    filters: { category, type, query, page, limit },
    total: list.length,
    pages: Math.ceil(list.length / limit),
    items
  });
}

async function handleApiStats(request, env, ctx) {
  if (!await rateLimit(env, request, "stats", 240, 600)) {
    return jsonResponse({ error: "Rate limit exceeded" }, { status: 429 });
  }
  const store = await getStore(env, ctx);
  return jsonResponse({
    brand: store.brand,
    updatedAt: store.updatedAt,
    refreshMs: store.refreshMs || 0,
    candidatePool: store.candidatePool || store.proxies?.length || 0,
    sourceFeedCount: store.sourceFeedCount || PROXYHUB_BATCHES.length + EXTRA_TEXT_SOURCES.length,
    validation: store.validation || {},
    validationEndpoints: store.validationEndpoints || [],
    counts: store.counts,
    categories: store.categories,
    errors: store.errors || []
  }, { cacheControl: "private, max-age=30" });
}

async function handleRefresh(request, env) {
  if (!isAdmin(request, env)) {
    return jsonResponse({ error: "Admin token required" }, { status: 401 });
  }
  if (request.method !== "POST") {
    return jsonResponse({ error: "POST required" }, { status: 405 });
  }
  const store = await refreshProxyStore(env, "force");
  return jsonResponse({
    ok: true,
    updatedAt: store.updatedAt,
    candidatePool: store.candidatePool,
    sourceFeedCount: store.sourceFeedCount,
    validation: store.validation,
    counts: store.counts,
    errors: store.errors
  });
}

function normalizeVerificationRecord(raw) {
  const source = raw.display || `${raw.ip || ""}:${raw.port || ""}`;
  const parsed = normalizeHostPort(source);
  if (!parsed) return null;
  const type = normalizeType(raw.type || typeFromLine(source, "HTTP"));
  const passedEndpoints = Array.isArray(raw.passedEndpoints)
    ? raw.passedEndpoints
    : String(raw.passedEndpoints || "").split(/[|,\s]+/).filter(Boolean);
  const failedEndpoints = Array.isArray(raw.failedEndpoints)
    ? raw.failedEndpoints
    : String(raw.failedEndpoints || "").split(/[|,\s]+/).filter(Boolean);
  const passedCount = numeric(raw.passedCount, passedEndpoints.length);
  const testedAt = raw.testedAt || raw.verifiedAt || raw.lastCheckedAt || new Date().toISOString();
  return {
    key: `${type}|${parsed.ip}|${parsed.port}`,
    type,
    ip: parsed.ip,
    port: parsed.port,
    display: `${type.toLowerCase()}://${parsed.ip}:${parsed.port}`,
    lastCheckedAt: testedAt,
    verifiedAt: passedCount > 0 ? testedAt : null,
    passedCount,
    passedEndpoints,
    failedEndpoints,
    averageMs: numeric(raw.testedAverageMs ?? raw.averageMs ?? raw.responseTime, 9999),
    imported: true
  };
}

async function handleImportVerified(request, env) {
  if (!isAdmin(request, env)) {
    return jsonResponse({ error: "Admin token required" }, { status: 401 });
  }
  if (request.method !== "POST") {
    return jsonResponse({ error: "POST required" }, { status: 405 });
  }
  const payload = await request.json();
  const rows = Array.isArray(payload) ? payload : Array.isArray(payload.records) ? payload.records : [];
  const verificationMap = await loadVerification(env);
  let imported = 0;
  for (const row of rows) {
    const record = normalizeVerificationRecord(row);
    if (!record) continue;
    verificationMap.set(record.key, record);
    imported += 1;
  }
  await saveVerification(env, verificationMap);
  return jsonResponse({ ok: true, imported, totalRecords: verificationMap.size });
}

function normalizeImportedProxy(raw) {
  const parsed = normalizeHostPort(raw.display || `${raw.ip || raw.host || ""}:${raw.port || ""}`);
  if (!parsed) return null;
  const type = normalizeType(raw.type || raw.protocol || typeFromLine(raw.display || "", "HTTP"));
  const proxy = normalizeProxy({
    type,
    ip: parsed.ip,
    port: parsed.port,
    responseTime: numeric(raw.responseTime ?? raw.averageMs, 9999),
    status: raw.status || "Pending",
    anonymity: raw.anonymity || "Unknown",
    qualityScore: numeric(raw.qualityScore ?? raw.score, DEFAULT_PUBLIC_SOURCE_SCORE),
    sourceName: raw.sourceName || raw.source || "github-actions"
  }, type, raw.source || "github-actions");
  if (!proxy) return null;

  const endpoints = Array.isArray(raw.passedEndpoints)
    ? raw.passedEndpoints
    : Array.isArray(raw.verification?.endpoints)
      ? raw.verification.endpoints
      : [];
  const failedEndpoints = Array.isArray(raw.failedEndpoints)
    ? raw.failedEndpoints
    : Array.isArray(raw.verification?.failedEndpoints)
      ? raw.verification.failedEndpoints
      : [];
  const passedCount = numeric(raw.passedCount ?? raw.verification?.passedCount, endpoints.length);
  const verifiedAt = raw.verifiedAt || raw.verification?.verifiedAt || null;
  const checkedAt = raw.checkedAt || raw.verification?.checkedAt || verifiedAt || null;

  proxy.status = String(raw.status || proxy.status);
  proxy.anonymity = String(raw.anonymity || proxy.anonymity);
  proxy.sourceName = String(raw.sourceName || proxy.sourceName || proxy.source);
  proxy.responseTime = numeric(raw.responseTime ?? raw.averageMs, proxy.responseTime);
  proxy.score = Math.round(clamp(numeric(raw.score, proxy.score), 0, 100));
  if (passedCount > 0 || verifiedAt) {
    const record = {
      passedCount: Math.max(passedCount, endpoints.length || 1),
      verifiedAt,
      lastCheckedAt: checkedAt,
      passedEndpoints: endpoints,
      failedEndpoints
    };
    proxy.verification = {
      fresh: record.passedCount > 0 && verificationAge(record) <= VERIFIED_TTL_MS,
      stale: record.passedCount > 0 && verificationAge(record) > VERIFIED_TTL_MS && verificationAge(record) <= STALE_TTL_MS,
      passedCount: record.passedCount,
      checkedAt,
      verifiedAt,
      endpoints,
      failedEndpoints
    };
  }
  proxy.category = CATEGORY_META[raw.category] ? raw.category : categoryForProxy(proxy);
  return proxy;
}

async function handleImportStore(request, env) {
  if (!isAdmin(request, env)) {
    return jsonResponse({ error: "Admin token required" }, { status: 401 });
  }
  if (request.method !== "POST") {
    return jsonResponse({ error: "POST required" }, { status: 405 });
  }
  const startedAt = Date.now();
  const payload = await request.json();
  const rows = Array.isArray(payload?.proxies) ? payload.proxies : Array.isArray(payload?.items) ? payload.items : [];
  const proxies = rows
    .map(normalizeImportedProxy)
    .filter(Boolean)
    .sort((a, b) => {
      const categoryRank = { best: 0, normal: 1, average: 2, pending: 3, worst: 4 };
      if (categoryRank[a.category] !== categoryRank[b.category]) return categoryRank[a.category] - categoryRank[b.category];
      if (b.score !== a.score) return b.score - a.score;
      if (a.responseTime !== b.responseTime) return a.responseTime - b.responseTime;
      return a.display.localeCompare(b.display);
    })
    .slice(0, MAX_CANDIDATE_POOL);

  if (!proxies.length) {
    return jsonResponse({ error: "No valid proxies supplied" }, { status: 400 });
  }

  const store = {
    version: 3,
    brand: env.BRAND_NAME || payload.brand || "EliteProxyHub",
    updatedAt: payload.updatedAt || new Date().toISOString(),
    refreshReason: payload.refreshReason || "github-actions",
    refreshMs: Date.now() - startedAt,
    candidatePool: proxies.length,
    sourceFeedCount: numeric(payload.sourceFeedCount, PROXYHUB_BATCHES.length + EXTRA_TEXT_SOURCES.length),
    validation: payload.validation || {},
    validationEndpoints: payload.validationEndpoints || VALIDATION_ENDPOINTS.map(({ name, host, path }) => ({ name, url: `http://${host}${path}` })),
    counts: summarize(proxies),
    categories: CATEGORY_META,
    proxies,
    errors: Array.isArray(payload.errors) ? payload.errors.slice(0, 20) : []
  };
  await env.ELITE_PROXY_KV.put(STORE_KEY, serializeStoreWithinLimit(store), { expirationTtl: 60 * 60 * 24 * 7 });
  return jsonResponse({
    ok: true,
    updatedAt: store.updatedAt,
    candidatePool: store.candidatePool,
    sourceFeedCount: store.sourceFeedCount,
    validation: store.validation,
    counts: store.counts,
    errors: store.errors
  });
}

async function handleExport(request, env, ctx) {
  if (!isAdmin(request, env)) {
    return jsonResponse({ error: "Admin token required" }, { status: 401 });
  }
  const store = await getStore(env, ctx);
  const url = new URL(request.url);
  const { list } = filterProxies(store, url);
  const format = (url.searchParams.get("format") || "txt").toLowerCase();
  const rows = list.slice(0, MAX_CANDIDATE_POOL);
  if (format === "json") {
    return jsonResponse(rows.map(publicProxy), {
      headers: { "Content-Disposition": "attachment; filename=eliteproxyhub.json" }
    });
  }
  if (format === "csv") {
    const header = ["type", "ip", "port", "display", "category", "score", "responseTime", "anonymity", "status", "source", "sourceName"];
    const csv = [
      header.join(","),
      ...rows.map((proxy) => header.map((field) => `"${String(publicProxy(proxy)[field] ?? "").replace(/"/g, '""')}"`).join(","))
    ].join("\n");
    return textResponse(`${csv}\n`, {
      contentType: "text/csv; charset=UTF-8",
      headers: { "Content-Disposition": "attachment; filename=eliteproxyhub.csv" }
    });
  }
  return textResponse(`${rows.map((proxy) => proxy.display).join("\n")}\n`, {
    headers: { "Content-Disposition": "attachment; filename=eliteproxyhub.txt" }
  });
}

function favicon() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#111827"/><path d="M18 39h28v8H18zM22 17h20v8H22zm-5 11h30v8H17z" fill="#34d399"/><path d="M14 50h36" stroke="#f59e0b" stroke-width="4" stroke-linecap="round"/></svg>`;
}

async function renderApp(env, request) {
  const brand = env.BRAND_NAME || "EliteProxyHub";
  const accessToken = await createAccessToken(request, env);
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${brand}</title>
  <link rel="icon" href="/favicon.svg">
  <style>
    :root {
      color-scheme: dark;
      --bg: #090b0f;
      --panel: rgba(16, 20, 27, .88);
      --panel2: rgba(20, 27, 36, .9);
      --line: rgba(130, 151, 173, .24);
      --line-strong: rgba(181, 198, 214, .36);
      --text: #eef4f8;
      --muted: #a2afbb;
      --green: #34d399;
      --yellow: #fbbf24;
      --red: #f87171;
      --blue: #60a5fa;
      --cyan: #22d3ee;
      --violet: #a78bfa;
      --shadow: 0 18px 55px rgba(0,0,0,.32);
    }
    * { box-sizing: border-box; }
    html, body { margin: 0; min-height: 100%; background: var(--bg); color: var(--text); font-family: Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif; letter-spacing: 0; }
    body { overflow-x: hidden; background: #090b0f; }
    html.devLock #metrics, html.devLock #protocolLibrary, html.devLock tbody { filter: blur(10px); pointer-events: none; user-select: none; }
    button, input, select { font: inherit; }
    .cinemaBg { position: fixed; inset: 0; z-index: 0; overflow: hidden; pointer-events: none; background: linear-gradient(180deg, #050608, #08090d 58%, #020305); }
    .cinemaBg video { width: 100%; height: 100%; object-fit: cover; opacity: .5; filter: saturate(1.22) contrast(1.1) brightness(.62); transform: scale(1.035); }
    .cinemaBg::after { position: absolute; inset: 0; content: ""; background: linear-gradient(90deg, rgba(7, 8, 11, .94) 0%, rgba(7, 8, 11, .66) 42%, rgba(7, 8, 11, .9) 100%), linear-gradient(180deg, rgba(49, 213, 199, .08), transparent 28rem), linear-gradient(135deg, rgba(255, 191, 95, .08), transparent 42%), radial-gradient(circle at 75% 18%, rgba(183, 242, 93, .12), transparent 22rem); }
    .shell { position: relative; z-index: 1; min-height: 100vh; display: grid; grid-template-columns: 272px minmax(0, 1fr); }
    .side { border-right: 1px solid var(--line); background: rgba(9, 13, 18, .86); backdrop-filter: blur(18px); padding: 18px; position: sticky; top: 0; height: 100vh; min-width: 0; box-shadow: 18px 0 60px rgba(0,0,0,.24); }
    .brand { display: flex; align-items: center; gap: 10px; margin-bottom: 18px; }
    .logo { width: 40px; height: 40px; border: 1px solid rgba(52,211,153,.34); border-radius: 8px; display: grid; place-items: center; background: linear-gradient(145deg, rgba(17,24,39,.96), rgba(6,78,59,.72)); box-shadow: var(--shadow); }
    .logo svg { width: 24px; height: 24px; }
    .brand strong { display: block; font-size: 18px; line-height: 1.1; }
    .brand span { color: var(--muted); font-size: 12px; }
    .sideMeta { margin: 0 0 18px; color: #cbd5df; font-size: 12px; line-height: 1.45; }
    .nav { display: grid; gap: 8px; }
    .nav button { width: 100%; min-height: 42px; border: 1px solid transparent; border-radius: 8px; background: rgba(255,255,255,.02); color: var(--muted); text-align: left; padding: 0 11px; cursor: pointer; display: flex; align-items: center; justify-content: space-between; transition: transform .16s ease, border-color .16s ease, background .16s ease, color .16s ease; }
    .nav button:hover, .nav button.active { background: rgba(31, 43, 58, .78); color: var(--text); border-color: var(--line-strong); transform: translateX(2px); }
    .pill { min-width: 36px; border-radius: 999px; padding: 3px 8px; color: #061014; background: var(--green); font-size: 12px; text-align: center; font-weight: 700; }
    .pill.blue { background: var(--blue); }
    .pill.warn { background: var(--yellow); }
    .pill.muted { background: #94a3b8; }
    .pill.bad { background: var(--red); }
    .main { padding: 24px; max-width: 1540px; width: 100%; min-width: 0; margin: 0 auto; }
    .top { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; margin-bottom: 18px; padding: 8px 0 2px; }
    h1 { margin: 0 0 7px; font-size: 30px; line-height: 1.12; font-weight: 760; }
    .sub { color: #bdc8d3; margin: 0; max-width: 800px; line-height: 1.5; }
    .actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; justify-content: flex-end; }
    .btn { min-height: 38px; border: 1px solid rgba(120, 144, 166, .36); border-radius: 8px; color: var(--text); background: linear-gradient(180deg, rgba(28, 40, 54, .92), rgba(16, 23, 32, .92)); padding: 0 12px; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; text-decoration: none; transition: transform .16s ease, border-color .16s ease, background .16s ease; }
    .btn:hover { border-color: rgba(34,211,238,.78); background: linear-gradient(180deg, rgba(31, 52, 62, .96), rgba(15, 27, 35, .96)); transform: translateY(-1px); }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(132px, 1fr)); gap: 12px; margin-bottom: 16px; }
    .metric { border: 1px solid var(--line); border-radius: 8px; background: linear-gradient(180deg, rgba(18, 24, 32, .9), rgba(12, 17, 24, .88)); backdrop-filter: blur(16px); padding: 14px; min-height: 82px; box-shadow: 0 12px 34px rgba(0,0,0,.18); }
    .metric label { display: block; color: var(--muted); font-size: 12px; margin-bottom: 8px; }
    .metric strong { font-size: 25px; line-height: 1; font-weight: 760; }
    .libraryBand { border: 1px solid var(--line); border-radius: 8px; background: rgba(10, 15, 21, .86); backdrop-filter: blur(18px); padding: 14px; margin-bottom: 12px; box-shadow: 0 16px 46px rgba(0,0,0,.2); }
    .libraryHead { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; margin-bottom: 12px; }
    .libraryHead h2 { margin: 0; font-size: 18px; line-height: 1.2; }
    .libraryHead span { color: var(--muted); font-size: 13px; }
    .protocolShelf { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
    .protocolTile { min-height: 104px; border: 1px solid rgba(120, 144, 166, .28); border-radius: 8px; background: linear-gradient(145deg, rgba(18, 25, 34, .9), rgba(8, 12, 17, .9)); color: var(--text); text-align: left; cursor: pointer; padding: 13px; position: relative; overflow: hidden; }
    .protocolTile:hover { border-color: rgba(34,211,238,.62); }
    .protocolTile::before { content: ""; position: absolute; inset: 0 0 auto; height: 3px; background: var(--line-strong); }
    .protocolTile.HTTP::before { background: var(--blue); }
    .protocolTile.HTTPS::before { background: var(--cyan); }
    .protocolTile.SOCKS4::before { background: var(--violet); }
    .protocolTile.SOCKS5::before { background: var(--green); }
    .protocolTile label { display: block; color: var(--muted); font-size: 12px; margin-bottom: 10px; }
    .protocolTile strong { display: block; font-size: 28px; line-height: 1; }
    .protocolTile span { display: block; color: #cbd5df; font-size: 12px; margin-top: 10px; }
    .toolbar { display: grid; grid-template-columns: minmax(220px, 1fr) 160px 130px 120px; gap: 10px; align-items: center; border: 1px solid var(--line); background: rgba(12, 17, 24, .88); backdrop-filter: blur(16px); border-radius: 8px; padding: 10px; margin-bottom: 12px; box-shadow: 0 12px 34px rgba(0,0,0,.18); }
    .field { min-height: 38px; width: 100%; border: 1px solid rgba(120, 144, 166, .34); background: rgba(7, 10, 14, .72); color: var(--text); border-radius: 8px; padding: 0 11px; outline: none; }
    .field:focus { border-color: var(--cyan); }
    .tableWrap { border: 1px solid var(--line); background: rgba(12, 17, 24, .9); backdrop-filter: blur(16px); border-radius: 8px; overflow: hidden; box-shadow: 0 18px 55px rgba(0,0,0,.22); }
    table { width: 100%; border-collapse: collapse; table-layout: fixed; }
    th, td { border-bottom: 1px solid #1d2a3a; padding: 11px 12px; text-align: left; font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    th { color: var(--muted); background: rgba(17, 24, 34, .94); font-weight: 650; }
    tbody tr { transition: background .14s ease; }
    tbody tr:hover { background: rgba(28, 42, 56, .72); }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
    .badge { display: inline-flex; min-height: 24px; align-items: center; border-radius: 999px; padding: 0 8px; font-size: 12px; font-weight: 700; background: #263445; color: var(--text); }
    .badge.HTTP { color: #dbeafe; background: #1d4e89; }
    .badge.HTTPS { color: #cffafe; background: #0e7490; }
    .badge.SOCKS4 { color: #f3e8ff; background: #6d3b9a; }
    .badge.SOCKS5 { color: #d1fae5; background: #087f5b; }
    .cat-best { color: var(--green); }
    .cat-normal { color: var(--blue); }
    .cat-average { color: var(--yellow); }
    .cat-pending { color: var(--muted); }
    .cat-worst { color: var(--red); }
    .copy { min-height: 30px; border: 1px solid rgba(120, 144, 166, .36); background: rgba(12, 18, 26, .92); color: var(--text); border-radius: 7px; cursor: pointer; padding: 0 9px; }
    .copy:hover { border-color: var(--cyan); }
    .foot { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 12px; color: var(--muted); font-size: 13px; }
    .status { color: var(--muted); font-size: 13px; }
    .lock { margin-top: 20px; color: var(--muted); font-size: 12px; line-height: 1.5; border-top: 1px solid var(--line); padding-top: 14px; }
    .sideLinks { display: grid; gap: 8px; margin-top: 18px; }
    .sideLinks a { color: #d6eef5; text-decoration: none; border: 1px solid var(--line); border-radius: 8px; min-height: 36px; display: flex; align-items: center; justify-content: space-between; padding: 0 10px; background: rgba(255,255,255,.025); font-size: 13px; }
    .sideLinks a:hover { border-color: rgba(34,211,238,.7); color: #ffffff; }
    .about { margin-top: 18px; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); padding: 22px 0; display: grid; grid-template-columns: minmax(240px, .75fr) minmax(0, 1.25fr); gap: 24px; }
    .about h2 { margin: 0 0 8px; font-size: 22px; line-height: 1.2; }
    .about p { margin: 0; color: #c7d2dc; line-height: 1.58; }
    .aboutMeta { display: grid; gap: 10px; align-content: start; }
    .creator { border: 1px solid var(--line); border-radius: 8px; background: rgba(12, 17, 24, .76); padding: 13px; }
    .creator label { display: block; color: var(--muted); font-size: 12px; margin-bottom: 5px; }
    .creator strong { display: block; font-size: 16px; }
    .contactGrid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
    .contactGrid a { min-height: 42px; border: 1px solid var(--line); border-radius: 8px; background: rgba(12,17,24,.76); color: var(--text); text-decoration: none; display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 0 12px; }
    .contactGrid a:hover { border-color: rgba(34,211,238,.72); }
    .fineprint { color: var(--muted); font-size: 12px; line-height: 1.5; margin-top: 10px; }
    @media (prefers-reduced-motion: reduce) {
      .cinemaBg video { display: none; }
      .nav button, .btn, tbody tr { transition: none; }
    }
    @media (max-width: 1000px) {
      .shell { grid-template-columns: 1fr; }
      .side { position: relative; height: auto; border-right: 0; border-bottom: 1px solid var(--line); }
      .nav { grid-template-columns: repeat(3, minmax(0, 1fr)); }
      .nav button { transform: none; }
      .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .protocolShelf { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .toolbar { grid-template-columns: 1fr 1fr; }
      .top { flex-direction: column; }
      .about { grid-template-columns: 1fr; }
      table { min-width: 980px; }
      .tableWrap { overflow-x: auto; }
    }
    @media (max-width: 640px) {
      .main { padding: 16px; }
      .side { padding: 14px; }
      .nav { grid-template-columns: 1fr 1fr; }
      h1 { font-size: 25px; }
      .grid { grid-template-columns: 1fr 1fr; gap: 9px; }
      .protocolShelf { grid-template-columns: 1fr; }
      .libraryHead { align-items: flex-start; flex-direction: column; }
      .metric { min-height: 76px; padding: 12px; }
      .metric strong { font-size: 21px; }
      .toolbar { grid-template-columns: 1fr; }
      .contactGrid { grid-template-columns: 1fr; }
      .foot { align-items: flex-start; flex-direction: column; }
      .actions { justify-content: flex-start; }
    }
  </style>
</head>
<body>
  <div class="cinemaBg" aria-hidden="true">
    <video autoplay muted loop playsinline preload="metadata" src="https://skybotsdeveloper.github.io/elite-prompts-media/assets/videos/CodeNest_Coding_Platform_0.mp4"></video>
  </div>
  <div class="shell">
    <aside class="side">
      <div class="brand">
        <div class="logo" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none"><path d="M5 16h14v4H5zM7 4h10v4H7zm-3 6h16v4H4z" fill="#34d399"/><path d="M4 22h16" stroke="#fbbf24" stroke-width="2" stroke-linecap="round"/></svg>
        </div>
        <div><strong>${brand}</strong><span>Live verified proxy index</span></div>
      </div>
      <p class="sideMeta">A cleaner proxy hub that ranks only what it can test, then keeps rechecking in the background.</p>
      <nav class="nav" id="nav"></nav>
      <div class="sideLinks">
        <a href="/about"><span>About</span><span>Open page</span></a>
      </div>
      <div class="lock">
        Best, Normal, and Average are based on real endpoint checks. Worst means failed, stale, or pending verification. API is paginated and rate limited.
      </div>
    </aside>
    <main class="main">
      <section class="top">
        <div>
          <h1>Live Proxy Control Panel</h1>
          <p class="sub">Automatically refreshed HTTP, HTTPS, SOCKS4, and SOCKS5 candidates, then promoted only after live endpoint verification.</p>
        </div>
        <div class="actions">
          <a class="btn" href="/about">About</a>
          <button class="btn" id="reloadBtn" type="button">Refresh view</button>
          <span class="status" id="updated">Loading...</span>
        </div>
      </section>
      <section class="grid" id="metrics"></section>
      <section class="libraryBand" id="protocolLibrary"></section>
      <section class="toolbar">
        <input class="field" id="search" placeholder="Search IP, port, source">
        <select class="field" id="type">
          <option value="all">All protocols</option>
          <option value="HTTP">HTTP</option>
          <option value="HTTPS">HTTPS</option>
          <option value="SOCKS4">SOCKS4</option>
          <option value="SOCKS5">SOCKS5</option>
        </select>
        <select class="field" id="limit">
          <option value="30">30 / page</option>
          <option value="60" selected>60 / page</option>
          <option value="100">100 / page</option>
        </select>
        <button class="btn" id="copyPage" type="button">Copy page</button>
      </section>
      <section class="tableWrap">
        <table>
          <thead>
            <tr>
              <th style="width:90px">Type</th>
              <th style="width:230px">Proxy</th>
              <th style="width:100px">Class</th>
              <th style="width:90px">Score</th>
              <th style="width:110px">Latency</th>
              <th style="width:130px">Anonymity</th>
              <th style="width:110px">Status</th>
              <th style="width:180px">Source</th>
              <th style="width:90px">Action</th>
            </tr>
          </thead>
          <tbody id="rows"></tbody>
        </table>
        <div class="foot">
          <span id="pageInfo">No data yet</span>
          <div>
            <button class="btn" id="prev" type="button">Prev</button>
            <button class="btn" id="next" type="button">Next</button>
          </div>
        </div>
      </section>
    </main>
  </div>
  <script>
    const API_ACCESS_TOKEN = ${JSON.stringify(accessToken)};
    const state = { category: 'best', page: 1, pages: 1, items: [], counts: {}, candidatePool: 0, sourceFeedCount: 0, validation: {}, timer: null };
    const $ = (id) => document.getElementById(id);
    const fmt = (n) => Number(n || 0).toLocaleString();
    const categories = ['best', 'normal', 'average', 'pending', 'worst', 'all'];
    const labels = { best: 'Best', normal: 'Normal', average: 'Average', pending: 'Testing Queue', worst: 'Worst', all: 'All' };
    const pillClass = { best: 'good', normal: 'blue', average: 'warn', pending: 'muted', worst: 'bad', all: 'blue' };
    const sourceLabels = { proxyhub: 'ProxyHub', public: 'Public feed', 'verified-import': 'Verified import' };
    const sourceLabel = (proxy) => proxy.sourceName || sourceLabels[proxy.source] || proxy.source || 'Unknown';

    function softProtect() {
      document.addEventListener('contextmenu', (event) => event.preventDefault());
      document.addEventListener('keydown', (event) => {
        const key = event.key.toLowerCase();
        if (event.key === 'F12' || (event.ctrlKey && event.shiftKey && ['i', 'j', 'c'].includes(key)) || (event.ctrlKey && ['u', 's'].includes(key))) {
          event.preventDefault();
        }
      });
      const detectDevTools = () => {
        const open = Math.abs(window.outerWidth - window.innerWidth) > 260 || Math.abs(window.outerHeight - window.innerHeight) > 260;
        document.documentElement.classList.toggle('devLock', open);
      };
      window.addEventListener('resize', detectDevTools);
      setInterval(detectDevTools, 1200);
      detectDevTools();
    }

    function renderNav() {
      $('nav').innerHTML = categories.map((cat) => {
        const count = cat === 'all' ? state.counts.total : state.counts[cat];
        return '<button type="button" data-cat="' + cat + '" class="' + (state.category === cat ? 'active' : '') + '">' +
          '<span>' + labels[cat] + '</span><span class="pill ' + (pillClass[cat] || '') + '">' + fmt(count) + '</span></button>';
      }).join('');
      document.querySelectorAll('[data-cat]').forEach((btn) => btn.addEventListener('click', () => {
        state.category = btn.dataset.cat;
        state.page = 1;
        load();
      }));
    }

    function renderMetrics() {
      const cards = [
        ['Pool', state.candidatePool || state.counts.total],
        ['Best', state.counts.best],
        ['Verified', state.counts.verified],
        ['Queue', state.counts.pending],
        ['Failed', state.counts.failed],
        ['Sources', state.sourceFeedCount],
        ['Checked', state.validation.checked],
        ['Strict', state.validation.strict]
      ];
      $('metrics').innerHTML = cards.map(([label, value]) => '<div class="metric"><label>' + label + '</label><strong>' + fmt(value) + '</strong></div>').join('');
    }

    function renderLibrary() {
      const protocols = [
        ['HTTP', state.counts.http, 'standard web forward'],
        ['HTTPS', state.counts.https, 'connect tunnel'],
        ['SOCKS4', state.counts.socks4, 'socket relay'],
        ['SOCKS5', state.counts.socks5, 'socket relay']
      ];
      $('protocolLibrary').innerHTML =
        '<div class="libraryHead"><h2>Protocol Library</h2><span>' + fmt(state.sourceFeedCount) + ' auto-updating feeds indexed</span></div>' +
        '<div class="protocolShelf">' + protocols.map(([type, count, note]) =>
          '<button class="protocolTile ' + type + '" type="button" data-typepick="' + type + '">' +
          '<label>' + type + '</label><strong>' + fmt(count) + '</strong><span>' + note + '</span></button>'
        ).join('') + '</div>';
      document.querySelectorAll('[data-typepick]').forEach((tile) => tile.addEventListener('click', () => {
        $('type').value = tile.dataset.typepick;
        state.category = 'all';
        state.page = 1;
        load();
      }));
    }

    function renderRows(data) {
      state.items = data.items || [];
      state.pages = data.pages || 1;
      $('rows').innerHTML = state.items.map((p) => {
        return '<tr>' +
          '<td><span class="badge ' + p.type + '">' + p.type + '</span></td>' +
          '<td class="mono" title="' + p.display + '">' + p.display + '</td>' +
          '<td class="cat-' + p.category + '">' + labels[p.category] + '</td>' +
          '<td>' + p.score + '</td>' +
          '<td>' + (p.responseTime >= 9999 ? 'Unknown' : p.responseTime + ' ms') + '</td>' +
          '<td>' + p.anonymity + '</td>' +
          '<td>' + p.status + '</td>' +
          '<td title="' + (p.sourceName || p.source || '') + '">' + sourceLabel(p) + '</td>' +
          '<td><button class="copy" type="button" data-copy="' + p.display + '">Copy</button></td>' +
        '</tr>';
      }).join('') || '<tr><td colspan="9">Refresh is running. Try again shortly.</td></tr>';
      document.querySelectorAll('[data-copy]').forEach((btn) => btn.addEventListener('click', async () => {
        await navigator.clipboard.writeText(btn.dataset.copy);
        btn.textContent = 'Copied';
        setTimeout(() => btn.textContent = 'Copy', 900);
      }));
      $('pageInfo').textContent = 'Page ' + data.filters.page + ' of ' + Math.max(1, data.pages || 1) + ' - ' + fmt(data.total) + ' results';
    }

    async function load() {
      clearTimeout(state.timer);
      const params = new URLSearchParams({
        category: state.category,
        type: $('type').value,
        limit: $('limit').value,
        page: String(state.page),
        q: $('search').value.trim()
      });
      const res = await fetch('/api/proxies?' + params.toString(), { headers: { 'Accept': 'application/json', 'X-Elite-Access': API_ACCESS_TOKEN, 'X-Requested-With': 'EliteProxyHub' } });
      if (!res.ok) {
        $('pageInfo').textContent = 'Protected or rate limited. Wait a moment and refresh.';
        return;
      }
      const data = await res.json();
      state.counts = data.counts || {};
      state.candidatePool = data.candidatePool || 0;
      state.sourceFeedCount = data.sourceFeedCount || 0;
      state.validation = data.validation || {};
      $('updated').textContent = data.updatedAt ? 'Updated ' + new Date(data.updatedAt).toLocaleString() : 'First refresh pending';
      renderMetrics();
      renderLibrary();
      renderNav();
      renderRows(data);
      state.timer = setTimeout(load, 60000);
    }

    $('reloadBtn').addEventListener('click', load);
    $('prev').addEventListener('click', () => { if (state.page > 1) { state.page -= 1; load(); } });
    $('next').addEventListener('click', () => { if (state.page < state.pages) { state.page += 1; load(); } });
    $('type').addEventListener('change', () => { if ($('type').value !== 'all') state.category = 'all'; state.page = 1; load(); });
    $('limit').addEventListener('change', () => { state.page = 1; load(); });
    $('search').addEventListener('input', () => { clearTimeout(state.searchTimer); state.searchTimer = setTimeout(() => { state.page = 1; load(); }, 350); });
    $('copyPage').addEventListener('click', async () => {
      await navigator.clipboard.writeText(state.items.map((p) => p.display).join('\\n'));
      $('copyPage').textContent = 'Copied page';
      setTimeout(() => $('copyPage').textContent = 'Copy page', 900);
    });
    softProtect();
    load();
  </script>
</body>
</html>`;
}

function renderAboutPage(env) {
  const brand = env.BRAND_NAME || "EliteProxyHub";
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>About - ${brand}</title>
  <link rel="icon" href="/favicon.svg">
  <style>
    :root {
      color-scheme: dark;
      --bg: #090b0f;
      --panel: rgba(13, 18, 25, .9);
      --line: rgba(147, 164, 181, .25);
      --line-strong: rgba(190, 208, 224, .4);
      --text: #eef4f8;
      --muted: #a7b4c0;
      --green: #34d399;
      --cyan: #22d3ee;
      --yellow: #fbbf24;
    }
    * { box-sizing: border-box; }
    html, body { margin: 0; min-height: 100%; background: var(--bg); color: var(--text); font-family: Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif; letter-spacing: 0; }
    body { overflow-x: hidden; }
    .cinemaBg { position: fixed; inset: 0; z-index: 0; overflow: hidden; pointer-events: none; background: linear-gradient(180deg, #050608, #08090d 58%, #020305); }
    .cinemaBg video { width: 100%; height: 100%; object-fit: cover; opacity: .52; filter: saturate(1.2) contrast(1.1) brightness(.62); transform: scale(1.035); }
    .cinemaBg::after { position: absolute; inset: 0; content: ""; background: linear-gradient(90deg, rgba(7, 8, 11, .92) 0%, rgba(7, 8, 11, .62) 44%, rgba(7, 8, 11, .9) 100%), linear-gradient(180deg, rgba(49, 213, 199, .08), transparent 28rem), radial-gradient(circle at 80% 18%, rgba(183, 242, 93, .12), transparent 22rem); }
    .page { position: relative; z-index: 1; min-height: 100vh; padding: 22px; }
    .wrap { max-width: 1180px; margin: 0 auto; }
    .topbar { min-height: 64px; display: flex; align-items: center; justify-content: space-between; gap: 14px; border: 1px solid var(--line); border-radius: 8px; background: rgba(9, 13, 18, .82); backdrop-filter: blur(18px); padding: 10px 12px; box-shadow: 0 18px 55px rgba(0,0,0,.24); }
    .brand { display: flex; align-items: center; gap: 10px; min-width: 0; color: var(--text); text-decoration: none; }
    .logo { width: 40px; height: 40px; border: 1px solid rgba(52,211,153,.34); border-radius: 8px; display: grid; place-items: center; background: linear-gradient(145deg, rgba(17,24,39,.96), rgba(6,78,59,.72)); }
    .logo svg { width: 24px; height: 24px; }
    .brand strong { display: block; font-size: 17px; line-height: 1.1; }
    .brand span { display: block; color: var(--muted); font-size: 12px; margin-top: 2px; }
    .navActions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; justify-content: flex-end; }
    .btn { min-height: 38px; border: 1px solid rgba(120, 144, 166, .36); border-radius: 8px; color: var(--text); background: linear-gradient(180deg, rgba(28, 40, 54, .92), rgba(16, 23, 32, .92)); padding: 0 12px; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; text-decoration: none; transition: transform .16s ease, border-color .16s ease, background .16s ease; }
    .btn:hover { border-color: rgba(34,211,238,.78); background: linear-gradient(180deg, rgba(31, 52, 62, .96), rgba(15, 27, 35, .96)); transform: translateY(-1px); }
    .hero { padding: 46px 0 26px; display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(280px, .85fr); gap: 24px; align-items: end; }
    .eyebrow { margin: 0 0 10px; color: var(--green); font-size: 13px; font-weight: 760; text-transform: uppercase; }
    h1 { margin: 0; font-size: 58px; line-height: .98; font-weight: 820; }
    .lead { margin: 18px 0 0; color: #c8d3dd; line-height: 1.62; max-width: 760px; font-size: 16px; }
    .creditPanel { border: 1px solid var(--line); border-radius: 8px; background: rgba(13,18,25,.82); backdrop-filter: blur(18px); padding: 18px; box-shadow: 0 18px 55px rgba(0,0,0,.22); }
    .creditPanel label { display: block; color: var(--muted); font-size: 12px; margin-bottom: 6px; }
    .creditPanel strong { display: block; font-size: 24px; line-height: 1.2; }
    .creditPanel p { margin: 10px 0 0; color: #c5d1db; line-height: 1.5; }
    .content { display: grid; grid-template-columns: minmax(0, 1fr) 340px; gap: 18px; align-items: start; }
    .story, .contactPanel { border: 1px solid var(--line); border-radius: 8px; background: rgba(13,18,25,.84); backdrop-filter: blur(18px); padding: 20px; box-shadow: 0 18px 55px rgba(0,0,0,.2); }
    .story h2, .contactPanel h2 { margin: 0 0 12px; font-size: 22px; line-height: 1.2; }
    .story p { margin: 0 0 13px; color: #c8d3dd; line-height: 1.62; }
    .story p:last-child { margin-bottom: 0; }
    .contactList { display: grid; gap: 10px; }
    .contactLink { min-height: 54px; border: 1px solid var(--line); border-radius: 8px; background: rgba(5, 10, 15, .64); color: var(--text); text-decoration: none; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 0 14px; }
    .contactLink:hover { border-color: rgba(34,211,238,.78); }
    .contactLink span { color: var(--muted); font-size: 13px; }
    .contactLink strong { font-size: 16px; }
    .note { margin: 14px 0 0; color: var(--muted); font-size: 12px; line-height: 1.5; }
    @media (prefers-reduced-motion: reduce) {
      .cinemaBg video { display: none; }
      .btn { transition: none; }
    }
    @media (max-width: 900px) {
      .hero, .content { grid-template-columns: 1fr; }
      h1 { font-size: 46px; }
      .creditPanel { max-width: 560px; }
    }
    @media (max-width: 560px) {
      .page { padding: 14px; }
      .topbar { align-items: flex-start; flex-direction: column; }
      .navActions { justify-content: flex-start; width: 100%; }
      .btn { flex: 1 1 auto; justify-content: center; }
      .hero { padding: 34px 0 18px; }
      h1 { font-size: 40px; }
      .lead { font-size: 15px; }
      .story, .contactPanel, .creditPanel { padding: 16px; }
    }
  </style>
</head>
<body>
  <div class="cinemaBg" aria-hidden="true">
    <video autoplay muted loop playsinline preload="metadata" src="https://skybotsdeveloper.github.io/elite-prompts-media/assets/videos/CodeNest_Coding_Platform_0.mp4"></video>
  </div>
  <main class="page">
    <div class="wrap">
      <nav class="topbar" aria-label="About navigation">
        <a class="brand" href="/">
          <span class="logo" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none"><path d="M5 16h14v4H5zM7 4h10v4H7zm-3 6h16v4H4z" fill="#34d399"/><path d="M4 22h16" stroke="#fbbf24" stroke-width="2" stroke-linecap="round"/></svg>
          </span>
          <span><strong>${brand}</strong><span>Live verified proxy index</span></span>
        </a>
        <div class="navActions">
          <a class="btn" href="/">Proxy Panel</a>
          <a class="btn" href="#contact">Contact</a>
        </div>
      </nav>

      <section class="hero">
        <div>
          <p class="eyebrow">EliteProxyHub</p>
          <h1>About</h1>
          <p class="lead">EliteProxyHub is built to become a large proxy hub that does not pretend dead proxies are useful. It collects proxy candidates from multiple sources, checks them against real endpoints, and separates them into clear quality levels so users can quickly find what is actually working.</p>
        </div>
        <aside class="creditPanel">
          <label>Creator Credits</label>
          <strong>Siddhartha Abhimanyu</strong>
          <p>Created with the goal of making proxy discovery cleaner, more honest, and automatically maintained.</p>
        </aside>
      </section>

      <section class="content">
        <article class="story">
          <h2>Inspiration Behind The Project</h2>
          <p>The idea behind EliteProxyHub is simple: people should not have to waste time copying huge proxy lists only to discover that most of them are fake, dead, or already unusable. The project is designed as a live proxy index where size matters, but verified quality matters more.</p>
          <p>The system keeps collecting HTTP, HTTPS, SOCKS4, and SOCKS5 candidates from many endpoints, then promotes them only after live checks. Best means freshly verified across multiple checks, Normal means usable, Average means alive but limited, and Worst means failed or stale. The long-term goal is a proxy hub that keeps updating itself so users do not need to manually hunt, test, and clean proxy lists again and again.</p>
          <p>EliteProxyHub is also built with protection in mind: public access is paginated, obvious scraper traffic is blocked, and bulk exports stay behind admin access.</p>
        </article>

        <aside class="contactPanel" id="contact">
          <h2>Contact</h2>
          <div class="contactList">
            <a class="contactLink" href="https://t.me/iflexelite" rel="noopener noreferrer"><span>Telegram</span><strong>@iflexelite</strong></a>
            <a class="contactLink" href="https://instagram.com/elite.sid" rel="noopener noreferrer"><span>Instagram</span><strong>elite.sid</strong></a>
          </div>
          <p class="note">Use these contacts for project-related messages, feedback, and collaboration requests.</p>
        </aside>
      </section>
    </div>
  </main>
</body>
</html>`;
}

async function route(request, env, ctx) {
  const url = new URL(request.url);
  if (url.pathname === "/") return htmlResponse(await renderApp(env, request));
  if (url.pathname === "/about" || url.pathname === "/contact") return htmlResponse(renderAboutPage(env));
  if (url.pathname === "/favicon.svg") return textResponse(favicon(), { contentType: "image/svg+xml; charset=UTF-8" });
  if (url.pathname === "/robots.txt") return textResponse("User-agent: *\nDisallow: /api/\n");
  if (url.pathname === "/api/stats") return handleApiStats(request, env, ctx);
  if (url.pathname === "/api/proxies") return handleApiProxies(request, env, ctx);
  if (url.pathname === "/api/refresh") return handleRefresh(request, env);
  if (url.pathname === "/api/import-verified") return handleImportVerified(request, env);
  if (url.pathname === "/api/import-store") return handleImportStore(request, env);
  if (url.pathname === "/api/export") return handleExport(request, env, ctx);
  return textResponse("Not found", { status: 404 });
}

export default {
  async fetch(request, env, ctx) {
    if (request.method === "OPTIONS") return textResponse("", { status: 204 });
    return route(request, env, ctx);
  },

  async scheduled(event, env, ctx) {
    if (workerRefreshEnabled(env)) ctx.waitUntil(refreshProxyStore(env, "cron"));
  }
};
