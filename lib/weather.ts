// Open-Meteo fetchers: geocoding, live forecast and historical archive.
// Free, no API key. Runs in the browser (Open-Meteo allows CORS).
// Every response is shape-checked at runtime before use, and every input is validated.
// The same code runs in the browser and in the tests (with a mocked fetch).

import { isFiniteNumber, isRecord } from "./guards.ts";

export type Place = {
  id: string;
  name: string;
  /** State / region, e.g. "Maharashtra". */
  admin1?: string;
  country?: string;
  countryCode?: string;
  latitude: number;
  longitude: number;
};

export type HourPoint = {
  /** Local time at the location, "YYYY-MM-DDTHH:00". */
  time: string;
  /** Local date, "YYYY-MM-DD". */
  date: string;
  /** Local hour, 0–23. */
  hour: number;
  /** Air temperature, °C. */
  temp: number;
  /** Apparent ("feels like") temperature, °C. */
  feelsLike: number;
  /** Relative humidity, %. */
  humidity: number;
  /** UV index, or null when the source doesn't provide it (e.g. the archive). */
  uv: number | null;
  /** Wind speed at 10 m, km/h, or null when missing. */
  wind: number | null;
};

export type WeatherData = {
  source: "forecast" | "archive";
  timezone: string;
  utcOffsetSeconds: number;
  hours: HourPoint[];
};

export class WeatherError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "WeatherError";
  }
}

const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
const ARCHIVE_URL = "https://archive-api.open-meteo.com/v1/archive";
const REQUEST_TIMEOUT_MS = 12_000;

/** Longest search text we send to the geocoder. */
export const MAX_QUERY_LENGTH = 80;

/** How long a live forecast stays fresh in the in-memory cache (Open-Meteo updates hourly). Archive data never changes. */
const FORECAST_CACHE_MS = 30 * 60_000;
const GEOCODE_CACHE_MS = 60 * 60_000;
const CACHE_MAX_ENTRIES = 50;

/** Popular hot cities, with Open-Meteo / GeoNames coordinates (no lookup needed). */
export const DEFAULT_CITIES: Place[] = [
  { id: "1273294", name: "Delhi", admin1: "Delhi", country: "India", countryCode: "IN", latitude: 28.65195, longitude: 77.23149 },
  { id: "1279233", name: "Ahmedabad", admin1: "Gujarat", country: "India", countryCode: "IN", latitude: 23.02579, longitude: 72.58727 },
  { id: "1262180", name: "Nagpur", admin1: "Maharashtra", country: "India", countryCode: "IN", latitude: 21.14631, longitude: 79.08491 },
  { id: "1264733", name: "Lucknow", admin1: "Uttar Pradesh", country: "India", countryCode: "IN", latitude: 26.83928, longitude: 80.92313 },
  { id: "1264527", name: "Chennai", admin1: "Tamil Nadu", country: "India", countryCode: "IN", latitude: 13.08784, longitude: 80.27847 },
  { id: "1269843", name: "Hyderabad", admin1: "Telangana", country: "India", countryCode: "IN", latitude: 17.38405, longitude: 78.45636 },
];

/** Demo mode: a real, severe past heatwave replayed through the same pipeline. */
export const REPLAY_HEATWAVE = {
  place: DEFAULT_CITIES[0], // Delhi
  startDate: "2024-05-26",
  endDate: "2024-05-28",
} as const;

/** Place id used for the browser's own GPS position. */
export const MY_LOCATION_ID = "my-location";

// ---------- Small runtime checks ----------

const optString = (v: unknown): string | undefined => (typeof v === "string" && v.trim() ? v : undefined);

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const HOUR_TIME_RE = /^(\d{4}-\d{2}-\d{2})T(\d{2}):\d{2}$/;

/** Throws unless lat/lon are real coordinates. */
export function assertCoords(lat: number, lon: number): void {
  if (!isFiniteNumber(lat) || !isFiniteNumber(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    throw new WeatherError("That location doesn't look valid. Please pick a city from the list.");
  }
}

/** Clean up free-text search input: trim, collapse spaces, drop control characters, cap the length. */
export function cleanQuery(query: string): string {
  return query
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_QUERY_LENGTH);
}

// ---------- In-memory cache (per page load) ----------

