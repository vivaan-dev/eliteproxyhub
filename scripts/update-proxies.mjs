import net from "node:net";
import tls from "node:tls";

const WORKER_URL = (process.env.WORKER_URL || "https://eliteproxyhub.skybotsdeveloper.workers.dev").replace(/\/+$/, "");
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || process.env.ELITEPROXYHUB_ADMIN_TOKEN;
const MAX_TESTS = numberEnv("MAX_TESTS", 2500);
const VALIDATE_CONCURRENCY = numberEnv("VALIDATE_CONCURRENCY", 75);
const MAX_STORE_PROXIES = numberEnv("MAX_STORE_PROXIES", 75000);
const MAX_PAYLOAD_BYTES = numberEnv("MAX_PAYLOAD_BYTES", 23000000);
const SOURCE_CONCURRENCY = numberEnv("SOURCE_CONCURRENCY", 12);
const SOURCE_LINE_LIMIT = numberEnv("SOURCE_LINE_LIMIT", 12000);
const SOURCE_FEED_COUNT = numberEnv("SOURCE_FEED_COUNT", 0);
const TIMEOUT_MS = numberEnv("TIMEOUT_MS", 4500);
const VERIFIED_TTL_MS = 1000 * 60 * 60 * 24 * 7;
const STALE_TTL_MS = 1000 * 60 * 60 * 24 * 14;

const VALIDATION_ENDPOINTS = [
  { name: "example", host: "example.com", port: 80, path: "/", ok: [200] },
  { name: "gstatic", host: "www.gstatic.com", port: 80, path: "/generate_204", ok: [204] },
  { name: "cloudflare", host: "www.cloudflare.com", port: 80, path: "/cdn-cgi/trace", ok: [200, 301, 302] }
];

