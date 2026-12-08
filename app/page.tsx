import Footer from "@/components/Footer";
import Header from "@/components/Header";

export default function Home() {
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-5">
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-loo-100">
          <h2 className="text-xl font-bold">Heat safety for outdoor work</h2>
          <p className="mt-2 text-lg leading-relaxed text-stone-700">
            Pick your city and your type of work. LooShield shows the heat risk
            hour by hour and the safest times to work.
          </p>
        </section>
      </main>
      <Footer />
    </>
  );
}
