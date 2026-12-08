import Footer from "@/components/Footer";
import Header from "@/components/Header";
import WeatherApp from "@/components/WeatherApp";

export default function Home() {
  return (
    <>
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-ink px-4 py-3 font-bold text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        Skip to main content
      </a>
      <Header />
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-2xl flex-1 px-4 py-5 focus:outline-none">
        <WeatherApp />
      </main>
      <Footer />
    </>
  );
}