const SOURCES = [
  source("HTTP", "TheSpeedX/PROXY-List", "https://raw.githubusercontent.com/TheSpeedX/PROXY-List/master/http.txt", 7000, { sourceScore: 32 }),
  source("SOCKS4", "TheSpeedX/PROXY-List", "https://raw.githubusercontent.com/TheSpeedX/PROXY-List/master/socks4.txt", 7000, { sourceScore: 32 }),
  source("SOCKS5", "TheSpeedX/PROXY-List", "https://raw.githubusercontent.com/TheSpeedX/PROXY-List/master/socks5.txt", 7000, { sourceScore: 32 }),
  source("HTTP", "TheSpeedX/SOCKS-List", "https://raw.githubusercontent.com/TheSpeedX/SOCKS-List/master/http.txt", 7000, { sourceScore: 38 }),
  source("SOCKS4", "TheSpeedX/SOCKS-List", "https://raw.githubusercontent.com/TheSpeedX/SOCKS-List/master/socks4.txt", 7000, { sourceScore: 38 }),
  source("SOCKS5", "TheSpeedX/SOCKS-List", "https://raw.githubusercontent.com/TheSpeedX/SOCKS-List/master/socks5.txt", 7000, { sourceScore: 38 }),
  source("HTTP", "monosans/proxy-list", "https://raw.githubusercontent.com/monosans/proxy-list/main/proxies/http.txt", 7000, { sourceScore: 44 }),
  source("SOCKS4", "monosans/proxy-list", "https://raw.githubusercontent.com/monosans/proxy-list/main/proxies/socks4.txt", 7000, { sourceScore: 44 }),
  source("SOCKS5", "monosans/proxy-list", "https://raw.githubusercontent.com/monosans/proxy-list/main/proxies/socks5.txt", 7000, { sourceScore: 44 }),
  source("AUTO", "proxifly/free-proxy-list", "https://raw.githubusercontent.com/proxifly/free-proxy-list/main/proxies/all/data.txt", 9000, { sourceScore: 48 }),
  source("HTTP", "proxifly/free-proxy-list", "https://raw.githubusercontent.com/proxifly/free-proxy-list/main/proxies/protocols/http/data.txt", 7000, { sourceScore: 50 }),
  source("HTTPS", "proxifly/free-proxy-list", "https://raw.githubusercontent.com/proxifly/free-proxy-list/main/proxies/protocols/https/data.txt", 5000, { sourceScore: 50 }),
  source("SOCKS4", "proxifly/free-proxy-list", "https://raw.githubusercontent.com/proxifly/free-proxy-list/main/proxies/protocols/socks4/data.txt", 7000, { sourceScore: 50 }),
  source("SOCKS5", "proxifly/free-proxy-list", "https://raw.githubusercontent.com/proxifly/free-proxy-list/main/proxies/protocols/socks5/data.txt", 7000, { sourceScore: 50 }),
  source("AUTO", "iplocate/free-proxy-list", "https://raw.githubusercontent.com/iplocate/free-proxy-list/main/all-proxies.txt", 10000, { sourceScore: 50 }),
  source("HTTP", "iplocate/free-proxy-list", "https://raw.githubusercontent.com/iplocate/free-proxy-list/main/protocols/http.txt", 7000, { sourceScore: 50 }),
  source("HTTPS", "iplocate/free-proxy-list", "https://raw.githubusercontent.com/iplocate/free-proxy-list/main/protocols/https.txt", 5000, { sourceScore: 50 }),
  source("SOCKS4", "iplocate/free-proxy-list", "https://raw.githubusercontent.com/iplocate/free-proxy-list/main/protocols/socks4.txt", 7000, { sourceScore: 50 }),
  source("SOCKS5", "iplocate/free-proxy-list", "https://raw.githubusercontent.com/iplocate/free-proxy-list/main/protocols/socks5.txt", 7000, { sourceScore: 50 }),
  source("AUTO", "jetkai/proxy-list", "https://raw.githubusercontent.com/jetkai/proxy-list/main/online-proxies/txt/proxies.txt", 12000, { sourceScore: 55, rangeBytes: 350000 }),
  source("HTTP", "jetkai/proxy-list", "https://raw.githubusercontent.com/jetkai/proxy-list/main/online-proxies/txt/proxies-http.txt", 7000, { sourceScore: 55, rangeBytes: 220000 }),
  source("SOCKS4", "jetkai/proxy-list", "https://raw.githubusercontent.com/jetkai/proxy-list/main/online-proxies/txt/proxies-socks4.txt", 7000, { sourceScore: 55, rangeBytes: 220000 }),
  source("SOCKS5", "jetkai/proxy-list", "https://raw.githubusercontent.com/jetkai/proxy-list/main/online-proxies/txt/proxies-socks5.txt", 7000, { sourceScore: 55, rangeBytes: 220000 }),
  source("AUTO", "ProxyScrape v4", "https://api.proxyscrape.com/v4/free-proxy-list/get?request=display_proxies&proxy_format=protocolipport&format=text", 12000, { sourceScore: 52, rangeBytes: 260000 }),
  source("HTTP", "ProxyScrape v4", "https://api.proxyscrape.com/v4/free-proxy-list/get?request=display_proxies&protocol=http&proxy_format=protocolipport&format=text", 7000, { sourceScore: 52 }),
  source("HTTPS", "ProxyScrape v4", "https://api.proxyscrape.com/v4/free-proxy-list/get?request=display_proxies&protocol=https&proxy_format=protocolipport&format=text", 6000, { sourceScore: 52 }),
  source("SOCKS4", "ProxyScrape v4", "https://api.proxyscrape.com/v4/free-proxy-list/get?request=display_proxies&protocol=socks4&proxy_format=protocolipport&format=text", 7000, { sourceScore: 52 }),
  source("SOCKS5", "ProxyScrape v4", "https://api.proxyscrape.com/v4/free-proxy-list/get?request=display_proxies&protocol=socks5&proxy_format=protocolipport&format=text", 7000, { sourceScore: 52 }),
  source("AUTO", "Databay free proxy API", "https://databay.com/api/v1/proxy-list?format=txt&limit=10000", 10000, { sourceScore: 51 }),
  source("HTTP", "Databay free proxy API", "https://databay.com/api/v1/proxy-list?format=txt&protocol=http&limit=10000", 10000, { sourceScore: 51 }),
  source("HTTPS", "Databay free proxy API", "https://databay.com/api/v1/proxy-list?format=txt&protocol=https&limit=10000", 10000, { sourceScore: 51 }),
  source("SOCKS4", "Databay free proxy API", "https://databay.com/api/v1/proxy-list?format=txt&protocol=socks4&limit=10000", 10000, { sourceScore: 51 }),
  source("SOCKS5", "Databay free proxy API", "https://databay.com/api/v1/proxy-list?format=txt&protocol=socks5&limit=10000", 10000, { sourceScore: 51 }),
  source("AUTO", "dpangestuw/Free-Proxy", "https://raw.githubusercontent.com/dpangestuw/Free-Proxy/refs/heads/main/All_proxies.txt", 9000, { sourceScore: 48 }),
  source("HTTP", "dpangestuw/Free-Proxy", "https://raw.githubusercontent.com/dpangestuw/Free-Proxy/refs/heads/main/http_proxies.txt", 7000, { sourceScore: 48 }),
  source("SOCKS4", "dpangestuw/Free-Proxy", "https://raw.githubusercontent.com/dpangestuw/Free-Proxy/refs/heads/main/socks4_proxies.txt", 7000, { sourceScore: 48 }),
  source("SOCKS5", "dpangestuw/Free-Proxy", "https://raw.githubusercontent.com/dpangestuw/Free-Proxy/refs/heads/main/socks5_proxies.txt", 7000, { sourceScore: 48 }),
  source("HTTP", "vakhov/fresh-proxy-list", "https://raw.githubusercontent.com/vakhov/fresh-proxy-list/master/http.txt", 7000, { sourceScore: 46 }),
  source("SOCKS4", "vakhov/fresh-proxy-list", "https://raw.githubusercontent.com/vakhov/fresh-proxy-list/master/socks4.txt", 7000, { sourceScore: 46 }),
  source("SOCKS5", "vakhov/fresh-proxy-list", "https://raw.githubusercontent.com/vakhov/fresh-proxy-list/master/socks5.txt", 7000, { sourceScore: 46 }),
  source("HTTP", "ErcinDedeoglu/proxies", "https://raw.githubusercontent.com/ErcinDedeoglu/proxies/main/proxies/http.txt", 7000, { sourceScore: 35 }),
  source("SOCKS4", "ErcinDedeoglu/proxies", "https://raw.githubusercontent.com/ErcinDedeoglu/proxies/main/proxies/socks4.txt", 7000, { sourceScore: 35 }),
  source("SOCKS5", "ErcinDedeoglu/proxies", "https://raw.githubusercontent.com/ErcinDedeoglu/proxies/main/proxies/socks5.txt", 7000, { sourceScore: 35 }),
  source("HTTP", "ALIILAPRO/Proxy", "https://raw.githubusercontent.com/ALIILAPRO/Proxy/main/http.txt", 7000, { sourceScore: 35 }),
  source("SOCKS4", "ALIILAPRO/Proxy", "https://raw.githubusercontent.com/ALIILAPRO/Proxy/main/socks4.txt", 7000, { sourceScore: 35 }),
  source("SOCKS5", "ALIILAPRO/Proxy", "https://raw.githubusercontent.com/ALIILAPRO/Proxy/main/socks5.txt", 7000, { sourceScore: 35 }),
  source("HTTP", "Zaeem20/FREE_PROXIES_LIST", "https://raw.githubusercontent.com/Zaeem20/FREE_PROXIES_LIST/master/http.txt", 7000, { sourceScore: 30 }),
  source("HTTPS", "Zaeem20/FREE_PROXIES_LIST", "https://raw.githubusercontent.com/Zaeem20/FREE_PROXIES_LIST/master/https.txt", 5000, { sourceScore: 30 }),
  source("SOCKS4", "Zaeem20/FREE_PROXIES_LIST", "https://raw.githubusercontent.com/Zaeem20/FREE_PROXIES_LIST/master/socks4.txt", 7000, { sourceScore: 30 }),
  source("SOCKS5", "Zaeem20/FREE_PROXIES_LIST", "https://raw.githubusercontent.com/Zaeem20/FREE_PROXIES_LIST/master/socks5.txt", 7000, { sourceScore: 30 }),
  source("HTTP", "ProxyScraper/ProxyScraper", "https://raw.githubusercontent.com/ProxyScraper/ProxyScraper/main/http.txt", 7000, { sourceScore: 37 }),
  source("SOCKS4", "ProxyScraper/ProxyScraper", "https://raw.githubusercontent.com/ProxyScraper/ProxyScraper/main/socks4.txt", 7000, { sourceScore: 37 }),
  source("SOCKS5", "ProxyScraper/ProxyScraper", "https://raw.githubusercontent.com/ProxyScraper/ProxyScraper/main/socks5.txt", 7000, { sourceScore: 37 }),
  source("HTTPS", "r00tee/Proxy-List", "https://raw.githubusercontent.com/r00tee/Proxy-List/main/Https.txt", 7000, { sourceScore: 39 }),
  source("SOCKS4", "r00tee/Proxy-List", "https://raw.githubusercontent.com/r00tee/Proxy-List/main/Socks4.txt", 7000, { sourceScore: 39 }),
  source("SOCKS5", "r00tee/Proxy-List", "https://raw.githubusercontent.com/r00tee/Proxy-List/main/Socks5.txt", 7000, { sourceScore: 39 }),
  source("HTTP", "fyvri/fresh-proxy-list", "https://raw.githubusercontent.com/fyvri/fresh-proxy-list/archive/storage/classic/http.txt", 1200, { sourceScore: 42, rangeBytes: 90000 }),
  source("HTTPS", "fyvri/fresh-proxy-list", "https://raw.githubusercontent.com/fyvri/fresh-proxy-list/archive/storage/classic/https.txt", 1200, { sourceScore: 42, rangeBytes: 90000 }),
  source("SOCKS4", "fyvri/fresh-proxy-list", "https://raw.githubusercontent.com/fyvri/fresh-proxy-list/archive/storage/classic/socks4.txt", 1200, { sourceScore: 42, rangeBytes: 90000 }),
  source("SOCKS5", "fyvri/fresh-proxy-list", "https://raw.githubusercontent.com/fyvri/fresh-proxy-list/archive/storage/classic/socks5.txt", 1200, { sourceScore: 42, rangeBytes: 90000 }),
  source("HTTP", "gfpcom/free-proxy-list", "https://raw.githubusercontent.com/wiki/gfpcom/free-proxy-list/lists/http.txt", 3500, { sourceScore: 33, rangeBytes: 180000 }),
  source("HTTPS", "gfpcom/free-proxy-list", "https://raw.githubusercontent.com/wiki/gfpcom/free-proxy-list/lists/https.txt", 3500, { sourceScore: 33, rangeBytes: 180000 }),
  source("SOCKS4", "gfpcom/free-proxy-list", "https://raw.githubusercontent.com/wiki/gfpcom/free-proxy-list/lists/socks4.txt", 3500, { sourceScore: 33, rangeBytes: 180000 }),
  source("SOCKS5", "gfpcom/free-proxy-list", "https://raw.githubusercontent.com/wiki/gfpcom/free-proxy-list/lists/socks5.txt", 3500, { sourceScore: 33, rangeBytes: 180000 }),
  source("HTTPS", "roosterkid/openproxylist", "https://raw.githubusercontent.com/roosterkid/openproxylist/main/HTTPS_RAW.txt", 7000, { sourceScore: 31 }),
  source("SOCKS4", "roosterkid/openproxylist", "https://raw.githubusercontent.com/roosterkid/openproxylist/main/SOCKS4_RAW.txt", 7000, { sourceScore: 31 }),
  source("SOCKS5", "roosterkid/openproxylist", "https://raw.githubusercontent.com/roosterkid/openproxylist/main/SOCKS5_RAW.txt", 7000, { sourceScore: 31 }),
  source("AUTO", "ShiftyTR/Proxy-List", "https://raw.githubusercontent.com/ShiftyTR/Proxy-List/master/proxy.txt", 5000, { sourceScore: 34 }),
  source("SOCKS4", "ShiftyTR/Proxy-List", "https://raw.githubusercontent.com/ShiftyTR/Proxy-List/master/socks4.txt", 5000, { sourceScore: 36 }),
  source("SOCKS5", "ShiftyTR/Proxy-List", "https://raw.githubusercontent.com/ShiftyTR/Proxy-List/master/socks5.txt", 5000, { sourceScore: 36 }),
  source("HTTP", "rdavydov/proxy-list", "https://raw.githubusercontent.com/rdavydov/proxy-list/main/proxies/http.txt", 7000, { sourceScore: 38 }),
  source("SOCKS4", "rdavydov/proxy-list", "https://raw.githubusercontent.com/rdavydov/proxy-list/main/proxies/socks4.txt", 7000, { sourceScore: 38 }),
  source("SOCKS5", "rdavydov/proxy-list", "https://raw.githubusercontent.com/rdavydov/proxy-list/main/proxies/socks5.txt", 7000, { sourceScore: 38 }),
  source("AUTO", "andigwandi/free-proxy", "https://raw.githubusercontent.com/andigwandi/free-proxy/main/proxy_list.txt", 7000, { sourceScore: 34 }),
  source("AUTO", "almroot/proxylist", "https://raw.githubusercontent.com/almroot/proxylist/master/list.txt", 7000, { sourceScore: 30 }),
  source("HTTP", "sunny9577/proxy-scraper", "https://raw.githubusercontent.com/sunny9577/proxy-scraper/master/proxies.txt", 7000, { sourceScore: 28 }),
  source("HTTP", "MuRongPIG/Proxy-Master", "https://raw.githubusercontent.com/MuRongPIG/Proxy-Master/main/http.txt", 7000, { sourceScore: 22 }),
  source("SOCKS4", "MuRongPIG/Proxy-Master", "https://raw.githubusercontent.com/MuRongPIG/Proxy-Master/main/socks4.txt", 7000, { sourceScore: 22 }),
  source("SOCKS5", "MuRongPIG/Proxy-Master", "https://raw.githubusercontent.com/MuRongPIG/Proxy-Master/main/socks5.txt", 7000, { sourceScore: 22 }),
  source("HTTP", "proxy4parsing/proxy-list", "https://raw.githubusercontent.com/proxy4parsing/proxy-list/main/http.txt", 7000, { sourceScore: 34 }),
  source("HTTP", "clarketm/proxy-list", "https://raw.githubusercontent.com/clarketm/proxy-list/master/proxy-list-raw.txt", 2000, { sourceScore: 24 }),
  source("SOCKS5", "hookzof/socks5_list", "https://raw.githubusercontent.com/hookzof/socks5_list/master/proxy.txt", 7000, { sourceScore: 34 }),
  source("HTTP", "openproxylist.xyz", "https://api.openproxylist.xyz/http.txt", 2500, { sourceScore: 26 }),
  source("HTTPS", "openproxylist.xyz", "https://api.openproxylist.xyz/https.txt", 2500, { sourceScore: 26 }),
  source("SOCKS4", "openproxylist.xyz", "https://api.openproxylist.xyz/socks4.txt", 2500, { sourceScore: 26 }),
  source("SOCKS5", "openproxylist.xyz", "https://api.openproxylist.xyz/socks5.txt", 2500, { sourceScore: 26 }),
  source("HTTP", "ProxyScrape v2", "https://api.proxyscrape.com/v2/?request=displayproxies&protocol=http&timeout=10000&country=all&ssl=all&anonymity=all", 7000, { sourceScore: 34 }),
  source("SOCKS4", "ProxyScrape v2", "https://api.proxyscrape.com/v2/?request=displayproxies&protocol=socks4&timeout=10000&country=all", 7000, { sourceScore: 34 }),
  source("SOCKS5", "ProxyScrape v2", "https://api.proxyscrape.com/v2/?request=displayproxies&protocol=socks5&timeout=10000&country=all", 7000, { sourceScore: 34 })
];

