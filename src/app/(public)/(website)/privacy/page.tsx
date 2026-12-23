import { LegalDocument } from "../_components/legal-document";
import { pageMetadata } from "../_components/site-metadata";
export default function Page() {
  return <LegalDocument kind="privacy" />;
}

export const generateMetadata = pageMetadata("privacy");
