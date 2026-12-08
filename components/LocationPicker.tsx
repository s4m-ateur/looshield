"use client";

import StepHeading from "@/components/StepHeading";
import { useLang } from "@/components/LangProvider";
import { useCitySearch } from "@/hooks/useCitySearch";
import { useGeolocation } from "@/hooks/useGeolocation";
import { placeName } from "@/lib/i18n";
import { DEFAULT_CITIES, MAX_QUERY_LENGTH, placeLabel, type Place } from "@/lib/weather";

type Props = {
  selected: Place | null;
  onSelect: (place: Place) => void;
};

/** Step 1: popular-city chips, a search box, and "Use my location". */
export default function LocationPicker({ selected, onSelect }: Props) {
  const { t } = useLang();
  const search = useCitySearch();
  const geo = useGeolocation(choose);
  const { query, results, searching } = search;
  const error = geo.error ?? (search.failed ? "searchFailed" : null);

  function choose(place: Place) {
    search.reset();
    geo.clearError();
    onSelect(place);
  }

  return (
    <section aria-labelledby="loc-heading" className="card">
      <StepHeading step={1} id="loc-heading">
        {t.location.heading}
      </StepHeading>

      {selected && (
        <p className="mt-3 flex items-center gap-2 rounded-xl bg-loo-50 px-3 py-2 text-base font-bold text-loo-800 ring-1 ring-loo-200">
          <span aria-hidden="true">📍</span>
          {placeName(selected, t)}
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label={t.location.popular}>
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
              {t.cityName[c.id] ?? c.name}
            </button>
          );
        })}
      </div>

      <form
        className="mt-3 flex gap-2"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          search.searchNow();
        }}
      >
        <label htmlFor="city-search" className="sr-only">
          {t.location.searchLabel}
        </label>
        <input
          id="city-search"
          type="search"
          inputMode="search"
          autoComplete="off"
          maxLength={MAX_QUERY_LENGTH}
          placeholder={t.location.placeholder}
          value={query}
          onChange={(e) => {
            geo.clearError();
            search.setQuery(e.target.value);
          }}
          className="min-h-12 min-w-0 flex-1 rounded-lg border-2 border-stone-500 bg-white px-3 text-lg placeholder:text-stone-500 focus:border-loo-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-loo-300"
        />
        <button
          type="submit"
          className="min-h-12 shrink-0 rounded-lg bg-loo-700 px-4 text-base font-bold text-white hover:bg-loo-800"
        >
          {t.location.search}
        </button>
      </form>

      <button
        type="button"
        onClick={geo.locate}
        disabled={geo.locating}
        className="mt-2 flex min-h-12 w-full items-center justify-center gap-2 rounded-lg border-2 border-loo-600 bg-white px-4 text-base font-bold text-loo-800 hover:bg-loo-50 disabled:opacity-60"
      >
        <span aria-hidden="true">🎯</span>
        {geo.locating ? t.location.finding : t.location.useMine}
      </button>

      <div aria-live="polite">
        {searching && <p className="mt-3 text-base text-stone-800">{t.location.searching}</p>}
        {error && (
          <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-base font-medium text-red-800 ring-1 ring-red-200">
            {t.location[error]}
          </p>
        )}
        {results && !searching && results.length === 0 && (
          <p className="mt-3 text-base text-stone-700">{t.location.noResults(query.trim())}</p>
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
