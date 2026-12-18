import { timingSafeEqual } from "node:crypto";
import { Redis } from "@upstash/redis";

export const SITE_PREFIX = "obrye";
export const PREVIEW_KEY_PREFIX = "obrye-preview";
export const SITE_NAME = "obrye.global";
export const TIMEZONE = "Europe/Oslo" as const;
export const KEY_TTL_SECONDS = 34_560_000;
export const MAX_RANGE_DAYS = 90;

const BOT_UA_MARKERS = [
  "bot",
  "crawler",
  "spider",
  "headless",
  "lighthouse",
  "facebookexternalhit",
  "linkedinbot",
  "whatsapp",
  "slackbot",
  "twitterbot",
  "curl",
  "wget",
  "python-requests",
  "go-http-client",
  "uptimerobot",
  "pingdom",
  "vercel-screenshot",
] as const;

export type GeoHealth = {
  ok: boolean;
  redisConfigured: boolean;
  redisReachable: boolean;
  lastHitAt: string | null;
  totalPageViews7d: number;
  totalPageViews30d: number;
  warning: string | null;
};

export type CountryCount = {
  country: string;
  count: number;
  percent: number;
};

export type RegionCount = {
  country: string;
  region: string;
  count: number;
  percent: number;
};

export type CityCount = {
  country: string;
  region: string;
  city: string;
  count: number;
  percent: number;
};

export type GeoBreakdown = {
  from: string;
  to: string;
  totalPageViews: number;
  countries: CountryCount[];
  regions: RegionCount[];
  cities: CityCount[];
};

export type GeoSummary = Omit<GeoBreakdown, "from" | "to">;

export type GeoEnvironment = {
  environment: string;
  keyPrefix: string;
};

type GeoStatsBase = {
  site: typeof SITE_NAME;
  metric: "geographical_page_views";
  timezone: typeof TIMEZONE;
  environment: string;
  keyPrefix: string;
  health: GeoHealth;
  rolling30d: GeoBreakdown;
};

export type GeoStats =
  | (GeoStatsBase & { weekly: GeoBreakdown })
  | (GeoStatsBase & { period: GeoBreakdown });

export type StatsAuthResult =
  | { ok: true }
  | { ok: false; status: 401 | 503; error: string };

type DailyCounts = {
  countries: Record<string, number>;
  regions: Record<string, number>;
  cities: Record<string, number>;
  total: number;
};

type RedisWrite =
  | { op: "hincrby"; key: string; field: string; increment: number }
  | { op: "expire"; key: string; seconds: number }
  | { op: "incr"; key: string }
  | { op: "set"; key: string; value: string };

const YMD_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export function resolveGeoEnvironment(): GeoEnvironment {
  const vercelEnv = process.env.VERCEL_ENV;
  if (vercelEnv === "production") {
    return { environment: "production", keyPrefix: SITE_PREFIX };
  }
  return {
    environment: vercelEnv || "development",
    keyPrefix: PREVIEW_KEY_PREFIX,
  };
}

export function resolveRedisCredentials(): { url: string; token: string } | null {
  const url = (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "").trim();
  const token = (process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "").trim();
  if (!url || !token) return null;
  return { url, token };
}

export function getRedis(): Redis | null {
  const credentials = resolveRedisCredentials();
  if (!credentials) return null;
  return new Redis(credentials);
}

export function osloDateString(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIMEZONE }).format(date);
}

export function isValidYmd(value: string): boolean {
  const match = YMD_PATTERN.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export function shiftYmd(ymd: string, days: number): string {
  const match = YMD_PATTERN.exec(ymd);
  if (!match) return ymd;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + days));
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function listDatesInclusive(from: string, to: string): string[] {
  if (!isValidYmd(from) || !isValidYmd(to) || from > to) return [];
  const dates: string[] = [];
  let cursor = from;
  while (cursor <= to && dates.length <= MAX_RANGE_DAYS + 40) {
    dates.push(cursor);
    const next = shiftYmd(cursor, 1);
    if (next === cursor) break;
    cursor = next;
  }
  return dates;
}

export function lastNDaysRange(days: number, today = osloDateString()): { from: string; to: string } {
  const span = Math.max(1, Math.floor(days));
  return { from: shiftYmd(today, -(span - 1)), to: today };
}

export function validateRange(from: string, to: string): string | null {
  if (!isValidYmd(from) || !isValidYmd(to)) {
    return "from and to must be valid YYYY-MM-DD dates";
  }
  if (from > to) return "from must be on or before to";
  const dayCount = listDatesInclusive(from, to).length;
  if (dayCount > MAX_RANGE_DAYS) return `date range must be ${MAX_RANGE_DAYS} days or fewer`;
  return null;
}

