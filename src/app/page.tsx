import { AboutSection } from "@/components/organisms/about-section";
import { BeyondSection } from "@/components/organisms/beyond-section";
import { ContactFooter } from "@/components/organisms/contact-footer";
import { Hero } from "@/components/organisms/hero";
import { StackSection } from "@/components/organisms/stack-section";
import { WorkSection } from "@/components/organisms/work-section";
import { PortfolioLayout } from "@/components/templates/portfolio-layout";

/**
 * The portfolio, in scroll order.
 *
 * The bands are numbered 001–005 in `src/content/sections.ts`; "Beyond Code"
 * (004) inverts to ink-on-bone and the footer carries 005, which is why the
 * contact band lives outside `<main>` as the document's `contentinfo`.
 */
export default function Home() {
  return (
    <PortfolioLayout>
      <main id="main">
        <Hero />
        <AboutSection />
        <WorkSection />
        <StackSection />
        <BeyondSection />
      </main>

      <ContactFooter />
    </PortfolioLayout>
  );
}
