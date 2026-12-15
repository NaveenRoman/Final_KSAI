"use client";

import React from "react";
import dynamic from "next/dynamic";
import { BackgroundParticles } from "@/components/canvas/BackgroundParticles";
import { Navbar } from "@/components/sections/Navbar";
import { HeroSection } from "@/components/sections/HeroSection";
import { TrustedSection } from "@/components/sections/TrustedSection";

const FeaturesSection = dynamic(() =>
  import("@/components/sections/FeaturesSection").then((m) => m.FeaturesSection)
);
const TimelineSection = dynamic(() =>
  import("@/components/sections/TimelineSection").then((m) => m.TimelineSection)
);
const ProductsSection = dynamic(() =>
  import("@/components/sections/ProductsSection").then((m) => m.ProductsSection)
);
const DemoSection = dynamic(() =>
  import("@/components/sections/DemoSection").then((m) => m.DemoSection)
);
const StatsSection = dynamic(() =>
  import("@/components/sections/StatsSection").then((m) => m.StatsSection)
);
const TestimonialsSection = dynamic(() =>
  import("@/components/sections/TestimonialsSection").then((m) => m.TestimonialsSection)
);
const PricingSection = dynamic(() =>
  import("@/components/sections/PricingSection").then((m) => m.PricingSection)
);
const FAQSection = dynamic(() =>
  import("@/components/sections/FAQSection").then((m) => m.FAQSection)
);
const CTASection = dynamic(() =>
  import("@/components/sections/CTASection").then((m) => m.CTASection)
);
const Footer = dynamic(() =>
  import("@/components/sections/Footer").then((m) => m.Footer)
);

export default function Home() {
  return (
    <main className="relative min-h-screen bg-[#09090B] text-white overflow-x-hidden selection:bg-cyan-500 selection:text-black">
      {/* Dynamic Background Grid & Particles */}
      <BackgroundParticles />

      {/* Navigation Header */}
      <Navbar />

      {/* Hero Section with 3D Core */}
      <HeroSection />

      {/* Trusted Client Logos 3D Marquee */}
      <TrustedSection />

      {/* Features Section with 3D Mini-Canvases */}
      <FeaturesSection />

      {/* Interactive 3D Journey Timeline */}
      <TimelineSection />

      {/* Product Modules */}
      <ProductsSection />

      {/* 3D Floating Laptop Live OS Demo */}
      <DemoSection />

      {/* Animated Glowing Statistics Counters */}
      <StatsSection />

      {/* Spatial 3D Floating Testimonials */}
      <TestimonialsSection />

      {/* 3D Pricing Matrix */}
      <PricingSection />

      {/* FAQ Accordion */}
      <FAQSection />

      {/* Final Conversion CTA */}
      <CTASection />

      {/* Constellation Footer */}
      <Footer />
    </main>
  );
}
