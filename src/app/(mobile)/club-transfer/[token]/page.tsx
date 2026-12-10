import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getClubTransferByToken } from "@/actions/club-transfer.actions";
import { getCachedSession } from "@/lib/get-session";
import { isPreLaunchEligible } from "@/lib/launch-gate";
import {
  ClubTransferLanding,
  type ClubTransferLandingInitial,
} from "./_components/club-transfer-landing";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function ClubTransferPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  const session = await getCachedSession();
  if (!session) {
    redirect(`/auth?next=${encodeURIComponent(`/club-transfer/${token}`)}`);
  }

  if (!(await isPreLaunchEligible(session.user.email))) {
    redirect("/waitlist");
  }

  const result = await getClubTransferByToken({ token });
  const initial: ClubTransferLandingInitial = result.success
    ? { ok: true, transfer: result.data }
    : { ok: false, code: result.error.code };

  return <ClubTransferLanding initial={initial} token={token} />;
}
