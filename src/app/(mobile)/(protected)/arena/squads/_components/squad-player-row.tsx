"use client";
import { ChevronRight, Clock3, Mail, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { JbAvatar } from "@/components/arena/avatar";
import { NationalityFlag } from "@/components/arena/nationality-flag";
import { OwnerBadge } from "@/components/arena/owner-badge";
import type { SquadPlayer } from "@/hooks/use-squad";
import { athleteProfileHref } from "@/lib/athlete-slug";
import { normalizePlayerSector } from "../_utils/squad-sectors";

interface Props {
  player: SquadPlayer;
  index: number;
  cards: boolean;
  self: boolean;
  onEmail?: (id: string) => void;
}

export function SquadPlayerRow({
  player: p,
  index,
  cards,
  self,
  onEmail,
}: Props) {
  const t = useTranslations("arenaSquad"),
    s = useTranslations("plantel"),
    staff = useTranslations("teamStaff");
  const role = p.isTeamOwner
    ? staff("owner")
    : p.staffTitle
      ? staff(`titles.${p.staffTitle}`)
      : null;
  const pos = normalizePlayerSector(p.position);
  const position = pos === "OTHER" ? t("sectors.OTHER") : t(`positions.${pos}`);
  const Mark = p.isVerified ? ShieldCheck : Clock3;
  const pending = t("status.pendingVerify");
  const flag = p.nationality && (
    <NationalityFlag nationality={p.nationality} size={19} />
  );
  const email = onEmail && p.email && (
    <button
      type="button"
      className="press sq-mail"
      aria-label={t("email.title", { name: p.name })}
      onClick={() => onEmail(p.id)}
    >
      <Mail size={19} />
    </button>
  );
  const identity = (
    <span className="sq-id">
      <strong title={p.name}>{p.name}</strong>
      <span>
        {cards ? position : !p.isVerified ? pending : role || position}
        {self && <> · {s("you")}</>}
      </span>
    </span>
  );
  return (
    <li
      className={p.isVerified ? "sq-person" : "sq-person sq-pending"}
      style={{ animationDelay: `${Math.min(10, index) * 33}ms` }}
    >
      <Link href={athleteProfileHref(p)} className="press" prefetch={false}>
        {p.shirtNumber != null && (
          <span className="sq-number">{p.shirtNumber}</span>
        )}
        <span className="sq-face" aria-hidden="true">
          <JbAvatar
            image={p.image}
            name={p.name}
            size={cards ? 88 : 42}
            className={cards ? "sq-card-avatar" : undefined}
          />
          <Mark className="sq-verification" size={20} />
        </span>
        {p.isVerified && (
          <span className="sr-only">{t("filters.verified")}</span>
        )}
        {identity}
        {flag}
        {cards &&
          role &&
          (p.isTeamOwner ? (
            <OwnerBadge label={role} />
          ) : (
            <span className="sq-badge">{role}</span>
          ))}
        {cards ? (
          <span className="sq-value">
            {p.isVerified ? (
              <>
                {s("rating")}
                <b>
                  {p.selfRating == null ? "—" : Math.round(p.selfRating * 10)}
                  <small>/100</small>
                </b>
              </>
            ) : (
              <>
                <Clock3 size={16} />
                {pending}
              </>
            )}
          </span>
        ) : (
          <ChevronRight size={19} aria-hidden />
        )}
      </Link>
      {email}
    </li>
  );
}
