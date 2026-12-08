import Footer from "@/components/Footer";
import Header from "@/components/Header";
import { LangProvider } from "@/components/LangProvider";
import SkipLink from "@/components/SkipLink";
import WeatherApp from "@/components/WeatherApp";

export default function Home() {
  return (
    <LangProvider>
      <SkipLink />
      <Header />
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-2xl flex-1 px-4 py-5 focus:outline-none">
        <WeatherApp />
      </main>
      <Footer />
    </LangProvider>
  );
}
