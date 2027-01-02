import { notFound } from "next/navigation";
import { getCachedSession } from "@/lib/get-session";
import { isPlatformAdminEmail } from "@/lib/platform-admin";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getCachedSession();
  // Everyone who is not a platform admin sees a plain 404.
  if (!session?.user || !isPlatformAdminEmail(session.user.email)) notFound();
  return <main className="mx-auto max-w-3xl p-4 sm:p-8">{children}</main>;
}
