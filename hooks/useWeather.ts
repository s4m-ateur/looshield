"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getArchive, getForecast, REPLAY_HEATWAVE, type Place, type WeatherData } from "@/lib/weather";

export type Mode = "live" | "replay";

/** Where the weather request is: nothing picked yet, loading, done, or failed (with a message). */
export type WeatherState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ready"; data: WeatherData }
  | { status: "error"; message: string };

const GENERIC_ERROR = "Something went wrong. Please try again.";

/** Fetch the live forecast for a place, or the replayed heatwave from the archive. */
function fetchWeather(mode: Mode, place: Place, signal: AbortSignal): Promise<WeatherData> {
  if (mode === "replay") {
    const { place: p, startDate, endDate } = REPLAY_HEATWAVE;
    return getArchive(p.latitude, p.longitude, startDate, endDate, signal);
  }
  return getForecast(place.latitude, place.longitude, signal);
}

/**
 * Loads weather for the chosen mode and place. A new load cancels the previous one,
 * so a slow old reply can never overwrite a newer choice.
 */
export function useWeather(): { state: WeatherState; load: (mode: Mode, place: Place | null) => void } {
  const [state, setState] = useState<WeatherState>({ status: "idle" });
  const abortRef = useRef<AbortController | null>(null);

  const load = useCallback((mode: Mode, place: Place | null) => {
    abortRef.current?.abort();
    const target = mode === "replay" ? REPLAY_HEATWAVE.place : place;
    if (!target) {
      setState({ status: "idle" });
      return;
    }
    const controller = new AbortController();
    abortRef.current = controller;
    setState({ status: "loading" });
    fetchWeather(mode, target, controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setState({ status: "ready", data });
      },
      (err: unknown) => {
        if (!controller.signal.aborted) {
          setState({ status: "error", message: err instanceof Error ? err.message : GENERIC_ERROR });
        }
      },
    );
  }, []);

  useEffect(() => () => abortRef.current?.abort(), []);

  return { state, load };
}
