import { Navbar } from "@/components/landing/Navbar";
import { HeroSection } from "@/components/landing/HeroSection";
import { FeatureCards } from "@/components/landing/FeatureCards";
import { CtaSection, Footer } from "@/components/landing/CtaSection";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--background)] text-[var(--text-primary)]">
      <Navbar />
      <main className="flex-1">
        <HeroSection />
        <FeatureCards />
        <CtaSection />
      </main>
      <Footer />
    </div>
  );
}
