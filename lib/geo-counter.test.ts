import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { GET as geoStats } from "../app/api/geo-stats/route";
import { POST as geoHit } from "../app/api/geo-hit/route";
import {
  KEY_TTL_SECONDS,
  SITE_PREFIX,
  authorizeStatsRequest,
  extractGeo,
  getGeoStats,
  getRedis,
  listDatesInclusive,
  osloDateString,
  planGeoHit,
  resolveGeoEnvironment,
  resolveRedisCredentials,
  shouldSkipHit,
  summarizeDailyGeo,
  summarizeGeo,
  validateRange,
} from "./geo-counter";

const REDIS_ENV_KEYS = [
  "UPSTASH_REDIS_REST_URL",
  "UPSTASH_REDIS_REST_TOKEN",
  "KV_REST_API_URL",
  "KV_REST_API_TOKEN",
  "GEO_STATS_TOKEN",
] as const;

const BOT_MARKERS = [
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
];

const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

async function withEnv(values: Record<string, string | undefined>, run: () => Promise<void>) {
  const keys = new Set<string>([...REDIS_ENV_KEYS, ...Object.keys(values)]);
  const previous = new Map<string, string | undefined>();
  for (const key of keys) previous.set(key, process.env[key]);
  for (const key of REDIS_ENV_KEYS) delete process.env[key];
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  try {
    await run();
  } finally {
    for (const [key, value] of previous) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

function withVercelEnv<T>(env: string | undefined, run: () => T): T {
  const previous = process.env.VERCEL_ENV;
  if (env === undefined) delete process.env.VERCEL_ENV;
  else process.env.VERCEL_ENV = env;
  try {
    return run();
  } finally {
    if (previous === undefined) delete process.env.VERCEL_ENV;
    else process.env.VERCEL_ENV = previous;
  }
}

function headers(values: Record<string, string>): Headers {
  return new Headers(values);
}

describe("bot and prefetch filtering", () => {
  it("skips empty user agents, known bots, and prefetch requests", () => {
    assert.equal(shouldSkipHit(new Headers()), true);
    assert.equal(shouldSkipHit(headers({ "user-agent": "   " })), true);
    assert.equal(planGeoHit(headers({ "user-agent": "curl/8.7.1" })), null);

    for (const marker of BOT_MARKERS) {
      assert.equal(
        shouldSkipHit(headers({ "user-agent": `Mozilla/5.0 ${marker.toUpperCase()}/1.0` })),
        true,
        marker,
      );
    }

    assert.equal(shouldSkipHit(headers({ "user-agent": BROWSER_UA, purpose: "prefetch" })), true);
    assert.equal(shouldSkipHit(headers({ "user-agent": BROWSER_UA, purpose: "Prefetch" })), true);
    assert.equal(
      shouldSkipHit(headers({ "user-agent": BROWSER_UA, "sec-purpose": "prefetch;prerender" })),
      true,
    );
    assert.equal(
      shouldSkipHit(headers({ "user-agent": BROWSER_UA, "next-router-prefetch": "1" })),
      true,
    );
    assert.equal(shouldSkipHit(headers({ "user-agent": BROWSER_UA })), false);
  });
});

describe("geo header extraction", () => {
  it("decodes city and region headers and falls back to Unknown", () => {
    assert.deepEqual(
      extractGeo(
        headers({
          "x-vercel-ip-country": " no ",
          "x-vercel-ip-country-region": "Vestland",
          "x-vercel-ip-city": "F%C3%B8rde",
        }),
      ),
      { country: "NO", region: "Vestland", city: "Førde" },
    );

    assert.deepEqual(extractGeo(new Headers()), {
      country: "Unknown",
      region: "Unknown",
      city: "Unknown",
    });
    assert.equal(extractGeo(headers({ "x-vercel-ip-city": "  " })).city, "Unknown");
    assert.equal(extractGeo(headers({ "x-vercel-ip-city": "%" })).city, "Unknown");
    assert.equal(
      extractGeo(headers({ "x-vercel-ip-country-region": "S%C3%B8r-Tr%C3%B8ndelag" })).region,
      "Sør-Trøndelag",
    );

    const extracted = extractGeo(
      headers({
        "x-vercel-ip-country": "SE",
        "x-vercel-ip-city": "Stockholm",
        "x-forwarded-for": "203.0.113.10",
        "x-real-ip": "203.0.113.10",
      }),
    );
    assert.deepEqual(extracted, { country: "SE", region: "Unknown", city: "Stockholm" });
    assert.equal(JSON.stringify(extracted).includes("203.0.113.10"), false);
  });

  it("buckets the hit day in Europe/Oslo and plans one Redis pipeline", () => {
    const now = new Date("2026-12-17T23:30:00.000Z");
    assert.equal(osloDateString(now), "2026-12-18");
    assert.equal(osloDateString(new Date("2026-06-15T22:30:00.000Z")), "2026-06-16");

    const writes = withVercelEnv("production", () => planGeoHit(
      headers({
        "user-agent": BROWSER_UA,
        "x-vercel-ip-country": "NO",
        "x-vercel-ip-country-region": "Vestland",
        "x-vercel-ip-city": "F%C3%B8rde",
      }),
      now,
    ));
    assert.ok(writes);
    assert.deepEqual(
      writes.map((write) => write.op),
      ["hincrby", "expire", "hincrby", "expire", "hincrby", "expire", "incr", "expire", "set"],
    );
    assert.deepEqual(writes[0], {
      op: "hincrby",
      key: `${SITE_PREFIX}:geo:country:2026-12-18`,
      field: "NO",
      increment: 1,
    });
    assert.deepEqual(writes[2], {
      op: "hincrby",
      key: `${SITE_PREFIX}:geo:region:2026-12-18`,
      field: "NO|Vestland",
      increment: 1,
    });
    assert.deepEqual(writes[4], {
      op: "hincrby",
      key: `${SITE_PREFIX}:geo:city:2026-12-18`,
      field: "NO|Vestland|Førde",
      increment: 1,
    });
    assert.deepEqual(writes[6], { op: "incr", key: `${SITE_PREFIX}:geo:total:2026-12-18` });
    assert.deepEqual(writes[8], {
      op: "set",
      key: `${SITE_PREFIX}:geo:meta:last_hit_at`,
      value: "2026-12-17T23:30:00.000Z",
    });
    for (const write of writes) {
      if (write.op === "expire") assert.equal(write.seconds, KEY_TTL_SECONDS);
      if (write.op !== "set") assert.match(write.key, /^obrye:geo:(country|region|city|total):2026-12-18$/);
    }
  });

  it("writes production hits to obrye and every other environment to obrye-preview", () => {
    const now = new Date("2026-12-17T12:00:00.000Z");
    const requestHeaders = headers({
      "user-agent": BROWSER_UA,
      "x-vercel-ip-country": "NO",
      "x-vercel-ip-country-region": "Oslo",
      "x-vercel-ip-city": "Oslo",
    });

    const production = withVercelEnv("production", () => ({
      scope: resolveGeoEnvironment(),
      writes: planGeoHit(requestHeaders, now),
    }));
    assert.deepEqual(production.scope, { environment: "production", keyPrefix: "obrye" });
    assert.ok(production.writes);
    assert.equal(production.writes.every((write) => write.key.startsWith("obrye:")), true);
    assert.equal(production.writes.some((write) => write.key.startsWith("obrye-preview:")), false);
    assert.equal(
      production.writes.some((write) => write.key === "obrye:geo:country:2026-12-17"),
      true,
    );

    const preview = withVercelEnv("preview", () => ({
      scope: resolveGeoEnvironment(),
      writes: planGeoHit(requestHeaders, now),
    }));
    assert.deepEqual(preview.scope, { environment: "preview", keyPrefix: "obrye-preview" });
    assert.ok(preview.writes);
    assert.equal(preview.writes.every((write) => write.key.startsWith("obrye-preview:")), true);
    assert.equal(preview.writes.some((write) => /^obrye:/.test(write.key)), false);
    assert.equal(
      preview.writes.some((write) => write.key === "obrye-preview:geo:total:2026-12-17"),
      true,
    );
    assert.equal(
      preview.writes.some((write) => write.key === "obrye-preview:geo:meta:last_hit_at"),
      true,
    );

    const local = withVercelEnv(undefined, () => resolveGeoEnvironment());
    assert.deepEqual(local, { environment: "development", keyPrefix: "obrye-preview" });
    const development = withVercelEnv("development", () => resolveGeoEnvironment());
    assert.deepEqual(development, { environment: "development", keyPrefix: "obrye-preview" });
  });
});

describe("page-view aggregation", () => {
  it("keeps Unknown and rounds percentages to one decimal", () => {
    const summary = summarizeGeo({
      total: 5,
      countries: { SE: 2, NO: 2, Unknown: 1 },
      regions: { "NO|Vestland": 2, "Unknown|Unknown": 1 },
      cities: { "NO|Vestland|Førde": 2, "Unknown|Unknown|Unknown": 1 },
    });

    assert.equal(summary.totalPageViews, 5);
    assert.deepEqual(summary.countries, [
      { country: "NO", count: 2, percent: 40 },
      { country: "SE", count: 2, percent: 40 },
      { country: "Unknown", count: 1, percent: 20 },
    ]);
    assert.deepEqual(summary.regions, [
      { country: "NO", region: "Vestland", count: 2, percent: 40 },
      { country: "Unknown", region: "Unknown", count: 1, percent: 20 },
    ]);
    assert.deepEqual(summary.cities[0], {
      country: "NO",
      region: "Vestland",
      city: "Førde",
      count: 2,
      percent: 40,
    });
    assert.ok(summary.cities.some((city) => city.city === "Unknown" && city.count === 1));

    const zeroTotal = summarizeGeo({
      total: 0,
      countries: { Unknown: 4 },
      regions: {},
      cities: {},
    });
    assert.deepEqual(zeroTotal.countries, [{ country: "Unknown", count: 4, percent: 0 }]);

    const combined = summarizeDailyGeo([
      { countries: { NO: 1, Unknown: 1 }, regions: {}, cities: {}, total: 2 },
      { countries: { NO: 1 }, regions: {}, cities: {}, total: 1 },
    ]);
    assert.equal(combined.totalPageViews, 3);
    assert.deepEqual(combined.countries, [
      { country: "NO", count: 2, percent: 66.7 },
      { country: "Unknown", count: 1, percent: 33.3 },
    ]);
  });
});

describe("redis configuration", () => {
  it("prefers Upstash env names and returns null when unset", async () => {
    await withEnv({}, async () => {
      assert.equal(resolveRedisCredentials(), null);
      assert.equal(getRedis(), null);
      const stats = await getGeoStats();
      assert.equal(stats.metric, "geographical_page_views");
      assert.equal(stats.site, "obrye.global");
      assert.equal(stats.timezone, "Europe/Oslo");
      assert.equal(stats.health.redisConfigured, false);
      assert.equal(stats.health.ok, false);
      assert.equal(stats.environment, resolveGeoEnvironment().environment);
      assert.equal(stats.keyPrefix, resolveGeoEnvironment().keyPrefix);
      assert.equal("weekly" in stats, true);
      if ("weekly" in stats) {
        assert.equal(listDatesInclusive(stats.weekly.from, stats.weekly.to).length, 7);
      }
      assert.equal(listDatesInclusive(stats.rolling30d.from, stats.rolling30d.to).length, 30);
    });

    await withEnv(
      {
        UPSTASH_REDIS_REST_URL: "https://upstash.example",
        UPSTASH_REDIS_REST_TOKEN: "upstash-token",
        KV_REST_API_URL: "https://kv.example",
        KV_REST_API_TOKEN: "kv-token",
      },
      async () => {
        assert.deepEqual(resolveRedisCredentials(), {
          url: "https://upstash.example",
          token: "upstash-token",
        });
      },
    );

    await withEnv(
      {
        KV_REST_API_URL: "https://kv.example",
        KV_REST_API_TOKEN: "kv-token",
      },
      async () => {
        assert.deepEqual(resolveRedisCredentials(), {
          url: "https://kv.example",
          token: "kv-token",
        });
      },
    );
  });
});

describe("GET /api/geo-stats", () => {
  it("rejects missing and invalid bearer tokens", async () => {
    await withEnv({}, async () => {
      const unset = await geoStats(new Request("https://obrye.global/api/geo-stats"));
      assert.equal(unset.status, 503);
      assert.equal(unset.headers.get("cache-control"), "no-store");
      assert.equal(unset.headers.get("set-cookie"), null);
      assert.deepEqual(authorizeStatsRequest("Bearer secret"), {
        ok: false,
        status: 503,
        error: "GEO_STATS_TOKEN is not configured",
      });
    });

    await withEnv({ GEO_STATS_TOKEN: "test-secret-value" }, async () => {
      const missing = await geoStats(new Request("https://obrye.global/api/geo-stats"));
      assert.equal(missing.status, 401);
      assert.equal(missing.headers.get("set-cookie"), null);
      assert.equal((await missing.json()).error, "Unauthorized");

      const wrong = await geoStats(
        new Request("https://obrye.global/api/geo-stats", {
          headers: { authorization: "Bearer wrong-token" },
        }),
      );
      assert.equal(wrong.status, 401);
      const wrongBody = await wrong.text();
      assert.equal(wrongBody.includes("test-secret-value"), false);

      const shortToken = await geoStats(
        new Request("https://obrye.global/api/geo-stats", {
          headers: { authorization: "Bearer short" },
        }),
      );
      assert.equal(shortToken.status, 401);

      const valid = await geoStats(
        new Request("https://obrye.global/api/geo-stats", {
          headers: { authorization: "Bearer test-secret-value" },
        }),
      );
      assert.equal(valid.status, 200);
      assert.equal(valid.headers.get("cache-control"), "no-store");
      assert.equal(valid.headers.get("set-cookie"), null);
      const body = await valid.json();
      assert.equal(body.metric, "geographical_page_views");
      assert.equal(body.site, "obrye.global");
      assert.equal(body.environment, resolveGeoEnvironment().environment);
      assert.equal(body.keyPrefix, resolveGeoEnvironment().keyPrefix);
      assert.equal(body.health.totalPageViews7d, 0);
      assert.equal(body.health.totalPageViews30d, 0);
      assert.ok(body.weekly);
      assert.equal(body.period, undefined);

      const custom = await geoStats(
        new Request("https://obrye.global/api/geo-stats?from=2026-12-01&to=2026-12-07", {
          headers: { authorization: "Bearer test-secret-value" },
        }),
      );
      assert.equal(custom.status, 200);
      const customBody = await custom.json();
      assert.equal(customBody.period.from, "2026-12-01");
      assert.equal(customBody.period.to, "2026-12-07");
      assert.equal(customBody.weekly, undefined);
      assert.equal(listDatesInclusive(customBody.rolling30d.from, customBody.rolling30d.to).length, 30);

      const invalid = await geoStats(
        new Request("https://obrye.global/api/geo-stats?from=2026-02-31&to=2026-03-01", {
          headers: { authorization: "Bearer test-secret-value" },
        }),
      );
      assert.equal(invalid.status, 400);
      assert.equal(invalid.headers.get("set-cookie"), null);

      assert.equal(validateRange("2026-01-01", "2026-03-31"), null);
      assert.equal(listDatesInclusive("2026-01-01", "2026-03-31").length, 90);
      const tooLong = await geoStats(
        new Request("https://obrye.global/api/geo-stats?from=2026-01-01&to=2026-04-01", {
          headers: { authorization: "Bearer test-secret-value" },
        }),
      );
      assert.equal(tooLong.status, 400);
    });

    await withEnv({ GEO_STATS_TOKEN: "test-secret-value", VERCEL_ENV: "preview" }, async () => {
      const response = await geoStats(
        new Request("https://obrye.global/api/geo-stats", {
          headers: { authorization: "Bearer test-secret-value" },
        }),
      );
      assert.equal(response.status, 200);
      const body = await response.json();
      assert.equal(body.environment, "preview");
      assert.equal(body.keyPrefix, "obrye-preview");
    });

    await withEnv({ GEO_STATS_TOKEN: "test-secret-value", VERCEL_ENV: "production" }, async () => {
      const response = await geoStats(
        new Request("https://obrye.global/api/geo-stats", {
          headers: { authorization: "Bearer test-secret-value" },
        }),
      );
      assert.equal(response.status, 200);
      const body = await response.json();
      assert.equal(body.environment, "production");
      assert.equal(body.keyPrefix, "obrye");
    });

    await withEnv({ GEO_STATS_TOKEN: "test-secret-value", VERCEL_ENV: undefined }, async () => {
      const response = await geoStats(
        new Request("https://obrye.global/api/geo-stats", {
          headers: { authorization: "Bearer test-secret-value" },
        }),
      );
      const body = await response.json();
      assert.equal(body.environment, "development");
      assert.equal(body.keyPrefix, "obrye-preview");
    });
  });
});

describe("POST /api/geo-hit", () => {
  it("returns 204 and does not set a cookie", async () => {
    await withEnv({}, async () => {
      const response = geoHit(
        new Request("https://obrye.global/api/geo-hit", {
          method: "POST",
          headers: { "user-agent": BROWSER_UA, "x-vercel-ip-city": "F%C3%B8rde" },
        }),
      );
      assert.equal(response.status, 204);
      assert.equal(response.headers.get("cache-control"), "no-store");
      assert.equal(response.headers.get("set-cookie"), null);
      assert.equal(await response.text(), "");
    });
  });
});

describe("privacy boundaries in source", () => {
  it("does not use cookies, browser storage, or IP headers", () => {
    const counter = readFileSync(new URL("../components/geo-counter.tsx", import.meta.url), "utf8");
    const library = readFileSync(new URL("./geo-counter.ts", import.meta.url), "utf8");
    const hitRoute = readFileSync(new URL("../app/api/geo-hit/route.ts", import.meta.url), "utf8");
    assert.equal(/\b(localStorage|sessionStorage|indexedDB|document\.cookie|Set-Cookie)\b/.test(counter), false);
    assert.equal(/x-forwarded-for|x-real-ip|x-vercel-forwarded-for|ipAddress\(/.test(library), false);
    assert.equal(library.includes('metric: "geographical_page_views"'), true);
    assert.equal(hitRoute.includes("Set-Cookie"), false);
  });
});
