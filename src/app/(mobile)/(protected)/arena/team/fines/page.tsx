import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getTeamFinePolicy } from "@/actions/fines.actions";
import { ScreenHeader } from "@/components/arena/screen-header";
import { FinePolicyForm } from "./policy-form";

export default async function TeamFinesPage({
  searchParams,
}: {
  searchParams: Promise<{ teamId?: string }>;
}) {
  const teamId = Number((await searchParams).teamId);
  if (!teamId) redirect("/arena/team");
  const [t, policy] = await Promise.all([
    getTranslations("finePolicy"),
    getTeamFinePolicy({ teamId }),
  ]);
  if (!policy.success) notFound();
  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 p-4">
      <ScreenHeader
        title={t("title")}
        eyebrow={policy.data.name}
        back={{ href: `/arena/team?teamId=${teamId}`, label: t("back") }}
      />
      <FinePolicyForm
        teamId={teamId}
        amount={policy.data.amount}
        pending={policy.data.pending}
      />
    </div>
  );
}
