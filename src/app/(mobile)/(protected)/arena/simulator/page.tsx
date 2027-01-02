import { getTranslations } from "next-intl/server";
import { ScreenHeader } from "@/components/arena/screen-header";
import { MatchSimulator } from "./_components/match-simulator";

export default async function SimulatorPage() {
  const [t, common] = await Promise.all([
    getTranslations("matchSimulator"),
    getTranslations("common"),
  ]);

  return (
    <div className="jb-page">
      <div className="jb-page-inner">
        <ScreenHeader
          className="mb-4"
          title={t("title")}
          back={{ href: "/arena", label: common("back") }}
          description={t("description")}
        />
        <MatchSimulator />
      </div>
    </div>
  );
}
