import Image from "next/image";
import { useTranslations } from "next-intl";
import { TacticalPass } from "@/app/(public)/(website)/_components/three/tactical-pass";

export function AuthHero({
  code,
  register,
}: {
  code: boolean;
  register: boolean;
}) {
  const t = useTranslations("entry");
  const heading = code ? "verify" : register ? "register" : "login";
  return (
    <div className="entry-shot">
      <div className="entry-photo">
        <Image
          alt=""
          src={code ? "/images/website/tunel.webp" : "/images/arena/campo.webp"}
          sizes="(min-width: 860px) 65vw, 100vw"
          fill
          priority
        />
        {!code && (
          <TacticalPass
            height={219}
            route="M297 147 C317 137 331 110 329 74"
            originMarker="dot"
          />
        )}
      </div>
      <h1>
        {t(heading)} <em>{t(`${heading}End`)}</em>
      </h1>
    </div>
  );
}
