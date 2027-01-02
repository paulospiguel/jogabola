import {
  AlertCircle,
  Bell,
  Check,
  Clock,
  CreditCard,
  UserPlus,
  X,
} from "lucide-react";

export type NotificationFilterKey = "all" | "confirmed" | "declined" | "system";

export const NOTIFICATION_FILTER_KEYS: NotificationFilterKey[] = [
  "all",
  "confirmed",
  "declined",
  "system",
];

/** Everything that is not somebody's yes or no, so no notice is left out. */
export function isSystemType(type: string): boolean {
  return !type.includes("confirmed") && !type.includes("refused");
}

export function matchesFilter(
  notificationType: string,
  read: boolean,
  filter: NotificationFilterKey,
): boolean {
  void read;
  if (filter === "all") return true;
  if (filter === "confirmed") return notificationType.includes("confirmed");
  if (filter === "declined") return notificationType.includes("refused");
  if (filter === "system") return isSystemType(notificationType);
  return true;
}

export function resolveNotificationIcon(type: string): {
  Icon: React.ElementType;
  cls: string;
} {
  if (type.includes("confirmed"))
    return {
      Icon: Check,
      cls: "bg-arena-success/10 text-arena-success border border-arena-success/20",
    };
  if (type.includes("refused"))
    return {
      Icon: X,
      cls: "bg-arena-danger/10 text-arena-danger border border-arena-danger/20",
    };
  if (type.includes("reserve"))
    return {
      Icon: Clock,
      cls: "bg-arena-warning/10 text-arena-warning border border-arena-warning/20",
    };
  if (type.includes("no_response"))
    return {
      Icon: AlertCircle,
      cls: "bg-arena-surface-el text-arena-text-sec border border-arena-border",
    };
  if (type === "event_created")
    return {
      Icon: Bell,
      cls: "bg-arena-info/10 text-arena-info border border-arena-info/20",
    };
  if (type === "player_joined" || type === "player_added")
    return {
      Icon: UserPlus,
      cls: "bg-arena-primary/10 text-arena-primary border border-arena-primary/20",
    };
  if (type === "payment_received")
    return {
      Icon: CreditCard,
      cls: "bg-arena-success/10 text-arena-success border border-arena-success/20",
    };
  return {
    Icon: Bell,
    cls: "bg-arena-surface-el text-arena-text-muted border border-arena-border",
  };
}
