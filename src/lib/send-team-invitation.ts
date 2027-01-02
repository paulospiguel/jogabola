import { createElement } from "react";
import { createMembershipInvitation } from "@/db/queries/team-membership-invitations";
import type { ActionResult } from "@/types/common";
import { sendEmail } from "./email";
import { emailMessages } from "./email-messages";
import { recipientLocale } from "./recipient-locale";
import { classifyErrorSafely } from "./safe-error";
import { getBaseURL, getUserLocale } from "./utils";

type CreatedInvitation = {
  id: string;
  name: string;
  path: string;
  emailSent: boolean;
};

export async function sendTeamInvitation(
  actorId: string,
  input: Parameters<typeof createMembershipInvitation>[1],
): Promise<ActionResult<CreatedInvitation>> {
  const result = await createMembershipInvitation(actorId, input);
  if (!result.success) return result;

  const { id, token, teamName, email, joinRoster } = result.data;
  const path = `/team-invitations/${token}`;
  const displayName = input.name;
  let emailSent = false;
  try {
    // The person invited may read another language than who invites.
    const language = (await recipientLocale(email)) ?? (await getUserLocale());
    const { locale, t } = emailMessages(language, "teamInvitation");
    const role =
      input.kind === "staff"
        ? emailMessages(language, "teamStaff").t(`titles.${input.title}`)
        : t("rosterRole");
    const detail =
      input.kind === "staff"
        ? t(joinRoster ? "staffAndRoster" : "staffRole")
        : "";
    const delivery = await sendEmail({
      to: email,
      subject: t("emailSubject", { team: teamName }),
      react: createElement(
        "div",
        { lang: locale },
        createElement(
          "p",
          undefined,
          t("emailGreeting", { name: displayName }),
        ),
        createElement("p", undefined, t("emailBody", { team: teamName, role })),
        detail ? createElement("p", undefined, detail) : null,
        createElement(
          "a",
          { href: new URL(path, getBaseURL()).toString() },
          t("open"),
        ),
        createElement("p", undefined, t("emailExpiry")),
      ),
    });
    emailSent = delivery.success;
  } catch (error) {
    console.error(
      "[team-invitation] email delivery failed",
      classifyErrorSafely(error),
    );
  }

  return {
    success: true,
    data: {
      id,
      name: displayName,
      path,
      emailSent,
    },
  };
}
