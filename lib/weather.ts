// Open-Meteo fetchers: geocoding, live forecast and historical archive.
// Free, no API key. Runs in the browser (Open-Meteo allows CORS).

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
  label: "Delhi, May 2024",
} as const;

type OpenMeteoError ={ error?: boolean; reason?: string };

async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  // Combine the caller's signal with a timeout (done by hand for older phone browsers).
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, REQUEST_TIMEOUT_MS);
  const onAbort = () => controller.abort();
  signal?.addEventListener("abort", onAbort);
  let res: Response;
  try {
    res = await fetch(url, { signal: controller.signal });
  } catch (err) {
    if (signal?.aborted) throw err; // caller cancelled: let it bubble as-is
    if (timedOut) {
      throw new WeatherError("The weather service is taking too long. Please try again.");
    }
    throw new WeatherError("Couldn't reach the weather service. Check your internet connection and try again.");
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    // fall through to the status check below
  }
  if (!res.ok || (body as OpenMeteoError | null)?.error) {
    const reason = (body as OpenMeteoError | null)?.reason;
    console.error("Open-Meteo request failed", res.status, reason, url);
    throw new WeatherError(
      reason ? `The weather service said: ${reason}` : `The weather service returned an error (${res.status}). Please try again.`,
    );
  }
  return body as T;
}

// ---------- Geocoding ----------

type GeocodingResponse = {
  results?: {
    id: number;
    name: string;
    latitude: number;
    longitude: number;
    country?: string;
    country_code?: string;
    admin1?: string;
  }[];
};

export async function searchCities(query: string, signal?: AbortSignal): Promise<Place[]> {
  const name = query.trim();
  if (name.length < 2) return [];
  const url = `${GEOCODING_URL}?name=${encodeURIComponent(name)}&count=8&language=en&format=json`;
  const data = await getJson<GeocodingResponse>(url, signal);
  const places = (data.results ?? []).map((r) => ({
    id: String(r.id),
    name: r.name,
    admin1: r.admin1,
    country: r.country,
    countryCode: r.country_code,
    latitude: r.latitude,
    longitude: r.longitude,
  }));
  // This app is for India: show Indian matches first, keep the API's order otherwise.
  return [...places.filter((p) => p.countryCode === "IN"), ...places.filter((p) => p.countryCode !== "IN")];
}

export function placeLabel(p: Place): string {
  return [p.name, p.admin1 && p.admin1 !== p.name ? p.admin1 : null, p.country].filter(Boolean).join(", ");
}

// ---------- Forecast & archive ----------

type HourlyResponse = {
  timezone?: string;
  utc_offset_seconds?: number;
  hourly?: {
    time?: string[];
    temperature_2m?: (number | null)[];
    relative_humidity_2m?: (number | null)[];
    apparent_temperature?: (number | null)[];
    uv_index?: (number | null)[];
    wind_speed_10m?: (number | null)[];
  };
};

const num = (v: number | null | undefined): number | null =>
  typeof v === "number" && Number.isFinite(v) ? v : null;

/**
 * Turn Open-Meteo's column arrays into one object per hour.
 * Hours missing temperature, feels-like or humidity can't be scored, so they are dropped
 * (the safe-window logic treats the gap as a break). UV and wind are optional.
 */
export function normaliseHourly(data: HourlyResponse, source: WeatherData["source"]): WeatherData {
  const h = data.hourly;
  if (!h?.time?.length) throw new WeatherError("The weather service returned no hourly data for this place.");
  const hours: HourPoint[] = [];
  h.time.forEach((time, i) => {
    const temp = num(h.temperature_2m?.[i]);
    const feelsLike = num(h.apparent_temperature?.[i]);
    const humidity = num(h.relative_humidity_2m?.[i]);
    if (temp === null || feelsLike === null || humidity === null) return;
    hours.push({
      time,
      date: time.slice(0, 10),
      hour: Number(time.slice(11, 13)),
      temp,
      feelsLike,
      humidity,
      uv: num(h.uv_index?.[i]),
      wind: num(h.wind_speed_10m?.[i]),
    });
  });
  if (hours.length === 0) throw new WeatherError("The weather data for this place is incomplete. Please try another place.");
  return {
    source,
    timezone: data.timezone ?? "local",
    utcOffsetSeconds: data.utc_offset_seconds ?? 0,
    hours,
  };
}

const coords = (lat: number, lon: number) => `latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}`;

/** Live forecast: 3 days of hourly data in the location's local time. */
export async function getForecast(lat: number, lon: number, signal?: AbortSignal): Promise<WeatherData> {
  const url =
    `${FORECAST_URL}?${coords(lat, lon)}` +
    `&hourly=temperature_2m,relative_humidity_2m,apparent_temperature,uv_index,wind_speed_10m` +
    `&forecast_days=3&timezone=auto`;
  return normaliseHourly(await getJson<HourlyResponse>(url, signal), "forecast");
}

/** Historical hourly data (dates are "YYYY-MM-DD", inclusive). The archive has no UV index. */
export async function getArchive(
  lat: number,
  lon: number,
  startDate: string,
  endDate: string,
  signal?: AbortSignal,
): Promise<WeatherData> {
  const url =
    `${ARCHIVE_URL}?${coords(lat, lon)}&start_date=${startDate}&end_date=${endDate}` +
    `&hourly=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m&timezone=auto`;
  return normaliseHourly(await getJson<HourlyResponse>(url, signal), "archive");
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
