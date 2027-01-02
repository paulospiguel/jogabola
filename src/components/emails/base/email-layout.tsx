import {
  Body,
  Container,
  Head,
  Html,
  Img,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import type * as React from "react";
import { emailMessages } from "@/lib/email-messages";

/**
 * Design tokens for transactional e-mails.
 *
 * Mirrors the light Arena theme from `.agents/context/DESIGN.md`
 * (Midnight Navy + Verde Arena + Lima). E-mail clients do not support CSS
 * variables, so values are inlined here. Keep in sync with the design system.
 */
export const colors = {
  canvas: "#F5F7FA",
  surface: "#FFFFFF",
  surfaceEl: "#F0F4FA",
  border: "#CBD4E3",
  borderSoft: "#E2E8F0",
  navy: "#04114A",
  navyBorder: "#14256A",
  primary: "#06783B",
  primaryDark: "#14532D",
  primarySoft: "#E6F4EC",
  lima: "#C6FF00",
  limaSoft: "#F1F5BD",
  text: "#04114A",
  textSec: "#374151",
  textMuted: "#52617A",
  textFaint: "#66738C",
  success: "#087A48",
  successSoft: "#E6F4EC",
  warning: "#855400",
  warningSoft: "#FEF3C7",
  danger: "#B42318",
  dangerSoft: "#FEE4E2",
  info: "#075D8A",
  infoSoft: "#E0F2FE",
  highlight: "#F59E0B",
};

export const fonts = {
  display:
    "'Barlow Condensed', 'Arial Narrow', 'Helvetica Neue', Arial, sans-serif",
  body: "'Manrope', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  mono: "'SFMono-Regular', Menlo, Consolas, 'Courier New', monospace",
};

export const APP_URL = (
  process.env.NEXT_PUBLIC_APP_URL || "https://jogabola.app"
).replace(/\/$/, "");
export const FROM_NAME = "JogaBola";

/** Absolute URL of an image under `public/email/` (clients need absolute URLs). */
export function emailImage(name: string) {
  return `${APP_URL}/email/${name}`;
}

export type EmailTone =
  | "navy"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "lima";

export type EmailBadge =
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "lima"
  | "lock"
  | "shield"
  | "wallet"
  | "users"
  | "calendar"
  | "mail"
  | "clock"
  | "clipboard";

interface HeroProps {
  /** Small uppercase label shown in a lima pill. */
  kicker: string;
  title: string;
  subtitle?: React.ReactNode;
  badge?: EmailBadge;
}

interface EmailLayoutProps {
  /** Language of the recipient. Portuguese when it is not known. */
  locale?: string | null;
  preview: string;
  hero: HeroProps;
  children: React.ReactNode;
  /** Small print under the card (e.g. why the e-mail was received). */
  footnote?: React.ReactNode;
}

export function EmailLayout({
  locale,
  preview,
  hero,
  children,
  footnote,
}: EmailLayoutProps) {
  const { locale: language, t } = emailMessages(locale);
  return (
    <Html lang={language} dir="ltr">
      <Head>
        <meta name="color-scheme" content="light" />
        <meta name="supported-color-schemes" content="light" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@700;800&family=Manrope:wght@400;500;600;700;800&display=swap"
        />
      </Head>
      <Preview>{preview}</Preview>
      <Body
        style={{
          backgroundColor: colors.canvas,
          fontFamily: fonts.body,
          margin: 0,
          padding: "32px 12px",
          color: colors.text,
        }}
      >
        <Container style={{ maxWidth: 560, margin: "0 auto", width: "100%" }}>
          {/* Card: hero + body */}
          <table
            role="presentation"
            width="100%"
            cellPadding={0}
            cellSpacing={0}
            style={{
              backgroundColor: colors.surface,
              border: `1px solid ${colors.border}`,
              borderRadius: 16,
              borderCollapse: "separate",
              overflow: "hidden",
            }}
          >
            <tbody>
              <tr>
                <td style={{ padding: 0 }}>
                  <Hero {...hero} />
                </td>
              </tr>
              <tr>
                <td style={{ padding: 0 }}>{children}</td>
              </tr>
            </tbody>
          </table>

          <Footer footnote={footnote} t={t} />
        </Container>
      </Body>
    </Html>
  );
}

function Hero({ kicker, title, subtitle, badge }: HeroProps) {
  return (
    <table
      role="presentation"
      width="100%"
      cellPadding={0}
      cellSpacing={0}
      style={{
        backgroundColor: colors.navy,
        backgroundImage: `url(${emailImage("hero-pitch.png")})`,
        backgroundSize: "cover",
        backgroundPosition: "right center",
        backgroundRepeat: "no-repeat",
        borderBottom: `4px solid ${colors.lima}`,
      }}
    >
      <tbody>
        <tr>
          <td style={{ padding: "24px 28px 0" }}>
            <Img
              src={emailImage("logo-white.png")}
              alt="JogaBola"
              width={132}
              height={75}
              style={{ display: "block", width: 132, height: "auto" }}
            />
          </td>
        </tr>
        <tr>
          <td style={{ padding: "20px 28px 28px" }}>
            {badge ? (
              <Img
                src={emailImage(`badge-${badge}.png`)}
                alt=""
                width={48}
                height={48}
                style={{ display: "block", margin: "0 0 14px" }}
              />
            ) : null}
            <span
              style={{
                display: "inline-block",
                backgroundColor: colors.lima,
                color: colors.navy,
                fontFamily: fonts.body,
                fontSize: 10,
                fontWeight: 800,
                letterSpacing: "1.5px",
                textTransform: "uppercase",
                lineHeight: "14px",
                padding: "4px 10px",
                borderRadius: 6,
              }}
            >
              {kicker}
            </span>
            <h1
              style={{
                fontFamily: fonts.display,
                fontSize: 34,
                fontWeight: 800,
                lineHeight: "36px",
                letterSpacing: "0.2px",
                textTransform: "uppercase",
                color: "#FFFFFF",
                margin: "12px 0 0",
              }}
            >
              {title}
            </h1>
            {subtitle ? (
              <p
                style={{
                  fontSize: 14,
                  lineHeight: "22px",
                  color: "#C3CFE6",
                  margin: "10px 0 0",
                }}
              >
                {subtitle}
              </p>
            ) : null}
          </td>
        </tr>
      </tbody>
    </table>
  );
}

function Footer({
  footnote,
  t,
}: {
  footnote?: React.ReactNode;
  t: ReturnType<typeof emailMessages>["t"];
}) {
  const linkStyle = {
    color: colors.textMuted,
    textDecoration: "underline",
  } as const;
  return (
    <Section style={{ padding: "24px 12px 0", textAlign: "center" }}>
      {footnote ? (
        <Text
          style={{
            fontSize: 12,
            lineHeight: "19px",
            color: colors.textMuted,
            margin: "0 0 16px",
          }}
        >
          {footnote}
        </Text>
      ) : null}
      <Img
        src={emailImage("logo.png")}
        alt="JogaBola"
        width={64}
        height={37}
        style={{ display: "block", margin: "0 auto 10px", width: 64 }}
      />
      <Text
        style={{
          fontSize: 11,
          color: colors.textFaint,
          margin: "0 0 4px",
        }}
      >
        © {new Date().getFullYear()} JogaBola · {t("layout.tagline")}
      </Text>
      <Text style={{ fontSize: 11, color: colors.textFaint, margin: 0 }}>
        <a href={`${APP_URL}/privacy`} style={linkStyle}>
          {t("layout.privacy")}
        </a>
        {" · "}
        <a href={`${APP_URL}/terms`} style={linkStyle}>
          {t("layout.terms")}
        </a>
        {" · "}
        <a href={`${APP_URL}/contact`} style={linkStyle}>
          {t("layout.contact")}
        </a>
      </Text>
    </Section>
  );
}

// ── Building blocks ───────────────────────────────────────────────────────

export function CardBody({ children }: { children: React.ReactNode }) {
  return <Section style={{ padding: "28px 28px 8px" }}>{children}</Section>;
}

export function Paragraph({
  children,
  muted = false,
}: {
  children: React.ReactNode;
  muted?: boolean;
}) {
  return (
    <Text
      style={{
        fontSize: 15,
        lineHeight: "24px",
        color: muted ? colors.textMuted : colors.textSec,
        margin: "0 0 20px",
      }}
    >
      {children}
    </Text>
  );
}

export function Strong({ children }: { children: React.ReactNode }) {
  return (
    <strong style={{ color: colors.text, fontWeight: 700 }}>{children}</strong>
  );
}

export function TextLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <a href={href} style={{ color: colors.primary, fontWeight: 700 }}>
      {children}
    </a>
  );
}

