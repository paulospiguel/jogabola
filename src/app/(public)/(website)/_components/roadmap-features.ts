import {
  CalendarDays,
  Check,
  Euro,
  MessageSquare,
  Shield,
  Users,
} from "lucide-react";

/**
 * Live features in passing order: the ball visits each one in turn. The first
 * pair of coordinates is for wide screens, the second for the upright pitch.
 */
export const LIVE_FEATURES = [
  { key: "callups", icon: CalendarDays, wide: [33, 22], tall: [25, 66] },
  { key: "attendance", icon: Check, wide: [56, 50], tall: [50, 44] },
  { key: "chat", icon: MessageSquare, wide: [80, 22], tall: [25, 20] },
  { key: "club", icon: Shield, wide: [80, 78], tall: [75, 20] },
  { key: "costs", icon: Euro, wide: [33, 78], tall: [75, 66] },
  { key: "squad", icon: Users, wide: [11, 50], tall: [50, 88] },
] as const;
