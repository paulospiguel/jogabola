import { EvolutionSection } from "../_components/evolution-section";
import { FinalCtaSection } from "../_components/final-cta-section";
import { GuardrailsSection } from "../_components/guardrails-section";

export default function AiClubPage() {
  return (
    <main className="relative overflow-x-clip bg-[#06090D] pt-24 text-arena-text">
      <EvolutionSection headingAs="h1" />
      <GuardrailsSection />
      <FinalCtaSection />
    </main>
  );
}
