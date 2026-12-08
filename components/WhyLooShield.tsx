/** Short "why this matters / how it works" card: the problem statement, in plain words. */
export default function WhyLooShield() {
  const steps = [
    { icon: "🌤️", title: "Real forecast", text: "Hourly heat and humidity for your city from Open-Meteo." },
    { icon: "🧮", title: "Risk for your job", text: "Feels-like + wet-bulb heat, adjusted for heavy work." },
    { icon: "🕒", title: "Safe hours", text: "The best times to work, rest and drink water." },
  ];
  return (
    <section aria-labelledby="why-heading" className="card">
      <h2 id="why-heading" className="flex items-center gap-2 text-xl font-extrabold">
        <span aria-hidden="true">🌍</span>Why LooShield?
      </h2>
      <p className="mt-2 text-base leading-relaxed text-stone-800">
        India&apos;s heatwaves are getting <strong>longer, hotter and more humid</strong> every year. Delivery riders,
        builders, farm workers and vendors can&apos;t stay indoors, and humid heat is the most dangerous kind because
        sweat stops cooling the body. Weather apps show a number; LooShield turns it into{" "}
        <strong>when it is safe to work</strong>.
      </p>
      <ol className="mt-4 grid gap-3 sm:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.title} className="rounded-2xl bg-loo-50 p-3 ring-1 ring-loo-100">
            <p className="flex items-center gap-2 text-base font-extrabold">
              <span aria-hidden="true" className="text-2xl">
                {s.icon}
              </span>
              <span>
                <span className="sr-only">Step {i + 1}: </span>
                {s.title}
              </span>
            </p>
            <p className="mt-1 text-sm font-medium text-stone-800">{s.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