function headerRequestsPrefetch(value: string | null): boolean {
  if (!value) return false;
  return value
    .toLowerCase()
    .split(/[;,\s]+/)
    .filter(Boolean)
    .includes("prefetch");
}

export function shouldSkipHit(headers: Headers): boolean {
  const userAgent = headers.get("user-agent");
  if (userAgent === null || userAgent.trim() === "") return true;
  const normalizedAgent = userAgent.toLowerCase();
  if (BOT_UA_MARKERS.some((marker) => normalizedAgent.includes(marker))) return true;
  if (headerRequestsPrefetch(headers.get("purpose"))) return true;
  if (headerRequestsPrefetch(headers.get("sec-purpose"))) return true;
  const routerPrefetch = headers.get("next-router-prefetch");
  if (routerPrefetch !== null && routerPrefetch.trim() !== "" && routerPrefetch.trim() !== "0") {
    return true;
  }
  return false;
}

export function decodeGeoHeader(value: string | null): string {
  if (value === null) return "Unknown";
  const trimmed = value.trim();
  if (!trimmed) return "Unknown";
  try {
    const decoded = decodeURIComponent(trimmed).trim();
    return decoded || "Unknown";
  } catch {
    return "Unknown";
  }
}

export function extractGeo(headers: Headers): { country: string; region: string; city: string } {
  const countryRaw = headers.get("x-vercel-ip-country");
  const country = countryRaw && countryRaw.trim() ? countryRaw.trim().toUpperCase() : "Unknown";
  return {
    country,
    region: decodeGeoHeader(headers.get("x-vercel-ip-country-region")),
    city: decodeGeoHeader(headers.get("x-vercel-ip-city")),
  };
}

export function planGeoHit(headers: Headers, now = new Date()): RedisWrite[] | null {
  if (shouldSkipHit(headers)) return null;
  const geo = extractGeo(headers);
  const day = osloDateString(now);
  const { keyPrefix } = resolveGeoEnvironment();
  const countryKey = `${keyPrefix}:geo:country:${day}`;
  const regionKey = `${keyPrefix}:geo:region:${day}`;
  const cityKey = `${keyPrefix}:geo:city:${day}`;
  const totalKey = `${keyPrefix}:geo:total:${day}`;
  const metaKey = `${keyPrefix}:geo:meta:last_hit_at`;
  const regionField = `${geo.country}|${geo.region}`;
  const cityField = `${geo.country}|${geo.region}|${geo.city}`;
  return [
    { op: "hincrby", key: countryKey, field: geo.country, increment: 1 },
    { op: "expire", key: countryKey, seconds: KEY_TTL_SECONDS },
    { op: "hincrby", key: regionKey, field: regionField, increment: 1 },
    { op: "expire", key: regionKey, seconds: KEY_TTL_SECONDS },
    { op: "hincrby", key: cityKey, field: cityField, increment: 1 },
    { op: "expire", key: cityKey, seconds: KEY_TTL_SECONDS },
    { op: "incr", key: totalKey },
    { op: "expire", key: totalKey, seconds: KEY_TTL_SECONDS },
    { op: "set", key: metaKey, value: now.toISOString() },
  ];
}

function applyWrites(pipeline: ReturnType<Redis["pipeline"]>, writes: RedisWrite[]) {
  for (const write of writes) {
    switch (write.op) {
      case "hincrby":
        pipeline.hincrby(write.key, write.field, write.increment);
        break;
      case "expire":
        pipeline.expire(write.key, write.seconds);
        break;
      case "incr":
        pipeline.incr(write.key);
        break;
      case "set":
        pipeline.set(write.key, write.value);
        break;
    }
  }
}

export async function recordGeoHit(headers: Headers): Promise<void> {
  try {
    const writes = planGeoHit(headers);
    if (!writes) return;
    const redis = getRedis();
    if (!redis) return;
    const pipeline = redis.pipeline();
    applyWrites(pipeline, writes);
    await pipeline.exec();
  } catch {
    // Redis or network failures must not affect the visitor.
  }
}

export function pageViewPercent(count: number, totalPageViews: number): number {
  if (totalPageViews === 0) return 0;
  return Math.round((count / totalPageViews) * 1000) / 10;
}

function toCount(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
}

function toCountRecord(value: unknown): Record<string, number> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const counts: Record<string, number> = {};
  for (const [key, raw] of Object.entries(value)) {
    const count = toCount(raw);
    if (count > 0) counts[key] = count;
  }
  return counts;
}

