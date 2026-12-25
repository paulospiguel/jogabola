import { LegalDocument } from "../_components/legal-document";
import { pageMetadata } from "../_components/site-metadata";
export default function Page() {
  return <LegalDocument kind="terms" />;
}

export const generateMetadata = pageMetadata("terms");
