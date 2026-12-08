// Tests for lib/weather.ts with a mocked fetch: no network needed.
import { afterEach, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import {
  assertCoords,
  cleanQuery,
  clearWeatherCache,
  getArchive,
  getForecast,
  localHourNow,
  MAX_QUERY_LENGTH,
  normaliseHourly,
  parseGeocoding,
  searchCities,
  upcomingHours,
  WeatherError,
} from "../lib/weather.ts";

const realFetch = globalThis.fetch;
let calls: string[] = [];

/** Replace fetch with one that returns `body` with `status`, and records the URLs asked for. */
function mockFetch(body: unknown, status = 200) {
  globalThis.fetch = (async (input: string | URL | Request) => {
    calls.push(String(input));
    return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
  }) as typeof fetch;
}

beforeEach(() => {
  calls = [];
  clearWeatherCache();
});
afterEach(() => {
  globalThis.fetch = realFetch;
});

const forecastBody = {
  timezone: "Asia/Kolkata",
  utc_offset_seconds: 19800,
  hourly: {
    time: ["2024-05-26T13:00", "2024-05-26T14:00", "2024-05-26T15:00"],
    temperature_2m: [45.3, 45.9, null],
    relative_humidity_2m: [9, 10, 11],
    apparent_temperature: [43.6, 43.3, 41.1],
    uv_index: [9.1, 8.2, 6.5],
    wind_speed_10m: [12, 14, 10],
  },
};

test("normaliseHourly builds one object per hour and drops hours missing core values", () => {
  const data = normaliseHourly(forecastBody, "forecast");
  assert.equal(data.timezone, "Asia/Kolkata");
  assert.equal(data.utcOffsetSeconds, 19800);
  assert.equal(data.hours.length, 2); // 15:00 has no temperature
  assert.deepEqual(data.hours[0], {
    time: "2024-05-26T13:00",
    date: "2024-05-26",
    hour: 13,
    temp: 45.3,
    feelsLike: 43.6,
    humidity: 9,
    uv: 9.1,
    wind: 12,
  });
});

test("normaliseHourly handles a missing uv_index (the archive has none)", () => {
  const { uv_index: _uv, ...hourly } = forecastBody.hourly;
  void _uv;
  const data = normaliseHourly({ ...forecastBody, hourly }, "archive");
  assert.equal(data.source, "archive");
  assert.equal(data.hours[0].uv, null);
});

test("normaliseHourly rejects empty or malformed replies", () => {
  assert.throws(() => normaliseHourly({}, "forecast"), WeatherError);
  assert.throws(() => normaliseHourly({ hourly: { time: [] } }, "forecast"), WeatherError);
  assert.throws(() => normaliseHourly(null, "forecast"), WeatherError);
  // Times in the wrong format are skipped; nothing usable left → error.
  assert.throws(
    () => normaliseHourly({ hourly: { time: ["nonsense"], temperature_2m: [30], relative_humidity_2m: [50], apparent_temperature: [31] } }, "forecast"),
    WeatherError,
  );
});

test("parseGeocoding skips bad entries and puts Indian places first", () => {
  const places = parseGeocoding({
    results: [
      { id: 1, name: "Delhi", latitude: 42.2, longitude: -74.9, country: "United States", country_code: "US" },
      { id: 2, name: "Delhi", latitude: 28.65, longitude: 77.23, country: "India", country_code: "IN", admin1: "Delhi" },
      { id: 3, name: "Broken", latitude: "x", longitude: 10 },
      { id: 4, name: "Off the map", latitude: 120, longitude: 10 },
    ],
  });
  assert.deepEqual(places.map((p) => p.id), ["2", "1"]);
  assert.deepEqual(parseGeocoding({}), []);
});

test("cleanQuery trims, collapses spaces, removes control characters and caps length", () => {
  assert.equal(cleanQuery("  New \t  Delhi\n "), "New Delhi");
  assert.equal(cleanQuery("x".repeat(500)).length, MAX_QUERY_LENGTH);
});

test("assertCoords rejects impossible coordinates", () => {
  assert.doesNotThrow(() => assertCoords(28.6, 77.2));
  assert.throws(() => assertCoords(91, 0), WeatherError);
  assert.throws(() => assertCoords(0, -181), WeatherError);
  assert.throws(() => assertCoords(Number.NaN, 0), WeatherError);
});

test("searchCities URL-encodes the query, ignores 1-letter queries and caches results", async () => {
  mockFetch({ results: [{ id: 7, name: "São Paulo", latitude: -23.5, longitude: -46.6, country_code: "BR" }] });
  assert.deepEqual(await searchCities("D"), []);
  assert.equal(calls.length, 0);
  const first = await searchCities("São Paulo & co");
  assert.equal(first[0].name, "São Paulo");
  assert.ok(calls[0].includes("name=S%C3%A3o%20Paulo%20%26%20co"));
  await searchCities("são paulo & co"); // same query, different case → cache hit
  assert.equal(calls.length, 1);
});

test("getForecast caches by location and requests the documented variables", async () => {
  mockFetch(forecastBody);
  await getForecast(28.65195, 77.23149);
  await getForecast(28.65195, 77.23149);
  assert.equal(calls.length, 1);
  assert.match(calls[0], /hourly=temperature_2m,relative_humidity_2m,apparent_temperature,uv_index,wind_speed_10m/);
  assert.match(calls[0], /forecast_days=3&timezone=auto/);
});

test("API errors become a friendly WeatherError, and a failed request is not cached", async () => {
  mockFetch({ error: true, reason: "Cannot initialize ... from invalid String value bogus_var" }, 400);
  await assert.rejects(getForecast(10, 10), (err: unknown) => {
    assert.ok(err instanceof WeatherError);
    assert.match(err.message, /The weather service said/);
    return true;
  });
  mockFetch(forecastBody);
  const ok = await getForecast(10, 10);
  assert.equal(ok.hours.length, 2);
});

test("network failures become a friendly WeatherError", async () => {
  globalThis.fetch = (async () => {
    throw new TypeError("Failed to fetch");
  }) as typeof fetch;
  await assert.rejects(getForecast(20, 78), /Couldn't reach the weather service/);
});

test("getArchive validates its dates and coordinates before calling the API", async () => {
  mockFetch(forecastBody);
  await assert.rejects(getArchive(28.6, 77.2, "2024-05-28", "2024-05-26"), WeatherError);
  await assert.rejects(getArchive(28.6, 77.2, "26/05/2024", "2024-05-28"), WeatherError);
  await assert.rejects(getArchive(200, 77.2, "2024-05-26", "2024-05-28"), WeatherError);
  assert.equal(calls.length, 0);
  await getArchive(28.6, 77.2, "2024-05-26", "2024-05-28");
  assert.match(calls[0], /archive-api\.open-meteo\.com.*start_date=2024-05-26&end_date=2024-05-28/);
});

test("an aborted caller stops waiting without cancelling the shared request", async () => {
  mockFetch(forecastBody);
  const controller = new AbortController();
  const pending = getForecast(15, 75, controller.signal);
  controller.abort();
  await assert.rejects(pending, { name: "AbortError" });
  const again = await getForecast(15, 75);
  assert.equal(again.hours.length, 2);
  assert.equal(calls.length, 1);
});

test("localHourNow and upcomingHours use the place's own time zone", () => {
  const now = Date.UTC(2024, 4, 26, 8, 30); // 08:30 UTC = 14:00 IST
  assert.equal(localHourNow(19800, now), "2024-05-26T14:00");
  const data = normaliseHourly(forecastBody, "forecast");
  assert.deepEqual(upcomingHours(data, 48, now).map((h) => h.hour), [14]);
});