if (!ADMIN_TOKEN) {
  throw new Error("Missing ADMIN_TOKEN / ELITEPROXYHUB_ADMIN_TOKEN secret.");
}

const startedAt = Date.now();
const previous = await loadCurrentStore();
const sourceCandidates = await fetchSourceCandidates();
const merged = mergeCandidates(previous, sourceCandidates);
const batch = selectValidationBatch(merged, MAX_TESTS);
console.log(`Loaded previous=${previous.length}, sourceCandidates=${sourceCandidates.length}, merged=${merged.length}, validating=${batch.length}`);

const validationResults = await runLimited(batch, VALIDATE_CONCURRENCY, validateProxy);
const resultMap = new Map(validationResults.map((record) => [keyOf(record), record]));
const proxies = buildStoreProxies(merged, resultMap);
const payload = {
  brand: "EliteProxyHub",
  updatedAt: new Date().toISOString(),
  refreshReason: "github-actions",
  sourceFeedCount: Math.max(SOURCES.length, SOURCE_FEED_COUNT),
  validation: {
    checked: validationResults.length,
    passed: validationResults.filter((record) => record.passedCount > 0).length,
    strict: validationResults.filter((record) => record.passedCount >= 2).length,
    checkedAt: new Date().toISOString(),
    selected: { githubActions: validationResults.length }
  },
  validationEndpoints: VALIDATION_ENDPOINTS.map((endpoint) => ({ name: endpoint.name, url: `http://${endpoint.host}${endpoint.path}` })),
  proxies,
  errors: []
};
trimPayloadToBytes(payload, MAX_PAYLOAD_BYTES);