function addCounts(target: Map<string, number>, counts: Record<string, number>) {
  for (const [key, count] of Object.entries(counts)) {
    if (count > 0) target.set(key, (target.get(key) ?? 0) + count);
  }
}

function parseRegionField(field: string): { country: string; region: string } {
  const separator = field.indexOf("|");
  if (separator === -1) return { country: field || "Unknown", region: "Unknown" };
  return {
    country: field.slice(0, separator) || "Unknown",
    region: field.slice(separator + 1) || "Unknown",
  };
}

function parseCityField(field: string): { country: string; region: string; city: string } {
  const first = field.indexOf("|");
  if (first === -1) return { country: field || "Unknown", region: "Unknown", city: "Unknown" };
  const second = field.indexOf("|", first + 1);
  if (second === -1) {
    return {
      country: field.slice(0, first) || "Unknown",
      region: field.slice(first + 1) || "Unknown",
      city: "Unknown",
    };
  }
  return {
    country: field.slice(0, first) || "Unknown",
    region: field.slice(first + 1, second) || "Unknown",
    city: field.slice(second + 1) || "Unknown",
  };
}

function byCountThenLabel<T extends { count: number }>(label: (item: T) => string) {
  return (left: T, right: T) => right.count - left.count || label(left).localeCompare(label(right), "en");
}

export function summarizeDailyGeo(days: DailyCounts[]): GeoSummary {
  const countries = new Map<string, number>();
  const regions = new Map<string, number>();
  const cities = new Map<string, number>();
  let totalPageViews = 0;

  for (const day of days) {
    totalPageViews += day.total;
    addCounts(countries, day.countries);
    addCounts(regions, day.regions);
    addCounts(cities, day.cities);
  }

  return {
    totalPageViews,
    countries: [...countries.entries()]
      .map(([country, count]) => ({
        country,
        count,
        percent: pageViewPercent(count, totalPageViews),
      }))
      .sort(byCountThenLabel((item) => item.country)),
    regions: [...regions.entries()]
      .map(([field, count]) => {
        const parsed = parseRegionField(field);
        return {
          country: parsed.country,
          region: parsed.region,
          count,
          percent: pageViewPercent(count, totalPageViews),
        };
      })
      .sort(byCountThenLabel((item) => `${item.country}|${item.region}`)),
    cities: [...cities.entries()]
      .map(([field, count]) => {
        const parsed = parseCityField(field);
        return {
          country: parsed.country,
          region: parsed.region,
          city: parsed.city,
          count,
          percent: pageViewPercent(count, totalPageViews),
        };
      })
      .sort(byCountThenLabel((item) => `${item.country}|${item.region}|${item.city}`)),
  };
}

export function summarizeGeo(input: DailyCounts): GeoSummary {
  return summarizeDailyGeo([input]);
}

function emptyBreakdown(range: { from: string; to: string }): GeoBreakdown {
  return {
    from: range.from,
    to: range.to,
    totalPageViews: 0,
    countries: [],
    regions: [],
    cities: [],
  };
}

function breakdownFor(byDay: Map<string, DailyCounts>, range: { from: string; to: string }): GeoBreakdown {
  const summary = summarizeDailyGeo(
    listDatesInclusive(range.from, range.to).map(
      (day) => byDay.get(day) ?? { countries: {}, regions: {}, cities: {}, total: 0 },
    ),
  );
  return { from: range.from, to: range.to, ...summary };
}

function uniqueDates(ranges: Array<{ from: string; to: string }>): string[] {
  const dates = new Set<string>();
  for (const range of ranges) {
    for (const day of listDatesInclusive(range.from, range.to)) dates.add(day);
  }
  return [...dates].sort();
}

async function loadGeoDays(
  redis: Redis,
  days: string[],
  keyPrefix: string,
): Promise<{
  byDay: Map<string, DailyCounts>;
  reachable: boolean;
  lastHitAt: string | null;
}> {
  const pipeline = redis.pipeline();
  for (const day of days) {
    pipeline.hgetall(`${keyPrefix}:geo:country:${day}`);
    pipeline.hgetall(`${keyPrefix}:geo:region:${day}`);
    pipeline.hgetall(`${keyPrefix}:geo:city:${day}`);
    pipeline.get(`${keyPrefix}:geo:total:${day}`);
  }
  pipeline.ping();
  pipeline.get(`${keyPrefix}:geo:meta:last_hit_at`);
  const results = (await pipeline.exec()) as unknown[];
  const expected = days.length * 4 + 2;
  if (!Array.isArray(results) || results.length < expected) {
    return { byDay: new Map(), reachable: false, lastHitAt: null };
  }

  const byDay = new Map<string, DailyCounts>();
  for (let index = 0; index < days.length; index += 1) {
    const offset = index * 4;
    byDay.set(days[index], {
      countries: toCountRecord(results[offset]),
      regions: toCountRecord(results[offset + 1]),
      cities: toCountRecord(results[offset + 2]),
      total: toCount(results[offset + 3]),
    });
  }

  const ping = results[days.length * 4];
  const lastHitRaw = results[days.length * 4 + 1];
  const lastHitAt = typeof lastHitRaw === "string" && lastHitRaw.trim() ? lastHitRaw : null;
  return {
    byDay,
    reachable: typeof ping === "string" && ping.toUpperCase() === "PONG",
    lastHitAt,
  };
}