/** Remove the oldest entry (Maps keep insertion order). */
function dropOldest(map: Map<string, unknown>): void {
  const oldest = map.keys().next();
  if (!oldest.done) map.delete(oldest.value);
}

type CacheEntry = { at: number; value: Promise<unknown> };
const cache = new Map<string, CacheEntry>();

/**
 * Return a cached promise for `key` if it is younger than `maxAgeMs`, otherwise run `load`.
 * Failed loads are removed so a retry really retries.
 */
function cached<T>(key: string, maxAgeMs: number, load: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  // Each key prefix (geo:, fc:, ar:) is only ever stored by one loader, so the entry holds a Promise<T>.
  if (hit && Date.now() - hit.at < maxAgeMs) return hit.value as Promise<T>;
  const value = load();
  cache.set(key, { at: Date.now(), value });
  value.catch(() => {
    if (cache.get(key)?.value === value) cache.delete(key);
  });
  if (cache.size > CACHE_MAX_ENTRIES) dropOldest(cache);
  return value;
}

/** Clear the cache (used by tests). */
export function clearWeatherCache(): void {
  cache.clear();
}

/** Await a shared (cached) promise but still let this caller stop waiting when its signal aborts. */
function withAbort<T>(promise: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) return promise;
  if (signal.aborted) return Promise.reject(new DOMException("Aborted", "AbortError"));
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(new DOMException("Aborted", "AbortError"));
    signal.addEventListener("abort", onAbort, { once: true });
    promise.then(
      (v) => {
        signal.removeEventListener("abort", onAbort);
        resolve(v);
      },
      (e: unknown) => {
        signal.removeEventListener("abort", onAbort);
        reject(e);
      },
    );
  });
}

// ---------- HTTP ----------

/** GET a JSON URL with a timeout, turning network and API errors into friendly WeatherErrors. */
async function getJson(url: string): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(url, { signal: controller.signal });
  } catch {
    throw new WeatherError(
      controller.signal.aborted
        ? "The weather service is taking too long. Please try again."
        : "Couldn't reach the weather service. Check your internet connection and try again.",
    );
  } finally {
    clearTimeout(timer);
  }
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    // Not JSON: handled by the checks below.
  }
  if (!res.ok || (isRecord(body) && body.error === true)) {
    const reason = isRecord(body) ? optString(body.reason) : undefined;
    throw new WeatherError(
      reason
        ? `The weather service said: ${reason.slice(0, 200)}`
        : `The weather service returned an error (${res.status}). Please try again.`,
    );
  }
  if (!isRecord(body)) throw new WeatherError("The weather service sent an unexpected reply. Please try again.");
  return body;
}

// ---------- Geocoding ----------

