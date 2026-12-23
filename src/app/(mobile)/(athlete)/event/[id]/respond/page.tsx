import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getEvent } from "@/actions/match-sessions.actions";
import { getCachedSession } from "@/lib/get-session";
import { CallupResponse } from "./response";

interface Props {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ choice?: string }>;
}

export default async function CallupResponsePage({
  params,
  searchParams,
}: Props) {
  const [{ id }, { choice }, session] = await Promise.all([
    params,
    searchParams,
    getCachedSession(),
  ]);
  if (choice !== "yes" && choice !== "no") notFound();

  const returnTo = `/event/${encodeURIComponent(id)}/respond?choice=${choice}`;
  if (!session?.user?.id)
    redirect(`/auth?next=${encodeURIComponent(returnTo)}`);

  const result = await getEvent(id);
  if (!result.success) notFound();

  const t = await getTranslations("callupWorkflow");
  return (
    <main className="mx-auto max-w-lg px-4 py-8 text-arena-text">
      <h1 className="jb-title">{t("respondTitle")}</h1>
      <h2 className="mt-4 text-lg font-bold">{result.data.title}</h2>
      <CallupResponse
        eventId={result.data.id}
        eventHref={`/event/${id}`}
        userId={session.user.id}
        shareToken={result.data.slug ?? undefined}
        choice={choice}
      />
    </main>
  );
}
