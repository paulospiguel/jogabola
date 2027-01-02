import { Bell, Check, Clock, Shield } from "lucide-react";
import { useTranslations } from "next-intl";
import type { CSSProperties, ReactNode } from "react";
import {
  CONFIRMED,
  initials,
  SQUAD_SIZE,
  useSampleSquad,
} from "./sample-squad";
import { useEuros } from "./use-euros";

export type MatchDay = "call" | "replies" | "prepare" | "play" | "settle";

const PITCH_COST = 48;
const SHARE = PITCH_COST / CONFIRMED;
const RECEIVED = SHARE * 6;

/** Percentages on the pitch, in squad order. */
const POSITIONS = [
  [50, 90],
  [22, 70],
  [50, 72],
  [78, 70],
  [24, 48],
  [50, 50],
  [76, 48],
  [30, 24],
  [70, 24],
  [50, 14],
] as const;

function bar(width: number) {
  return { "--w": `${width}%` } as CSSProperties;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="fd">
      <small>{label}</small>
      {children}
    </div>
  );
}

function Row({
  name,
  done,
  children,
}: {
  name: string;
  done?: boolean;
  children: ReactNode;
}) {
  return (
    <div>
      <i className="av">{initials(name)}</i>
      {name}
      <span className={done ? "ok" : undefined}>{children}</span>
    </div>
  );
}

function CallScreen() {
  const t = useTranslations("home.phone");
  const euros = useEuros();
  return (
    <>
      <h4>{t("newCallup")}</h4>
      <div className="seg">
        <span className="on">{t("game")}</span>
        <span>{t("training")}</span>
      </div>
      <Field label={t("name")}>{t("match")}</Field>
      <div className="two">
        <Field label={t("day")}>{t("thursday")}</Field>
        <Field label={t("time")}>{t("kickoff")}</Field>
      </div>
      <Field label={t("place")}>{t("venue")}</Field>
      <div className="two">
        <Field label={t("spots")}>{SQUAD_SIZE}</Field>
        <Field label={t("cost")}>{euros(PITCH_COST)}</Field>
      </div>
      <Field label={t("who")}>{t("whoValue")}</Field>
      <div className="pb">{t("send")}</div>
    </>
  );
}

function Tabs({ active }: { active: "squad" | "sides" }) {
  const t = useTranslations("home.phone");
  return (
    <div className="tabs">
      {(["squad", "sides", "place", "chat"] as const).map(tab => (
        <span key={tab} className={tab === active ? "on" : undefined}>
          {t(tab)}
        </span>
      ))}
    </div>
  );
}

function RepliesScreen() {
  const t = useTranslations("home.phone");
  const squad = useSampleSquad();
  return (
    <>
      <div className="tk">
        <u>{t("short")}</u>
        <b>{t("match")}</b>
        <span>{t("venue")}</span>
      </div>
      <Tabs active="squad" />
      <b>{t("count", { count: CONFIRMED, total: SQUAD_SIZE })}</b>
      <div className="bar" style={bar((CONFIRMED / SQUAD_SIZE) * 100)}>
        <i />
      </div>
      <div className="cnt">
        <span className="on">
          <b>{CONFIRMED}</b>
          {t("confirmed")}
        </span>
        <span>
          <b>{SQUAD_SIZE - CONFIRMED}</b>
          {t("silent")}
        </span>
        <span>
          <b>0</b>
          {t("out")}
        </span>
      </div>
      <div className="rows">
        {[0, 1, 2, 3, 4, 9].map(index => {
          const { name, confirmed } = squad[index];
          const Icon = confirmed ? Check : Clock;
          return (
            <Row key={name} name={name} done={confirmed}>
              <Icon className="i" />
              {t(confirmed ? "yes" : "silent")}
            </Row>
          );
        })}
      </div>
    </>
  );
}

function PrepareScreen() {
  const t = useTranslations("home.phone");
  const squad = useSampleSquad();
  return (
    <>
      <Tabs active="sides" />
      <div className="seg">
        <span className="on">{t("pitch")}</span>
        <span>{t("list")}</span>
      </div>
      <div className="pit">
        <svg
          viewBox="0 0 100 112"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M4 4h92v104H4zM4 56h92M28 4v16h44V4M28 108V92h44v16" />
          <circle cx="50" cy="56" r="13" />
        </svg>
        {squad.map((player, index) => (
          <span
            key={player.name}
            className={player.confirmed ? undefined : "q"}
            style={
              {
                "--n": index,
                left: `${POSITIONS[index][0]}%`,
                top: `${POSITIONS[index][1]}%`,
              } as CSSProperties
            }
          >
            {player.initials}
          </span>
        ))}
      </div>
      <Field label={t("board")}>{t("notice")}</Field>
      <Field label={t("chatFrom", { name: squad[2].name })}>
        {t("chatText")}
      </Field>
    </>
  );
}

const GOALS = [
  [3, 12],
  [0, 20],
  [7, 27],
  [8, 29],
] as const;

function PlayScreen({ seconds }: { seconds: number }) {
  const t = useTranslations("home.phone");
  const squad = useSampleSquad();
  const clock = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  return (
    <>
      <h4>{t("timer")}</h4>
      <div className="clock">
        <b>{clock}</b>
        {t("half")}
      </div>
      <div className="score">
        <span>
          {t("light")}
          <b>3</b>
        </span>
        –
        <span>
          {t("dark")}
          <b>2</b>
        </span>
      </div>
      <div className="rows">
        {GOALS.map(([player, minute]) => (
          <Row key={minute} name={squad[player].name}>
            {t("goal", { minute })}
          </Row>
        ))}
      </div>
      <div className="pb">{t("addGoal")}</div>
    </>
  );
}

function SettleScreen() {
  const t = useTranslations("home.phone");
  const euros = useEuros();
  const squad = useSampleSquad();
  return (
    <>
      <h4>{t("charges")}</h4>
      <div className="sum">
        <small>{t("received", { total: euros(PITCH_COST) })}</small>
        <b>{euros(RECEIVED)}</b>
        <div className="bar" style={bar((RECEIVED / PITCH_COST) * 100)}>
          <i />
        </div>
        <small>{t("split", { amount: euros(SHARE), count: CONFIRMED })}</small>
      </div>
      <b>{t("review")}</b>
      <div className="rows">
        <Row name={squad[5].name}>{t("proof")}</Row>
      </div>
      <b>{t("status")}</b>
      <div className="rows">
        <Row name={squad[6].name}>{t("pending")}</Row>
        {[0, 2, 3].map(index => (
          <Row key={index} name={squad[index].name} done>
            <Check className="i" />
            {t("paid")}
          </Row>
        ))}
      </div>
    </>
  );
}

/** An Arena screen from the sample week. Decorative: the text tells the story. */
export function MatchWeekScreen({
  day,
  seconds,
}: {
  day: MatchDay;
  seconds: number;
}) {
  const t = useTranslations("home.phone");
  return (
    <div className="phone">
      <div className="ph">
        <Shield className="i" />
        <div>
          <b>{t("team")}</b>
          <small>{t("independent")}</small>
        </div>
        <Bell className="i" />
      </div>
      <div className="bd">
        {day === "call" && <CallScreen />}
        {day === "replies" && <RepliesScreen />}
        {day === "prepare" && <PrepareScreen />}
        {day === "play" && <PlayScreen seconds={seconds} />}
        {day === "settle" && <SettleScreen />}
      </div>
    </div>
  );
}
