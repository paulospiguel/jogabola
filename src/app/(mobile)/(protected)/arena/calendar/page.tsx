import { redirect } from "next/navigation";

export default function CalendarioPage() {
  redirect("/arena/events?view=calendar");
}
