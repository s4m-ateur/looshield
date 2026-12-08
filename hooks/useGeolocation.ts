"use client";

import { useState } from "react";
import { MY_LOCATION_ID, type Place } from "@/lib/weather";

export type GeoError = "geoUnsupported" | "geoDenied" | "geoFailed";

const GEO_OPTIONS: PositionOptions = { enableHighAccuracy: false, timeout: 10_000, maximumAge: 10 * 60_000 };

/** "Use my location": asks the browser for a rough position and hands it back as a Place. */
export function useGeolocation(onFound: (place: Place) => void): {
  locating: boolean;
  error: GeoError | null;
  locate: () => void;
  clearError: () => void;
} {
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<GeoError | null>(null);

  function locate(): void {
    if (!("geolocation" in navigator)) {
      setError("geoUnsupported");
      return;
    }
    setLocating(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        onFound({ id: MY_LOCATION_ID, name: "My location", latitude: pos.coords.latitude, longitude: pos.coords.longitude });
      },
      (err) => {
        setLocating(false);
        setError(err.code === err.PERMISSION_DENIED ? "geoDenied" : "geoFailed");
      },
      GEO_OPTIONS,
    );
  }

  return { locating, error, locate, clearError: () => setError(null) };
}
