import {
  Body,
  Button,
  Column,
  Container,
  Head,
  Html,
  Img,
  Link,
  Preview,
  Row,
  Section,
  Text,
} from "@react-email/components";
import type { CSSProperties, ReactNode } from "react";
import { emailMessages } from "@/lib/email-messages";

/** Public site palette. Emails are always light, so dark mode cannot hide text. */
export const colors = {
  page: "#E8EFEA",
  card: "#FFFFFF",
  soft: "#F2F7F3",
  line: "#D5E0D9",
  night: "#0C2A1D",
  ink: "#102E22",
  muted: "#4B6157",
  lime: "#C6FF00",
  grass: "#087A48",
  danger: "#B42318",
};

export const APP_URL =
  process.env.NEXT_PUBLIC_APP_URL || "https://jogabola.app";

const FONT =
  "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const GUTTER = 28;

const footerLink = { color: colors.muted, textDecoration: "underline" };

interface EmailLayoutProps {
  locale: string;
  preview: string;
  /** Small line above the title: what this message is about. */
  label?: string;
  title: ReactNode;
  /** Wide illustration under the title. */
  image?: "team-mixed";
  /** Quiet note at the end of the card. */
  note?: ReactNode;
  children: ReactNode;
}

export function EmailLayout({
  locale,
  preview,
  label,
  title,
  image,
  note,
  children,
}: EmailLayoutProps) {
  const { t } = emailMessages(locale);
  return (
    <Html lang={locale} dir="ltr">
      <Head>
        <meta name="color-scheme" content="light only" />
        <meta name="supported-color-schemes" content="light only" />
      </Head>
      <Preview>{preview}</Preview>
      <Body
        style={{
          backgroundColor: colors.page,
          color: colors.ink,
          fontFamily: FONT,
          margin: 0,
          padding: "24px 12px",
        }}
      >
        <Container style={{ maxWidth: 560, margin: "0 auto" }}>
          <Section
            style={{
              backgroundColor: colors.night,
              borderRadius: "20px 20px 0 0",
              padding: `24px ${GUTTER}px 28px`,
            }}
          >
            <Img
              src={`${APP_URL}/images/email/logo.png`}
              alt="JogaBola"
              width={98}
              height={56}
              style={{ color: colors.lime, fontSize: 20, fontWeight: 800 }}
            />
            {label && (
              <Text
                style={{
                  color: colors.lime,
                  fontSize: 14,
                  fontWeight: 600,
                  lineHeight: "20px",
                  margin: "24px 0 0",
                }}
              >
                {label}
              </Text>
            )}
            <Text
              style={{
                color: "#FFFFFF",
                fontSize: 28,
                fontWeight: 800,
                letterSpacing: "-0.6px",
                lineHeight: "34px",
                margin: label ? "6px 0 0" : "24px 0 0",
              }}
            >
              {title}
            </Text>
          </Section>

          {image && (
            <Img
              src={`${APP_URL}/images/email/${image}.jpg`}
              alt=""
              width={560}
              style={{ display: "block", width: "100%", height: "auto" }}
            />
          )}

          <Section
            style={{
              backgroundColor: colors.card,
              borderRadius: "0 0 20px 20px",
              padding: `${GUTTER}px`,
            }}
          >
            {children}
            {note && (
              <Text
                style={{
                  borderTop: `1px solid ${colors.line}`,
                  color: colors.muted,
                  fontSize: 13,
                  lineHeight: "20px",
                  margin: "28px 0 0",
                  paddingTop: 20,
                }}
              >
                {note}
              </Text>
            )}
          </Section>

          <Section style={{ padding: "20px 12px 0", textAlign: "center" }}>
            <Text
              style={{
                color: colors.muted,
                fontSize: 12,
                lineHeight: "20px",
                margin: 0,
              }}
            >
              <Link href={`${APP_URL}/privacy`} style={footerLink}>
                {t("layout.privacy")}
              </Link>
              {" · "}
              <Link href={`${APP_URL}/terms`} style={footerLink}>
                {t("layout.terms")}
              </Link>
              {" · "}
              <Link href={`${APP_URL}/contact`} style={footerLink}>
                {t("layout.contact")}
              </Link>
              <br />© {new Date().getFullYear()} JogaBola · {t("layout.rights")}
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

/** Body text. Use it instead of a bare `Text`, which has no color of its own. */
export function Paragraph({
  children,
  style,
}: {
  children: ReactNode;
  style?: CSSProperties;
}) {
  return (
    <Text
      style={{
        color: colors.ink,
        fontSize: 16,
        lineHeight: "26px",
        margin: "0 0 20px",
        ...style,
      }}
    >
      {children}
    </Text>
  );
}

/** Match ticket: the facts of a message, one per line. */
export function Ticket({
  title,
  rows,
  children,
}: {
  title?: string;
  rows: { label: string; value?: string }[];
  children?: ReactNode;
}) {
  const shown = rows.filter(row => row.value);
  return (
    <Section
      style={{
        backgroundColor: colors.soft,
        border: `1px solid ${colors.line}`,
        borderRadius: 14,
        margin: "0 0 24px",
        padding: "18px 20px",
      }}
    >
      {title && (
        <Text
          style={{
            borderBottom: `2px dashed ${colors.line}`,
            color: colors.ink,
            fontSize: 18,
            fontWeight: 800,
            lineHeight: "24px",
            margin: "0 0 12px",
            paddingBottom: 14,
          }}
        >
          {title}
        </Text>
      )}
      {shown.map(({ label, value }) => (
        <Row key={label}>
          <Column style={{ width: 112, verticalAlign: "top" }}>
            <Text style={{ ...cell, color: colors.muted }}>{label}</Text>
          </Column>
          <Column style={{ verticalAlign: "top" }}>
            <Text style={{ ...cell, fontWeight: 600 }}>{value}</Text>
          </Column>
        </Row>
      ))}
      {children}
    </Section>
  );
}

const cell = {
  color: colors.ink,
  fontSize: 15,
  lineHeight: "22px",
  margin: "4px 0",
};

export function CodeBox({ code }: { code: string }) {
  return (
    <Section
      style={{
        backgroundColor: colors.night,
        borderRadius: 14,
        margin: "0 0 24px",
        padding: "22px 12px",
        textAlign: "center",
      }}
    >
      <Text
        style={{
          color: colors.lime,
          fontFamily: "'SF Mono', Menlo, Consolas, 'Courier New', monospace",
          fontSize: 38,
          fontWeight: 700,
          letterSpacing: "8px",
          lineHeight: "44px",
          margin: 0,
          paddingLeft: 8,
        }}
      >
        {code}
      </Text>
    </Section>
  );
}

export function ActionButton({
  href,
  label,
  secondary,
  compact,
}: {
  href: string;
  label: string;
  secondary?: boolean;
  /** Half-width button: less side padding, so short answers stay on one line. */
  compact?: boolean;
}) {
  return (
    <Button
      href={href}
      style={{
        backgroundColor: secondary ? colors.card : colors.lime,
        border: `2px solid ${secondary ? colors.line : colors.lime}`,
        borderRadius: 999,
        boxSizing: "border-box",
        color: colors.ink,
        display: "block",
        fontSize: compact ? 15 : 16,
        fontWeight: 700,
        lineHeight: "22px",
        padding: compact ? "13px 4px" : "13px 16px",
        textAlign: "center",
        textDecoration: "none",
        width: "100%",
      }}
    >
      {label}
    </Button>
  );
}

/** Two answers side by side. The first one is the main answer. */
export function ActionPair({
  actions: [first, second],
}: {
  actions: [{ href: string; label: string }, { href: string; label: string }];
}) {
  return (
    <Row>
      <Column style={{ width: "50%", paddingRight: 6 }}>
        <ActionButton {...first} compact />
      </Column>
      <Column style={{ width: "50%", paddingLeft: 6 }}>
        <ActionButton {...second} compact secondary />
      </Column>
    </Row>
  );
}

export function Strong({ children }: { children: ReactNode }) {
  return <strong style={{ color: colors.ink }}>{children}</strong>;
}

export function TextLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      style={{ color: colors.grass, textDecoration: "underline" }}
    >
      {children}
    </Link>
  );
}
