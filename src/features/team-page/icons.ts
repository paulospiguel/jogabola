import {
  CalendarDays,
  ChartColumn,
  Goal,
  Handshake,
  History,
  Images,
  Trophy,
  Users,
} from "lucide-react";

export const icons = {
  agenda: CalendarDays,
  roster: Users,
  history: History,
  stats: ChartColumn,
  gallery: Images,
  scorers: Goal,
  trophies: Trophy,
  partners: Handshake,
} as const;