function statsResponse(
  scope: GeoEnvironment,
  health: GeoHealth,
  selected: GeoBreakdown,
  rolling30d: GeoBreakdown,
  custom: boolean,
): GeoStats {
  const base: GeoStatsBase = {
    site: SITE_NAME,
    metric: "geographical_page_views",
    timezone: TIMEZONE,
    environment: scope.environment,
    keyPrefix: scope.keyPrefix,
    health,
    rolling30d,
  };
  if (custom) return { ...base, period: selected };
  return { ...base, weekly: selected };
}

export async function getGeoStats(input?: { from?: string; to?: string }): Promise<GeoStats> {
  const scope = resolveGeoEnvironment();
  const today = osloDateString();
  const weeklyRange = lastNDaysRange(7, today);
  const rollingRange = lastNDaysRange(30, today);
  const custom = Boolean(input?.from && input?.to);
  const selectedRange = custom ? { from: input!.from!, to: input!.to! } : weeklyRange;

  const unavailable = (health: GeoHealth) =>
    statsResponse(
      scope,
      health,
      emptyBreakdown(selectedRange),
      emptyBreakdown(rollingRange),
      custom,
    );

  let redis: Redis | null;
  try {
    redis = getRedis();
  } catch {
    return unavailable({
      ok: false,
      redisConfigured: true,
      redisReachable: false,
      lastHitAt: null,
      totalPageViews7d: 0,
      totalPageViews30d: 0,
      warning: "Redis is unreachable",
    });
  }

  if (!redis) {
    return unavailable({
      ok: false,
      redisConfigured: false,
      redisReachable: false,
      lastHitAt: null,
      totalPageViews7d: 0,
      totalPageViews30d: 0,
      warning: "Redis is not configured",
    });
  }

  try {
    const loaded = await loadGeoDays(
      redis,
      uniqueDates([selectedRange, weeklyRange, rollingRange]),
      scope.keyPrefix,
    );
    if (!loaded.reachable) {
      return unavailable({
        ok: false,
        redisConfigured: true,
        redisReachable: false,
        lastHitAt: null,
        totalPageViews7d: 0,
        totalPageViews30d: 0,
        warning: "Redis is unreachable",
      });
    }
    const weekly = breakdownFor(loaded.byDay, weeklyRange);
    const rolling30d = breakdownFor(loaded.byDay, rollingRange);
    const selected = custom ? breakdownFor(loaded.byDay, selectedRange) : weekly;
    return statsResponse(
      scope,
      {
        ok: true,
        redisConfigured: true,
        redisReachable: true,
        lastHitAt: loaded.lastHitAt,
        totalPageViews7d: weekly.totalPageViews,
        totalPageViews30d: rolling30d.totalPageViews,
        warning: null,
      },
      selected,
      rolling30d,
      custom,
    );
  } catch {
    return unavailable({
      ok: false,
      redisConfigured: true,
      redisReachable: false,
      lastHitAt: null,
      totalPageViews7d: 0,
      totalPageViews30d: 0,
      warning: "Redis is unreachable",
    });
  }
}

function tokensMatch(provided: string, expected: string): boolean {
  const providedBuffer = Buffer.from(provided);
  const expectedBuffer = Buffer.from(expected);
  if (providedBuffer.length !== expectedBuffer.length) {
    timingSafeEqual(expectedBuffer, expectedBuffer);
    return false;
  }
  return timingSafeEqual(providedBuffer, expectedBuffer);
}

export function authorizeStatsRequest(authorization: string | null): StatsAuthResult {
  const secret = process.env.GEO_STATS_TOKEN?.trim();
  if (!secret) {
    return { ok: false, status: 503, error: "GEO_STATS_TOKEN is not configured" };
  }
  const prefix = "Bearer ";
  if (!authorization || !authorization.startsWith(prefix) || !tokensMatch(authorization.slice(prefix.length), secret)) {
    return { ok: false, status: 401, error: "Unauthorized" };
  }
  return { ok: true };
}
