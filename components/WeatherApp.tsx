"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import LocationPicker from "@/components/LocationPicker";
import { getForecast, placeLabel, upcomingHours, type Place, type WeatherData } from "@/lib/weather";

type Status = "idle" | "loading" | "ready" | "error";

export default function WeatherApp() {
  const [place, setPlace] = useState<Place | null>(null);
  const [data, setData] = useState<WeatherData | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const load = useCallback(async (p: Place) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setStatus("loading");
    setError(null);
    try {
      const result = await getForecast(p.latitude, p.longitude, controller.signal);
      if (controller.signal.aborted) return;
      setData(result);
      setStatus("ready");
    } catch (err) {
      if (controller.signal.aborted) return;
      setData(null);
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setStatus("error");
    }
  }, []);

  useEffect(() => () => abortRef.current?.abort(), []);

  function selectPlace(p: Place) {
    setPlace(p);
    void load(p);
  }

  const hours = data ? upcomingHours(data, 48) : [];
  const now = hours[0];

  return (
    <div className="space-y-4">
      <LocationPicker selected={place} onSelect={selectPlace} />

      {status === "idle" && (
        <p className="rounded-2xl bg-white p-4 text-lg text-stone-700 shadow-sm ring-1 ring-loo-100">
          Pick a city above to see the heat risk for the next 48 hours.
        </p>
      )}

      {status === "loading" && (
        <div aria-busy="true" aria-label="Loading weather" className="space-y-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-loo-100">
          <div className="h-6 w-2/3 animate-pulse rounded bg-loo-100" />
          <div className="h-20 animate-pulse rounded bg-loo-100" />
          <div className="h-4 w-1/2 animate-pulse rounded bg-loo-100" />
        </div>
      )}

      {status === "error" && place && (
        <div role="alert" className="rounded-2xl bg-red-50 p-4 ring-2 ring-red-200">
          <p className="text-lg font-bold text-red-900">Couldn&apos;t load the weather</p>
          <p className="mt-1 text-base text-red-900">{error}</p>
          <button
            type="button"
            onClick={() => void load(place)}
            className="mt-3 min-h-12 rounded-lg bg-red-700 px-5 text-base font-bold text-white hover:bg-red-800"
          >
            Try again
          </button>
        </div>
      )}

      {status === "ready" && place && data && (
        <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-loo-100">
          <h2 className="text-lg font-bold">{placeLabel(place)}</h2>
          {now ? (
            <p className="mt-2 text-lg">
              Now: <strong>{Math.round(now.temp)}°C</strong>, feels like <strong>{Math.round(now.feelsLike)}°C</strong>,
              humidity {Math.round(now.humidity)}%
            </p>
          ) : (
            <p className="mt-2 text-lg">No upcoming hours in the forecast.</p>
          )}
          <p className="mt-1 text-sm text-stone-600">
            {hours.length} hours of forecast loaded · time zone {data.timezone}
          </p>
        </section>
      )}
    </div>
  );
}
