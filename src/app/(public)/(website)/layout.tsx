import "./pages.css";
import "./site.css";
import { cookies } from "next/headers";
import Footer from "@/components/footer";
import Header from "@/components/header";
import { SITE_THEME_COOKIE, siteTheme } from "@/lib/site-theme";
import { LegacySectionLinks } from "./_components/legacy-section-links";
import { siteAccess } from "./_components/site-access";
import { SiteNavigation } from "./_components/site-navigation";
import { SiteFrame } from "./_components/site-theme";
export default async function WebsiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const access = await siteAccess();
  const theme = siteTheme((await cookies()).get(SITE_THEME_COOKIE)?.value);
  return (
    <SiteFrame initialTheme={theme}>
      <SiteNavigation value={access}>
        <Header />
        <LegacySectionLinks />
        {children}
        <Footer />
      </SiteNavigation>
    </SiteFrame>
  );
}
