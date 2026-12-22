import { BottomNav } from "@/components/BottomNav";
import { Contact } from "@/components/Contact";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { HowItWorks } from "@/components/HowItWorks";
import { Plans } from "@/components/Plans";
import { TrackPreview } from "@/components/TrackPreview";

export default function Home() {
  return (
    <>
      <Header />
      <main className="flex-1">
        <Hero />
        <Plans />
        <HowItWorks />
        <TrackPreview />
        <Contact />
      </main>
      <Footer />
      <BottomNav />
    </>
  );
}
