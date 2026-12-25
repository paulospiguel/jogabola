import { useTranslations } from "next-intl";
import { summarizeResponses } from "../../../_utils/responses";

export function PresenceCard({ history }: { history: { status: string }[] }) {
  const t = useTranslations("arenaAthleteProfile");
  const { counts, total, rate } = summarizeResponses(history);
  return (
    <div className="sq-responses">
      <p>
        {t("presence.rate")} <strong>{rate === null ? "—" : `${rate}%`}</strong>
      </p>
      <dl>
        {(
          [
            "confirmed",
            "refused",
            "reserve",
            "pending",
            "cancelled",
            "unknown",
          ] as const
        ).map(
          key =>
            counts[key] > 0 && (
              <div key={key}>
                <dt>{t(`attendanceStatus.${key}`)}</dt>
                <dd>{counts[key]}</dd>
              </div>
            ),
        )}
      </dl>
      <p>{t("presence.footnote", { total })}</p>
    </div>
  );
}
