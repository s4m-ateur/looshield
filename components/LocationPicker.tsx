"use client";

import { useEffect, useRef, useState } from "react";
import StepHeading from "@/components/StepHeading";
import { DEFAULT_CITIES, MAX_QUERY_LENGTH, placeLabel, searchCities, type Place } from "@/lib/weather";

type Props = {
  selected: Place | null;
  onSelect: (place: Place) => void;
};

export default function LocationPicker({ selected, onSelect }: Props) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Place[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  async function runSearch(q: string) {
    abortRef.current?.abort();
    if (q.trim().length < 2) {
      setResults(null);
      setSearching(false);
      return;
    }
    const controller = new AbortController();
    abortRef.current = controller;
    setSearching(true);
    setError(null);
    try {
      const found = await searchCities(q, controller.signal);
      if (!controller.signal.aborted) setResults(found);
    } catch (err) {
      if (controller.signal.aborted) return;
      setResults(null);
      setError(err instanceof Error ? err.message : "Search failed. Please try again.");
    } finally {
      if (!controller.signal.aborted) setSearching(false);
    }
  }

  // Search as you type, after a short pause.
  useEffect(() => {
    const id = setTimeout(() => void runSearch(query), 400);
    return () => clearTimeout(id);
  }, [query]);

  useEffect(() => () => abortRef.current?.abort(), []);

  function choose(place: Place) {
    abortRef.current?.abort();
    setQuery("");
    setResults(null);
    setError(null);
    setSearching(false);
    onSelect(place);
  }

  function useMyLocation() {
    if (!("geolocation" in navigator)) {
      setError("This browser can't share your location. Please search for your city instead.");
      return;
    }
    setLocating(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        choose({
          id: "my-location",
          name: "My location",
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        });
      },
      (err) => {
        setLocating(false);
        setError(
          err.code === err.PERMISSION_DENIED
            ? "Location permission was denied. Please search for your city instead."
            : "Couldn't get your location. Please search for your city instead.",
        );
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 10 * 60_000 },
    );
  }

  return (
    <section aria-labelledby="loc-heading" className="card">
      <StepHeading step={1} id="loc-heading">
        Where are you working?
      </StepHeading>

      {selected && (
        <p className="mt-3 flex items-center gap-2 rounded-xl bg-loo-50 px-3 py-2 text-base font-bold text-loo-800 ring-1 ring-loo-200">
          <span aria-hidden="true">📍</span>
          {placeLabel(selected)}
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Popular cities">
        {DEFAULT_CITIES.map((c) => {
          const active = selected?.id === c.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => choose(c)}
              aria-pressed={active}
              className={`min-h-11 rounded-full px-4 text-base font-bold ring-2 transition-all motion-safe:active:scale-95 ${
                active
                  ? "bg-gradient-to-r from-loo-700 to-red-700 text-white shadow-md ring-transparent"
                  : "bg-white text-ink ring-loo-200 hover:bg-loo-50 hover:ring-loo-500"
              }`}
            >
              {c.name}
            </button>
          );
        })}
      </div>

      <form
        className="mt-3 flex gap-2"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          void runSearch(query);
        }}
      >
        <label htmlFor="city-search" className="sr-only">
          Search for a city
        </label>
        <input
          id="city-search"
          type="search"
          inputMode="search"
          autoComplete="off"
          maxLength={MAX_QUERY_LENGTH}
          placeholder="Search another city…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="min-h-12 min-w-0 flex-1 rounded-lg border-2 border-stone-500 bg-white px-3 text-lg placeholder:text-stone-500 focus:border-loo-600 focus:outline-none"
        />
        <button
          type="submit"
          className="min-h-12 shrink-0 rounded-lg bg-loo-700 px-4 text-base font-bold text-white hover:bg-loo-800"
        >
          Search
        </button>
      </form>

      <button
        type="button"
        onClick={useMyLocation}
        disabled={locating}
        className="mt-2 flex min-h-12 w-full items-center justify-center gap-2 rounded-lg border-2 border-loo-600 bg-white px-4 text-base font-bold text-loo-800 hover:bg-loo-50 disabled:opacity-60"
      >
        <span aria-hidden="true">🎯</span>
        {locating ? "Finding your location…" : "Use my location"}
      </button>

      <div aria-live="polite">
        {searching && <p className="mt-3 text-base text-stone-800">Searching…</p>}
        {error && (
          <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-base font-medium text-red-800 ring-1 ring-red-200">
            {error}
          </p>
        )}
        {results && !searching && results.length === 0 && (
          <p className="mt-3 text-base text-stone-700">No places found for “{query.trim()}”. Check the spelling and try again.</p>
        )}
      </div>

      {results && results.length > 0 && (
        <ul className="mt-3 divide-y divide-stone-200 overflow-hidden rounded-lg ring-1 ring-stone-200">
          {results.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => choose(p)}
                className="flex min-h-12 w-full items-center px-3 py-2 text-left text-base hover:bg-loo-50"
              >
                <span>
                  <span className="font-semibold">{p.name}</span>
                  <span className="text-stone-700">{placeLabel(p).slice(p.name.length)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