const imported = await postStore(payload);
console.log(JSON.stringify({
  uploaded: true,
  candidatePool: imported.candidatePool,
  counts: imported.counts,
  checked: payload.validation.checked,
  passed: payload.validation.passed,
  ms: Date.now() - startedAt
}, null, 2));

function source(type, name, url, limit = SOURCE_LINE_LIMIT, options = {}) {
  return { type, name, url, limit, ...options };
}

function numberEnv(name, fallback) {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

async function loadCurrentStore() {
  try {
    const response = await fetch(`${WORKER_URL}/api/export?format=json&category=all`, {
      headers: adminHeaders(),
      signal: AbortSignal.timeout(45000)
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const rows = await response.json();
    return Array.isArray(rows) ? rows.map(fromExistingProxy).filter(Boolean) : [];
  } catch (error) {
    console.warn(`Could not load current store: ${error.message}`);
    return [];
  }
}

async function fetchSourceCandidates() {
  const lists = await runLimited(SOURCES, SOURCE_CONCURRENCY, async (source) => {
    try {
      const text = await fetchTextSource(source);
      const out = [];
      const limit = Math.min(numeric(source.limit, SOURCE_LINE_LIMIT), SOURCE_LINE_LIMIT);
      for (const line of text.split(/\r?\n/)) {
        if (out.length >= limit) break;
        for (const token of proxyTokens(line)) {
          if (out.length >= limit) break;
          const parsed = normalizeHostPort(token);
          if (!parsed) continue;
          const type = source.type === "AUTO" ? typeFromLine(token, "HTTP") : source.type;
          out.push(candidate({
            type,
            ip: parsed.ip,
            port: parsed.port,
            source: "public",
            sourceName: source.name,
            status: "Pending",
            score: numeric(source.sourceScore, sourceScore(source.name)),
            responseTime: 9999
          }));
        }
      }
      console.log(`${source.name} ${source.type}: ${out.length}`);
      return out;
    } catch (error) {
      console.warn(`${source.name} ${source.type}: ${error.message}`);
      return [];
    }
  });
  return lists.flat();
}

async function fetchTextSource(source) {
  const headers = {
    "User-Agent": "EliteProxyHubActions/1.0",
    "Accept": "text/plain, text/csv, application/json;q=0.8, */*;q=0.5"
  };
  if (numeric(source.rangeBytes, 0) > 0) headers.Range = `bytes=0-${Math.floor(source.rangeBytes) - 1}`;

  let response = await fetch(source.url, {
    headers,
    signal: AbortSignal.timeout(30000)
  });

  if (response.status === 416 && headers.Range) {
    delete headers.Range;
    response = await fetch(source.url, {
      headers,
      signal: AbortSignal.timeout(30000)
    });
  }

  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.text();
}

function proxyTokens(line) {
  const value = String(line || "").trim();
  if (!value || value.startsWith("#")) return [];
  if (normalizeHostPort(value)) return [value];
  return [...value.matchAll(/(?:https?:\/\/|socks4a?:\/\/|socks5h?:\/\/)?\d{1,3}(?:\.\d{1,3}){3}:\d{2,5}/ig)].map((match) => match[0]);
}

function mergeCandidates(previous, fresh) {
  const map = new Map();
  for (const item of fresh) map.set(keyOf(item), item);
  for (const item of previous) {
    const key = keyOf(item);
    const existing = map.get(key);
    if (!existing || rankCategory(item.category) < rankCategory(existing.category) || item.score > existing.score) {
      map.set(key, { ...existing, ...item });
    }
  }
  return [...map.values()]
    .sort((a, b) => rankCategory(a.category) - rankCategory(b.category) || b.score - a.score || a.display.localeCompare(b.display))
    .slice(0, MAX_STORE_PROXIES);
}

function selectValidationBatch(candidates, limit) {
  const selected = [];
  const seen = new Set();
  const now = Date.now();
  const lists = [
    candidates.filter((item) => item.verifiedAt && now - Date.parse(item.checkedAt || item.verifiedAt) > 1000 * 60 * 60 * 6),
    candidates.filter((item) => item.type === "HTTPS" && !item.verifiedAt),
    candidates.filter((item) => (item.type === "SOCKS4" || item.type === "SOCKS5") && !item.verifiedAt),
    candidates.filter((item) => !item.verifiedAt && item.category !== "worst"),
    candidates.filter((item) => item.category === "average" || item.category === "normal"),
    candidates.filter((item) => item.category === "worst")
  ];
  for (const list of lists) {
    for (const item of list) {
      if (selected.length >= limit) return selected;
      const key = keyOf(item);
      if (seen.has(key)) continue;
      seen.add(key);
      selected.push(item);
    }
  }
  return selected;
}

function buildStoreProxies(candidates, resultMap) {
  const now = Date.now();
  const rows = [];
  for (const item of candidates) {
    const record = resultMap.get(keyOf(item));
    const proxy = record ? applyValidation(item, record) : preserveProxy(item, now);
    rows.push(proxy);
  }
  return rows
    .sort((a, b) => rankCategory(a.category) - rankCategory(b.category) || b.score - a.score || a.responseTime - b.responseTime || a.display.localeCompare(b.display))
    .slice(0, MAX_STORE_PROXIES);
}

function applyValidation(item, record) {
  const passed = record.passedCount > 0;
  const verifiedAt = passed ? record.verifiedAt : item.verifiedAt || null;
  const checkedAt = record.lastCheckedAt;
  const responseTime = passed ? record.averageMs : item.responseTime;
  const base = {
    ...item,
    responseTime,
    status: passed ? "Verified" : "Failed",
    verifiedAt,
    checkedAt,
    passedCount: record.passedCount,
    passedEndpoints: record.passedEndpoints,
    failedEndpoints: record.failedEndpoints
  };
  base.category = passed ? categoryFor(base) : item.verifiedAt && Date.now() - Date.parse(item.verifiedAt) <= STALE_TTL_MS ? categoryFor(item) : "worst";
  base.score = scoreFor(base);
  return publicRow(base);
}

function preserveProxy(item, now) {
  const verifiedAge = item.verifiedAt ? now - Date.parse(item.verifiedAt) : Infinity;
  const out = { ...item };
  if (verifiedAge <= STALE_TTL_MS) {
    out.category = categoryFor(out);
    out.status = verifiedAge <= VERIFIED_TTL_MS ? "Verified" : "Recently Verified";
  } else if (!item.verifiedAt && item.category !== "worst") {
    out.category = "pending";
    out.status = "Pending";
  } else {
    out.category = "worst";
    out.status = "Failed";
  }
  out.score = scoreFor(out);
  return publicRow(out);
}

function publicRow(item) {
  return {
    type: item.type,
    ip: item.ip,
    port: item.port,
    display: displayOf(item),
    category: item.category,
    score: Math.round(clamp(item.score, 0, 100)),
    responseTime: numeric(item.responseTime, 9999),
    anonymity: item.anonymity || (item.verifiedAt ? "Verified" : "Unknown"),
    status: item.status,
    source: item.source || "public",
    sourceName: item.sourceName || item.source || "public",
    verifiedAt: item.verifiedAt || null,
    checkedAt: item.checkedAt || null,
    passedEndpoints: item.passedEndpoints || []
  };
}

async function postStore(payload) {
  const body = JSON.stringify(payload);
  const response = await fetch(`${WORKER_URL}/api/import-store`, {
    method: "POST",
    headers: { ...adminHeaders(), "Content-Type": "application/json" },
    body,
    signal: AbortSignal.timeout(60000)
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`Import failed HTTP ${response.status}: ${text}`);
  return JSON.parse(text);
}

function trimPayloadToBytes(payload, maxBytes) {
  let body = JSON.stringify(payload);
  if (Buffer.byteLength(body) <= maxBytes) return;

  const original = payload.proxies.length;
  let low = 0;
  let high = payload.proxies.length;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    const candidatePayload = { ...payload, proxies: payload.proxies.slice(0, mid) };
    body = JSON.stringify(candidatePayload);
    if (Buffer.byteLength(body) <= maxBytes) low = mid;
    else high = mid - 1;
  }

  payload.proxies = payload.proxies.slice(0, low);
  console.warn(`Trimmed payload proxies from ${original} to ${payload.proxies.length} to stay under ${maxBytes} bytes.`);
}

function adminHeaders() {
  return {
    "Authorization": `Bearer ${ADMIN_TOKEN}`,
    "User-Agent": "EliteProxyHubActions/1.0",
    "Accept": "application/json"
  };
}

function fromExistingProxy(raw) {
  const parsed = normalizeHostPort(raw.display || `${raw.ip}:${raw.port}`);
  if (!parsed) return null;
  return candidate({
    type: normalizeType(raw.type),
    ip: parsed.ip,
    port: parsed.port,
    source: raw.source || "public",
    sourceName: raw.sourceName || raw.source || "public",
    category: raw.category,
    status: raw.status,
    score: numeric(raw.score, 20),
    responseTime: numeric(raw.responseTime, 9999),
    anonymity: raw.anonymity || "Unknown",
    verifiedAt: raw.verifiedAt || null,
    checkedAt: raw.checkedAt || null,
    passedEndpoints: Array.isArray(raw.passedEndpoints) ? raw.passedEndpoints : []
  });
}

function candidate(input) {
  return {
    ...input,
    type: normalizeType(input.type),
    port: Number(input.port),
    display: `${normalizeType(input.type).toLowerCase()}://${input.ip}:${Number(input.port)}`,
    category: input.category || "pending",
    score: numeric(input.score, 20),
    responseTime: numeric(input.responseTime, 9999)
  };
}

async function validateProxy(proxy) {
  const results = [];
  for (const endpoint of VALIDATION_ENDPOINTS) {
    results.push(await testProxyEndpoint(proxy, endpoint));
  }
  const passed = results.filter((result) => result.ok);
  const now = new Date().toISOString();
  return {
    type: proxy.type,
    ip: proxy.ip,
    port: proxy.port,
    lastCheckedAt: now,
    verifiedAt: passed.length ? now : null,
    passedCount: passed.length,
    passedEndpoints: passed.map((result) => result.name),
    failedEndpoints: results.filter((result) => !result.ok).map((result) => result.name),
    averageMs: passed.length ? Math.round(passed.reduce((sum, result) => sum + result.ms, 0) / passed.length) : 9999,
    results
  };
}

async function testProxyEndpoint(proxy, endpoint) {
  try {
    return await withTimeout(async () => {
      if (proxy.type === "SOCKS5") return testSocks5(proxy, endpoint);
      if (proxy.type === "SOCKS4") return testSocks4(proxy, endpoint);
      if (proxy.type === "HTTPS") return testHttps(proxy, endpoint);
      return testHttp(proxy, endpoint);
    }, TIMEOUT_MS + 1000);
  } catch (error) {
    return { name: endpoint.name, ok: false, code: 0, ms: TIMEOUT_MS, error: error.message };
  }
}

async function testHttp(proxy, endpoint) {
  const started = Date.now();
  const socket = await openSocket(proxy.ip, proxy.port);
  try {
    socket.write([
      `GET http://${endpoint.host}${endpoint.path} HTTP/1.1`,
      `Host: ${endpoint.host}`,
      "User-Agent: EliteProxyHubValidator/1.0",
      "Connection: close",
      "",
      ""
    ].join("\r\n"));
    const header = await readHeader(socket);
    const code = httpStatus(header);
    return { name: `${endpoint.name}_http`, ok: endpointOk(code, endpoint), code, ms: Date.now() - started };
  } finally {
    socket.destroy();
  }
}

async function testHttps(proxy, endpoint) {
  const started = Date.now();
  const socket = await openSocket(proxy.ip, proxy.port);
  try {
    socket.write([
      `CONNECT ${endpoint.host}:443 HTTP/1.1`,
      `Host: ${endpoint.host}:443`,
      "User-Agent: EliteProxyHubValidator/1.0",
      "Proxy-Connection: close",
      "",
      ""
    ].join("\r\n"));
    const tunnel = await readHeader(socket);
    const tunnelCode = httpStatus(tunnel);
    if (tunnelCode < 200 || tunnelCode >= 300) return { name: `${endpoint.name}_connect`, ok: false, code: tunnelCode, ms: Date.now() - started };
    const secure = tls.connect({ socket, servername: endpoint.host, rejectUnauthorized: false });
    try {
      await withTimeout(() => once(secure, "secureConnect"), TIMEOUT_MS);
      secure.write([
        `GET ${endpoint.path} HTTP/1.1`,
        `Host: ${endpoint.host}`,
        "User-Agent: EliteProxyHubValidator/1.0",
        "Connection: close",
        "",
        ""
      ].join("\r\n"));
      const header = await readHeader(secure);
      const code = httpStatus(header);
      return { name: `${endpoint.name}_https`, ok: endpointOk(code, endpoint), code, ms: Date.now() - started };
    } finally {
      secure.destroy();
    }
  } finally {
    socket.destroy();
  }
}

async function testSocks5(proxy, endpoint) {
  const started = Date.now();
  const socket = await openSocket(proxy.ip, proxy.port);
  try {
    socket.write(Buffer.from([0x05, 0x01, 0x00]));
    const hello = await readBytes(socket, 2);
    if (hello[0] !== 0x05 || hello[1] !== 0x00) return { name: endpoint.name, ok: false, code: 0, ms: Date.now() - started };
    const host = Buffer.from(endpoint.host);
    socket.write(Buffer.concat([Buffer.from([0x05, 0x01, 0x00, 0x03, host.length]), host, Buffer.from([endpoint.port >> 8, endpoint.port & 0xff])]));
    const reply = await readBytes(socket, 5);
    if (reply[0] !== 0x05 || reply[1] !== 0x00) return { name: endpoint.name, ok: false, code: 0, ms: Date.now() - started };
    await drainSocks5Reply(socket, reply);
    socket.write(httpOriginRequest(endpoint));
    const header = await readHeader(socket);
    const code = httpStatus(header);
    return { name: `${endpoint.name}_socks5`, ok: endpointOk(code, endpoint), code, ms: Date.now() - started };
  } finally {
    socket.destroy();
  }
}

async function drainSocks5Reply(socket, head) {
  const atyp = head[3];
  if (atyp === 0x01) await readBytes(socket, 5);
  else if (atyp === 0x03) await readBytes(socket, head[4] + 2);
  else if (atyp === 0x04) await readBytes(socket, 17);
}

async function testSocks4(proxy, endpoint) {
  const started = Date.now();
  const socket = await openSocket(proxy.ip, proxy.port);
  try {
    const host = Buffer.from(endpoint.host);
    socket.write(Buffer.concat([
      Buffer.from([0x04, 0x01, endpoint.port >> 8, endpoint.port & 0xff, 0x00, 0x00, 0x00, 0x01, 0x00]),
      host,
      Buffer.from([0x00])
    ]));
    const reply = await readBytes(socket, 8);
    if (reply[1] !== 0x5a) return { name: endpoint.name, ok: false, code: 0, ms: Date.now() - started };
    socket.write(httpOriginRequest(endpoint));
    const header = await readHeader(socket);
    const code = httpStatus(header);
    return { name: `${endpoint.name}_socks4`, ok: endpointOk(code, endpoint), code, ms: Date.now() - started };
  } finally {
    socket.destroy();
  }
}

function httpOriginRequest(endpoint) {
  return [
    `GET ${endpoint.path} HTTP/1.1`,
    `Host: ${endpoint.host}`,
    "User-Agent: EliteProxyHubValidator/1.0",
    "Connection: close",
    "",
    ""
  ].join("\r\n");
}

function openSocket(host, port) {
  return new Promise((resolve, reject) => {
    const socket = net.connect({ host, port });
    const timer = setTimeout(() => {
      socket.destroy();
      reject(new Error("socket timeout"));
    }, TIMEOUT_MS);
    socket.once("connect", () => {
      clearTimeout(timer);
      resolve(socket);
    });
    socket.once("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
  });
}

function readHeader(socket) {
  return new Promise((resolve, reject) => {
    let text = "";
    const timer = setTimeout(() => cleanup(new Error("read timeout")), TIMEOUT_MS);
    function onData(chunk) {
      text += chunk.toString("latin1");
      if (text.includes("\r\n\r\n") || text.length > 8192) cleanup(null, text);
    }
    function onError(error) { cleanup(error); }
    function cleanup(error, value) {
      clearTimeout(timer);
      socket.off("data", onData);
      socket.off("error", onError);
      if (error) reject(error);
      else resolve(value || text);
    }
    socket.on("data", onData);
    socket.once("error", onError);
  });
}

function readBytes(socket, length) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    const timer = setTimeout(() => cleanup(new Error("read timeout")), TIMEOUT_MS);
    function onData(chunk) {
      chunks.push(chunk);
      total += chunk.length;
      if (total >= length) cleanup(null, Buffer.concat(chunks, total));
    }
    function onError(error) { cleanup(error); }
    function cleanup(error, value) {
      clearTimeout(timer);
      socket.off("data", onData);
      socket.off("error", onError);
      if (error) reject(error);
      else resolve(value);
    }
    socket.on("data", onData);
    socket.once("error", onError);
  });
}

function once(emitter, event) {
  return new Promise((resolve, reject) => {
    emitter.once(event, resolve);
    emitter.once("error", reject);
  });
}

async function withTimeout(fn, ms) {
  return Promise.race([
    fn(),
    new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms))
  ]);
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

