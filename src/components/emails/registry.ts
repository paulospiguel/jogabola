import type * as React from "react";
import { AttendanceConfirmedEmail } from "./attendance-confirmed-email";
import { AuthOtpEmail } from "./auth-otp-email";
import { ClubTransferEmail } from "./club-transfer-email";
import { EventCancelledEmail } from "./event-cancelled-email";
import { EventReminderEmail } from "./event-reminder-email";
import { EventUpdatedEmail } from "./event-updated-email";
import { GuestRsvpOtpEmail } from "./guest-rsvp-otp-email";
import { NewCallupEmail } from "./new-callup-email";
import { PaymentConfirmedEmail } from "./payment-confirmed-email";
import { PaymentProofRequestEmail } from "./payment-proof-request-email";
import { PaymentRejectedEmail } from "./payment-rejected-email";
import { PaymentReminderEmail } from "./payment-reminder-email";
import { RosterMessageEmail } from "./roster-message-email";
import { TeamInvitationEmail } from "./team-invitation-email";
import { TeamTransferEmail } from "./team-transfer-email";
import { TransferResolvedEmail } from "./transfer-resolved-email";
import { WaitlistPromotedEmail } from "./waitlist-promoted-email";
import { WelcomeEmail } from "./welcome-email";

// biome-ignore lint/suspicious/noExplicitAny: heterogeneous component props
type AnyEmail = React.ComponentType<any> & { PreviewProps: object };

/** Every transactional template, keyed by preview slug. */
export const EMAILS: Record<string, AnyEmail> = {
  "auth-otp": AuthOtpEmail,
  welcome: WelcomeEmail,
  "guest-rsvp-otp": GuestRsvpOtpEmail,
  "attendance-confirmed": AttendanceConfirmedEmail,
  "event-reminder": EventReminderEmail,
  "new-callup": NewCallupEmail,
  "event-updated": EventUpdatedEmail,
  "event-cancelled": EventCancelledEmail,
  "waitlist-promoted": WaitlistPromotedEmail,
  "payment-reminder": PaymentReminderEmail,
  "payment-proof-request": PaymentProofRequestEmail,
  "payment-confirmed": PaymentConfirmedEmail,
  "payment-rejected": PaymentRejectedEmail,
  "roster-message": RosterMessageEmail,
  "team-invitation": TeamInvitationEmail,
  "team-transfer": TeamTransferEmail,
  "club-transfer": ClubTransferEmail,
  "transfer-resolved": TransferResolvedEmail,
};
