import { pageMetadata } from "../_components/site-metadata";

import { WaitlistForm } from "./waitlist-form";

export default async function WaitlistPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string | string[] }>;
}) {
  const { email } = await searchParams;
  return <WaitlistForm initialEmail={typeof email === "string" ? email : ""} />;
}

export const generateMetadata = pageMetadata("waitlist");
