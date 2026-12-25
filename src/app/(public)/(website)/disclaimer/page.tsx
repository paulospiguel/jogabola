import { LegalDocument } from "../_components/legal-document";
import { pageMetadata } from "../_components/site-metadata";
export default function Page() {
  return <LegalDocument kind="disclaimer" />;
}

export const generateMetadata = pageMetadata("disclaimer");