function normalizeHostPort(line) {
  const value = String(line || "").trim();
  if (!value || value.startsWith("#")) return null;
  const withoutProtocol = value.replace(/^(https?|socks4a?|socks5h?):\/\//i, "");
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

function normalizeType(type) {
  const value = String(type || "HTTP").toUpperCase();
  if (value.includes("SOCKS5")) return "SOCKS5";
  if (value.includes("SOCKS4")) return "SOCKS4";
  if (value.includes("HTTPS") || value.includes("CONNECT")) return "HTTPS";
  return "HTTP";
}

function typeFromLine(line, fallback = "HTTP") {
  const value = String(line || "").trim().toLowerCase();
  if (value.startsWith("socks5://") || value.startsWith("socks5h://")) return "SOCKS5";
  if (value.startsWith("socks4://") || value.startsWith("socks4a://")) return "SOCKS4";
  if (value.startsWith("https://")) return "HTTPS";
  if (value.startsWith("http://")) return "HTTP";
  return normalizeType(fallback);
}

function categoryFor(item) {
  if (!item.verifiedAt) return item.category || "pending";
  const age = Date.now() - Date.parse(item.verifiedAt);
  if (age > STALE_TTL_MS) return "worst";
  const latency = numeric(item.responseTime, 9999);
  if (age <= VERIFIED_TTL_MS) {
    if (latency <= 250) return "best";
    if (latency <= 900) return "normal";
    return "average";
  }
  return "average";
}

function scoreFor(item) {
  if (item.category === "worst") return 12;
  if (!item.verifiedAt) return numeric(item.score, 20);
  const latency = numeric(item.responseTime, 9999);
  let score = 58 + Math.min(24, numeric(item.passedCount, item.passedEndpoints?.length || 1) * 12);
  if (latency <= 100) score += 18;
  else if (latency <= 250) score += 15;
  else if (latency <= 500) score += 10;
  else if (latency <= 900) score += 6;
  else if (latency <= 1500) score += 2;
  else score -= 8;
  if (Date.now() - Date.parse(item.verifiedAt) > VERIFIED_TTL_MS) score = Math.min(score, 62);
  return clamp(score, 0, 100);
}

function sourceScore(name) {
  if (/databay|proxyscrape|jetkai|proxifly|iplocate/i.test(name)) return 50;
  if (/monosans|SpeedX|vakhov|dpangestuw/i.test(name)) return 42;
  if (/ProxyScraper|r00tee|rdavydov|fyvri/i.test(name)) return 36;
  return 28;
}

function rankCategory(category) {
  return { best: 0, normal: 1, average: 2, pending: 3, worst: 4 }[category] ?? 5;
}

function keyOf(item) {
  return `${normalizeType(item.type)}|${item.ip}|${Number(item.port)}`;
}

function displayOf(item) {
  return `${normalizeType(item.type).toLowerCase()}://${item.ip}:${Number(item.port)}`;
}

function endpointOk(code, endpoint) {
  return endpoint.ok?.includes(code) || (code >= 200 && code < 400);
}

function httpStatus(text) {
  const match = String(text || "").match(/^HTTP\/\d(?:\.\d)?\s+(\d{3})/i);
  return match ? Number(match[1]) : 0;
}

function numeric(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}
