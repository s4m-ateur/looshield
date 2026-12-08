"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { searchCities, type Place } from "@/lib/weather";

/** Wait for a short pause in typing before searching. */
const TYPING_PAUSE_MS = 400;
/** Shorter queries are not searched. */
const MIN_QUERY_CHARS = 2;

export type CitySearch = {
  query: string;
  setQuery: (q: string) => void;
  /** null when there is nothing to show (no search yet, or the query was cleared). */
  results: Place[] | null;
  searching: boolean;
  failed: boolean;
  /** Search right away (the Search button). */
  searchNow: () => void;
  /** Stop any search and clear the box (after a place is picked). */
  reset: () => void;
};

/** Search-as-you-type for cities, cancelling stale requests so old results never replace newer ones. */
export function useCitySearch(): CitySearch {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Place[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [failed, setFailed] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const run = useCallback(async (q: string) => {
    abortRef.current?.abort();
    if (q.trim().length < MIN_QUERY_CHARS) {
      setResults(null);
      setSearching(false);
      return;
    }
    const controller = new AbortController();
    abortRef.current = controller;
    setSearching(true);
    setFailed(false);
    try {
      const found = await searchCities(q, controller.signal);
      if (!controller.signal.aborted) setResults(found);
    } catch {
      if (controller.signal.aborted) return;
      setResults(null);
      setFailed(true);
    } finally {
      if (!controller.signal.aborted) setSearching(false);
    }
  }, []);

  useEffect(() => {
    const id = setTimeout(() => void run(query), TYPING_PAUSE_MS);
    return () => clearTimeout(id);
  }, [query, run]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    setQuery("");
    setResults(null);
    setFailed(false);
    setSearching(false);
  }, []);

  return { query, setQuery, results, searching, failed, searchNow: () => void run(query), reset };
}
