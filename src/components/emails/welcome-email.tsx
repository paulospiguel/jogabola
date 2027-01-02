import { emailMessages } from "@/lib/email-messages";
import {
  APP_URL,
  CardBody,
  CardFooter,
  DetailCard,
  EmailLayout,
  firstNameOf,
  Paragraph,
  PrimaryButton,
  SectionTitle,
  TextLink,
} from "./base/email-layout";

interface WelcomeEmailProps {
  locale?: string | null;
  name: string;
  email?: string;
}

export function WelcomeEmail({ locale, name, email }: WelcomeEmailProps) {
  const { locale: language, t } = emailMessages(locale);
  const firstName = firstNameOf(name);

  return (
    <EmailLayout
      locale={language}
      preview={t("welcome.preview", { name: firstName })}
      hero={{
        kicker: t("welcome.section"),
        title: t("welcome.title", { name: firstName }),
        badge: "lima",
      }}
    >
      <CardBody>
        <Paragraph>
          {email ? t("welcome.bodyEmail", { email }) : t("welcome.body")}
        </Paragraph>
        <SectionTitle>{t("welcome.features")}</SectionTitle>
        <DetailCard
          rows={[
            {
              icon: "calendar",
              label: t("welcome.labelAttendance"),
              value: t("welcome.featureAttendance"),
            },
            {
              icon: "users",
              label: t("welcome.labelHistory"),
              value: t("welcome.featureHistory"),
            },
            {
              icon: "wallet",
              label: t("welcome.labelPayments"),
              value: t("welcome.featurePayments"),
            },
          ]}
        />
        <PrimaryButton href={`${APP_URL}/arena`} label={t("welcome.action")} />
      </CardBody>
      <CardFooter>
        {t.rich("welcome.notYou", {
          link: chunks => (
            <TextLink href={`${APP_URL}/contact`}>{chunks}</TextLink>
          ),
        })}
      </CardFooter>
    </EmailLayout>
  );
}

WelcomeEmail.PreviewProps = {
  name: "João Silva",
  email: "joao@exemplo.com",
} satisfies WelcomeEmailProps;

export default WelcomeEmail;
