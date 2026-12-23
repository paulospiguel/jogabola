import "./pages.css";
import Footer from "@/components/footer";
import Header from "@/components/header";
import { LegacySectionLinks } from "./_components/legacy-section-links";
import { siteAccess } from "./_components/site-access";
import { SiteNavigation } from "./_components/site-navigation";
export default async function WebsiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const access = await siteAccess();
  return (
    <div className="flex min-h-screen w-full flex-col bg-[#fbfbf7] font-[family-name:var(--font-inter)] text-[#102e22]">
      <SiteNavigation value={access}>
        <Header />
        <LegacySectionLinks />
        {children}
        <Footer />
      </SiteNavigation>
    </div>
  );
}