/** Turn a raw geocoding reply into places, skipping any malformed entries. Indian matches first. */
export function parseGeocoding(body: unknown): Place[] {
  const results = isRecord(body) && Array.isArray(body.results) ? body.results : [];
  const places: Place[] = [];
  for (const r of results) {
    if (!isRecord(r)) continue;
    const name = optString(r.name);
    const lat = r.latitude;
    const lon = r.longitude;
    if (!name || !isFiniteNumber(lat) || !isFiniteNumber(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) continue;
    places.push({
      id: String(r.id ?? `${lat},${lon}`),
      name,
      admin1: optString(r.admin1),
      country: optString(r.country),
      countryCode: optString(r.country_code),
      latitude: lat,
      longitude: lon,
    });
  }
  // This app is for India: show Indian matches first, keep the API's order otherwise.
  return [...places.filter((p) => p.countryCode === "IN"), ...places.filter((p) => p.countryCode !== "IN")];
}

/** Search for places by name. Returns [] for queries shorter than 2 characters. */
export async function searchCities(query: string, signal?: AbortSignal): Promise<Place[]> {
  const name = cleanQuery(query);
  if (name.length < 2) return [];
  const url = `${GEOCODING_URL}?name=${encodeURIComponent(name)}&count=8&language=en&format=json`;
  return withAbort(
    cached(`geo:${name.toLowerCase()}`, GEOCODE_CACHE_MS, async () => parseGeocoding(await getJson(url))),
    signal,
  );
}

/** "Nagpur, Maharashtra, India" (skips the region when it repeats the name). */
export function placeLabel(p: Place): string {
  return [p.name, p.admin1 && p.admin1 !== p.name ? p.admin1 : null, p.country].filter(Boolean).join(", ");
}

// ---------- Forecast & archive ----------

const numAt = (arr: unknown, i: number): number | null => {
  if (!Array.isArray(arr)) return null;
  const v: unknown = arr[i];
  return isFiniteNumber(v) ? v : null;
};

/**
 * Turn Open-Meteo's column arrays into one object per hour.
 * Hours missing temperature, feels-like or humidity can't be scored, so they are dropped
 * (the safe-window logic treats the gap as a break). UV and wind are optional.
 */
export function normaliseHourly(body: unknown, source: WeatherData["source"]): WeatherData {
  const noData = (): WeatherError => new WeatherError("The weather service returned no hourly data for this place.");
  if (!isRecord(body) || !isRecord(body.hourly)) throw noData();
  const h = body.hourly;
  const times: unknown = h.time;
  if (!Array.isArray(times) || times.length === 0) throw noData();
  const hours: HourPoint[] = [];
  times.forEach((time: unknown, i: number) => {
    if (typeof time !== "string") return;
    const m = HOUR_TIME_RE.exec(time);
    const temp = numAt(h.temperature_2m, i);
    const feelsLike = numAt(h.apparent_temperature, i);
    const humidity = numAt(h.relative_humidity_2m, i);
    if (!m || temp === null || feelsLike === null || humidity === null) return;
    hours.push({
      time,
      date: m[1],
      hour: Number(m[2]),
      temp,
      feelsLike,
      humidity: Math.min(100, Math.max(0, humidity)),
      uv: numAt(h.uv_index, i),
      wind: numAt(h.wind_speed_10m, i),
    });
  });
  if (hours.length === 0) throw new WeatherError("The weather data for this place is incomplete. Please try another place.");
  return {
    source,
    timezone: optString(body.timezone) ?? "local",
    utcOffsetSeconds: isFiniteNumber(body.utc_offset_seconds) ? body.utc_offset_seconds : 0,
    hours,
  };
}

const coords = (lat: number, lon: number) => `latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}`;

/** Live forecast: 3 days of hourly data in the location's local time (cached for 30 minutes). */
export async function getForecast(lat: number, lon: number, signal?: AbortSignal): Promise<WeatherData> {
  assertCoords(lat, lon);
  const url =
    `${FORECAST_URL}?${coords(lat, lon)}` +
    `&hourly=temperature_2m,relative_humidity_2m,apparent_temperature,uv_index,wind_speed_10m` +
    `&forecast_days=3&timezone=auto`;
  return withAbort(
    cached(`fc:${coords(lat, lon)}`, FORECAST_CACHE_MS, async () => normaliseHourly(await getJson(url), "forecast")),
    signal,
  );
}

/** Historical hourly data (dates are "YYYY-MM-DD", inclusive). The archive has no UV index. */
export async function getArchive(
  lat: number,
  lon: number,
  startDate: string,
  endDate: string,
  signal?: AbortSignal,
): Promise<WeatherData> {
  assertCoords(lat, lon);
  if (!DATE_RE.test(startDate) || !DATE_RE.test(endDate) || startDate > endDate) {
    throw new WeatherError("Invalid date range for historical data.");
  }
  const url =
    `${ARCHIVE_URL}?${coords(lat, lon)}&start_date=${startDate}&end_date=${endDate}` +
    `&hourly=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m&timezone=auto`;
  return withAbort(
    cached(`ar:${coords(lat, lon)}:${startDate}:${endDate}`, Infinity, async () =>
      normaliseHourly(await getJson(url), "archive"),
    ),
    signal,
  );
}

/** Current local time at the location, as "YYYY-MM-DDTHH:00". */
export function localHourNow(utcOffsetSeconds: number, now: number = Date.now()): string {
  return new Date(now + utcOffsetSeconds * 1000).toISOString().slice(0, 13) + ":00";
}

/** The next `count` hours starting from the current local hour. */
export function upcomingHours(data: WeatherData, count = 48, now: number = Date.now()): HourPoint[] {
  const current = localHourNow(data.utcOffsetSeconds, now);
  const start = data.hours.findIndex((h) => h.time >= current);
  return start === -1 ? [] : data.hours.slice(start, start + count);
}
