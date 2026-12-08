export default function Header() {
  return (
    <header className="bg-gradient-to-r from-loo-700 via-loo-600 to-loo-500 text-white">
      <div className="mx-auto max-w-2xl px-4 py-5">
        <h1 className="text-3xl font-extrabold tracking-tight">
          <span aria-hidden="true">🛡️ </span>LooShield
        </h1>
        <p className="mt-1 text-lg font-medium leading-snug text-loo-50">
          Know when it&apos;s safe to work in the heat.
        </p>
      </div>
    </header>
  );
}
