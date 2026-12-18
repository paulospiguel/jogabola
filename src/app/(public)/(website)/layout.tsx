import Footer from "@/components/footer";
import HeaderHome from "@/components/header";
import { LegacySectionLinks } from "./_components/legacy-section-links";

export default function WebsiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen w-full flex-col bg-arena-bg font-[family-name:var(--font-inter)] text-arena-text">
      <HeaderHome />
      <LegacySectionLinks />
      {children}
      <Footer />
    </div>
  );
}