/** Closing strip shown under the body (small print + context). */
export function CardFooter({ children }: { children: React.ReactNode }) {
  return (
    <Section
      style={{
        backgroundColor: colors.surfaceEl,
        borderTop: `1px solid ${colors.borderSoft}`,
        padding: "16px 28px",
        marginTop: 20,
      }}
    >
      <Text
        style={{
          fontSize: 12,
          lineHeight: "19px",
          color: colors.textMuted,
          margin: 0,
        }}
      >
        {children}
      </Text>
    </Section>
  );
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <Text
      style={{
        fontSize: 11,
        fontWeight: 800,
        color: colors.textMuted,
        letterSpacing: "1.5px",
        textTransform: "uppercase",
        margin: "0 0 10px",
      }}
    >
      {children}
    </Text>
  );
}

const ICONS = {
  calendar: "icon-calendar.png",
  clock: "icon-clock.png",
  pin: "icon-pin.png",
  wallet: "icon-wallet.png",
  users: "icon-users.png",
  mail: "icon-mail.png",
  shield: "icon-shield.png",
} as const;

export type EmailIcon = keyof typeof ICONS;

export interface DetailRow {
  icon: EmailIcon;
  label: string;
  value: React.ReactNode;
}

/** Event / payment detail card (icon + label + value rows). */
export function DetailCard({
  title,
  rows,
}: {
  title?: React.ReactNode;
  rows: DetailRow[];
}) {
  return (
    <table
      role="presentation"
      width="100%"
      cellPadding={0}
      cellSpacing={0}
      style={{
        backgroundColor: colors.surfaceEl,
        border: `1px solid ${colors.borderSoft}`,
        borderRadius: 14,
        borderCollapse: "separate",
        margin: "0 0 20px",
      }}
    >
      <tbody>
        {title ? (
          <tr>
            <td colSpan={2} style={{ padding: "16px 18px 6px" }}>
              <span
                style={{
                  fontFamily: fonts.display,
                  fontSize: 22,
                  fontWeight: 700,
                  lineHeight: "26px",
                  textTransform: "uppercase",
                  color: colors.text,
                }}
              >
                {title}
              </span>
            </td>
          </tr>
        ) : null}
        {rows.map((row, i) => (
          <tr key={row.label}>
            <td
              width={44}
              valign="middle"
              style={{
                padding: `${i === 0 && !title ? 16 : 8}px 0 ${i === rows.length - 1 ? 16 : 8}px 18px`,
              }}
            >
              <Img
                src={emailImage(ICONS[row.icon])}
                alt=""
                width={20}
                height={20}
                style={{ display: "block" }}
              />
            </td>
            <td
              valign="middle"
              style={{
                padding: `${i === 0 && !title ? 16 : 8}px 18px ${i === rows.length - 1 ? 16 : 8}px 0`,
              }}
            >
              <span
                style={{
                  display: "block",
                  fontSize: 10,
                  fontWeight: 700,
                  letterSpacing: "1px",
                  textTransform: "uppercase",
                  color: colors.textMuted,
                  lineHeight: "14px",
                }}
              >
                {row.label}
              </span>
              <span
                style={{
                  display: "block",
                  fontSize: 14,
                  fontWeight: 600,
                  color: colors.text,
                  lineHeight: "20px",
                }}
              >
                {row.value}
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function OtpBox({ code, label }: { code: string; label: string }) {
  return (
    <Section style={{ padding: "0 28px 8px" }}>
      <table
        role="presentation"
        width="100%"
        cellPadding={0}
        cellSpacing={0}
        style={{
          backgroundColor: colors.navy,
          borderRadius: 14,
          borderCollapse: "separate",
        }}
      >
        <tbody>
          <tr>
            <td style={{ padding: "22px 16px", textAlign: "center" }}>
              <span
                style={{
                  display: "block",
                  fontSize: 10,
                  fontWeight: 700,
                  letterSpacing: "2px",
                  textTransform: "uppercase",
                  color: "#C3CFE6",
                  marginBottom: 6,
                }}
              >
                {label}
              </span>
              <span
                style={{
                  display: "block",
                  fontFamily: fonts.display,
                  fontSize: 52,
                  fontWeight: 800,
                  lineHeight: "56px",
                  letterSpacing: "10px",
                  color: colors.lima,
                  // letter-spacing adds trailing space; balance the centering.
                  paddingLeft: 10,
                }}
              >
                {code}
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </Section>
  );
}

export function PrimaryButton({
  href,
  label,
}: {
  href: string;
  label: string;
}) {
  return (
    <table
      role="presentation"
      width="100%"
      cellPadding={0}
      cellSpacing={0}
      style={{ margin: "4px 0 0" }}
    >
      <tbody>
        <tr>
          <td
            align="center"
            style={{
              backgroundColor: colors.primary,
              borderRadius: 12,
            }}
          >
            <a
              href={href}
              style={{
                display: "block",
                color: "#FFFFFF",
                fontFamily: fonts.body,
                fontWeight: 800,
                fontSize: 15,
                lineHeight: "20px",
                textAlign: "center",
                padding: "15px 24px",
                borderRadius: 12,
                textDecoration: "none",
              }}
            >
              {label}
            </a>
          </td>
        </tr>
      </tbody>
    </table>
  );
}

export function SecondaryButton({
  href,
  label,
}: {
  href: string;
  label: string;
}) {
  return (
    <table
      role="presentation"
      width="100%"
      cellPadding={0}
      cellSpacing={0}
      style={{ margin: "10px 0 0" }}
    >
      <tbody>
        <tr>
          <td
            align="center"
            style={{
              border: `1.5px solid ${colors.border}`,
              borderRadius: 12,
              backgroundColor: colors.surface,
            }}
          >
            <a
              href={href}
              style={{
                display: "block",
                color: colors.navy,
                fontWeight: 700,
                fontSize: 14,
                lineHeight: "20px",
                textAlign: "center",
                padding: "13px 24px",
                textDecoration: "none",
              }}
            >
              {label}
            </a>
          </td>
        </tr>
      </tbody>
    </table>
  );
}

const NOTICE_TONES: Record<
  Exclude<EmailTone, "navy" | "lima">,
  { bg: string; border: string; fg: string }
> = {
  success: { bg: colors.successSoft, border: "#B7DFC9", fg: colors.success },
  warning: { bg: colors.warningSoft, border: "#F5D98A", fg: colors.warning },
  danger: { bg: colors.dangerSoft, border: "#F8B4AE", fg: colors.danger },
  info: { bg: colors.infoSoft, border: "#A5D8F3", fg: colors.info },
};

/** Coloured call-out. Colour is never the only signal: a title is required. */
export function Notice({
  tone,
  title,
  children,
}: {
  tone: keyof typeof NOTICE_TONES;
  title: string;
  children?: React.ReactNode;
}) {
  const t = NOTICE_TONES[tone];
  return (
    <table
      role="presentation"
      width="100%"
      cellPadding={0}
      cellSpacing={0}
      style={{
        backgroundColor: t.bg,
        border: `1px solid ${t.border}`,
        borderRadius: 12,
        borderCollapse: "separate",
        margin: "0 0 20px",
      }}
    >
      <tbody>
        <tr>
          <td style={{ padding: "12px 16px" }}>
            <span
              style={{
                display: "block",
                fontSize: 13,
                fontWeight: 800,
                color: t.fg,
                lineHeight: "18px",
              }}
            >
              {title}
            </span>
            {children ? (
              <span
                style={{
                  display: "block",
                  fontSize: 13,
                  lineHeight: "20px",
                  color: colors.textSec,
                  marginTop: 2,
                }}
              >
                {children}
              </span>
            ) : null}
          </td>
        </tr>
      </tbody>
    </table>
  );
}

/** Table based progress bar (flex is not supported by most mail clients). */
export function ProgressBar({
  value,
  total,
  label,
}: {
  value: number;
  total: number;
  label: string;
}) {
  const pct =
    total > 0
      ? Math.max(0, Math.min(100, Math.round((value / total) * 100)))
      : 0;
  const full = total > 0 && value >= total;
  return (
    <table
      role="presentation"
      width="100%"
      cellPadding={0}
      cellSpacing={0}
      style={{
        backgroundColor: colors.surfaceEl,
        border: `1px solid ${colors.borderSoft}`,
        borderRadius: 12,
        borderCollapse: "separate",
        margin: "0 0 20px",
      }}
    >
      <tbody>
        <tr>
          <td style={{ padding: "12px 16px 6px" }}>
            <span
              style={{
                fontSize: 12,
                fontWeight: 600,
                color: colors.textMuted,
              }}
            >
              {label}
            </span>
          </td>
          <td align="right" style={{ padding: "12px 16px 6px" }}>
            <span
              style={{
                fontFamily: fonts.display,
                fontSize: 20,
                fontWeight: 800,
                color: full ? colors.danger : colors.primaryDark,
              }}
            >
              {value}/{total}
            </span>
          </td>
        </tr>
        <tr>
          <td colSpan={2} style={{ padding: "0 16px 14px" }}>
            <table
              role="presentation"
              width="100%"
              cellPadding={0}
              cellSpacing={0}
              style={{
                backgroundColor: colors.borderSoft,
                borderRadius: 99,
                borderCollapse: "separate",
              }}
            >
              <tbody>
                <tr>
                  <td
                    width={`${pct}%`}
                    height={8}
                    style={{
                      backgroundColor: full
                        ? colors.danger
                        : colors.primaryDark,
                      borderRadius: 99,
                      height: 8,
                      lineHeight: "8px",
                      fontSize: 1,
                    }}
                  >
                    &nbsp;
                  </td>
                  <td style={{ fontSize: 1, lineHeight: "8px" }}>&nbsp;</td>
                </tr>
              </tbody>
            </table>
          </td>
        </tr>
      </tbody>
    </table>
  );
}

/** Large amount display (KPI style). */
export function AmountBlock({
  amount,
  caption,
}: {
  amount: string;
  caption?: string;
}) {
  return (
    <table
      role="presentation"
      width="100%"
      cellPadding={0}
      cellSpacing={0}
      style={{
        backgroundColor: colors.limaSoft,
        borderRadius: 14,
        borderCollapse: "separate",
        margin: "0 0 20px",
      }}
    >
      <tbody>
        <tr>
          <td style={{ padding: "16px 18px", textAlign: "center" }}>
            {caption ? (
              <span
                style={{
                  display: "block",
                  fontSize: 10,
                  fontWeight: 800,
                  letterSpacing: "1.5px",
                  textTransform: "uppercase",
                  color: "#3F4A0C",
                }}
              >
                {caption}
              </span>
            ) : null}
            <span
              style={{
                display: "block",
                fontFamily: fonts.display,
                fontSize: 40,
                fontWeight: 800,
                lineHeight: "44px",
                color: colors.primaryDark,
              }}
            >
              {amount}
            </span>
          </td>
        </tr>
      </tbody>
    </table>
  );
}

/** Format cents as `4,00 €` (symbol on the right, per the design system). */
export function formatMoney(amountCents: number, currency = "EUR") {
  const value = (amountCents / 100).toFixed(2).replace(".", ",");
  return currency === "EUR" ? `${value} €` : `${value} ${currency}`;
}

export function firstNameOf(name: string) {
  return name.trim().split(/\s+/)[0] || name;
}
