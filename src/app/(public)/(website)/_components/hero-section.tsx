import { ArrowDown, Check } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { CSSProperties } from "react";
import { FREE_PLAN_LIMITS } from "@/constants/plans";
import { HomeAction } from "./home-action";
import { CONFIRMED, SQUAD_SIZE, useSampleSquad } from "./sample-squad";

/** Where each player in the photo stands, and when their reply lands. */
const TAGS = [
  { player: 4, left: "37%", top: "28%", delay: "0.9s" },
  { player: 0, left: "47.5%", top: "25%", delay: "1.5s" },
  { player: 2, left: "60.5%", top: "28.5%", delay: "2.1s" },
  { player: 3, left: "80.5%", top: "29%", delay: "2.7s" },
] as const;

/** Seconds until each confirmed seat fills; the first four match the photo. */
const SEAT_DELAYS: Record<number, number> = {
  4: 1.1,
  0: 1.7,
  2: 2.3,
  3: 2.9,
  5: 3.2,
  6: 3.42,
  7: 3.64,
  8: 3.86,
};

export function HeroSection() {
  const t = useTranslations("home.hero");
  const squad = useSampleSquad();
  return (
    <section className="hero">
      <div className="plane">
        <Image
          src="/images/website/jb-chegada.webp"
          alt={t("photo")}
          width={1376}
          height={768}
          loading="eager"
          fetchPriority="high"
          sizes="(max-width: 1000px) 1000px, max(100vw, 179vh)"
        />
        {TAGS.map(({ player, left, top, delay }, index) => (
          <span
            key={player}
            aria-hidden="true"
            className={`tag t${index + 1}`}
            style={{ left, top, "--d": delay } as CSSProperties}
          >
            <i>
              <Check className="i" />
            </i>
            {t("confirmed", { name: squad[player].firstName })}
          </span>
        ))}
      </div>
      <div className="wrap">
        <div>
          <h1>
            {t("lead")} <em>{t("accent")}</em>
          </h1>
          <p className="sub">{t("body")}</p>
          <div className="cta">
            <HomeAction location="hero" />
            <Link className="lnk press" href="/#product">
              {t("more")}
              <ArrowDown className="i" aria-hidden />
            </Link>
          </div>
          <small>
            {t("limits", {
              teams: FREE_PLAN_LIMITS.maxTeams,
              players: FREE_PLAN_LIMITS.maxPlayersPerTeam,
              events: FREE_PLAN_LIMITS.maxEventsPerMonth,
            })}
          </small>
        </div>
        <aside
          className="roll"
          aria-label={t("rollLabel", { count: CONFIRMED, total: SQUAD_SIZE })}
        >
          <header>
            <span>{t("game")}</span>
            <span>{t("example")}</span>
          </header>
          <strong aria-hidden="true">
            <span className="count" />
            <small>{t("tally", { total: SQUAD_SIZE })}</small>
          </strong>
          <div className="seats" aria-hidden="true">
            {squad.map((player, index) => (
              <span
                key={player.name}
                className={player.confirmed ? "in" : undefined}
                style={
                  { "--d": `${SEAT_DELAYS[index] ?? 0}s` } as CSSProperties
                }
              >
                {player.initials}
              </span>
            ))}
          </div>
        </aside>
      </div>
    </section>
  );
}
