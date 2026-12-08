export default function Footer() {
  return (
    <footer className="mt-10 border-t-4 border-loo-200 bg-white">
      <div className="mx-auto max-w-2xl space-y-4 px-4 py-6 text-base">
        <div className="rounded-xl bg-red-50 p-4 ring-2 ring-red-200">
          <p className="font-bold text-red-900">In an emergency, call:</p>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <a
              href="tel:112"
              className="flex min-h-14 items-center justify-center rounded-lg bg-red-700 px-3 text-lg font-bold text-white"
            >
              <span aria-hidden="true">📞&nbsp;</span>112 Emergency
            </a>
            <a
              href="tel:108"
              className="flex min-h-14 items-center justify-center rounded-lg bg-red-700 px-3 text-lg font-bold text-white"
            >
              <span aria-hidden="true">🚑&nbsp;</span>108 Ambulance
            </a>
          </div>
        </div>
        <p className="text-stone-700">
          This is guidance, not medical advice. In an emergency call{" "}
          <strong>112</strong> (national emergency) or <strong>108</strong>{" "}
          (ambulance).
        </p>
        <p className="text-stone-700">
          Weather data by{" "}
          <a
            href="https://open-meteo.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-loo-800 underline underline-offset-2"
          >
            Open-Meteo.com
          </a>{" "}
          (CC BY 4.0).
        </p>
      </div>
    </footer>
  );
}
