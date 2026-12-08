import Footer from "@/components/Footer";
import Header from "@/components/Header";
import WeatherApp from "@/components/WeatherApp";

export default function Home() {
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-5">
        <WeatherApp />
      </main>
      <Footer />
    </>
  );
}
