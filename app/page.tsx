import Footer from "@/components/Footer";
import Header from "@/components/Header";
import WeatherApp from "@/components/WeatherApp";

export default function Home() {
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-5">
        <p className="mb-4 text-lg leading-relaxed text-stone-700">
          Pick your city and your type of work. LooShield shows the heat risk
          hour by hour and the safest times to work.
        </p>
        <WeatherApp />
      </main>
      <Footer />
    </>
  );
}
