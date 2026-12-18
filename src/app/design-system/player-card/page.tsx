import { CalendarCheck, Goal, Users } from "lucide-react";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import logo from "@/assets/logos/jogabola-logo.png";
import { CompactPlayer } from "@/components/arena/compact-player";
import { PitchMarker } from "@/components/arena/pitch-marker";
import { PlayerCredential } from "@/components/arena/player-credential";

export const metadata = { robots: { index: false, follow: false } };
const positions = [
  [19, 21],
  [38, 20],
  [62, 21],
  [81, 21],
  [17, 50],
  [83, 50],
  [19, 79],
  [38, 80],
  [62, 80],
  [81, 79],
];
export default async function Page() {
  const t = await getTranslations("credentialActions");
  const guide = await getTranslations("visualGuide");
  const player = {
    name: "Tiago Rocha",
    team: "Os Lobos FC",
    image: "/images/tiago.webp",
    cutout: true,
    nationality: "PT",
    position: t("mid"),
    number: 8,
    overall: 84,
    evolution: 3,
    streak: 10,
    season: "25/26",
    games: 24,
    goals: 7,
    assists: 11,
    skills: {
      pace: 82,
      finishing: 78,
      passing: 91,
      technique: 88,
      defense: 79,
      physical: 86,
    },
  };
  const heading =
    "mb-5 flex items-center gap-4 font-display text-4xl font-bold uppercase [&>svg]:size-10 [&>svg]:text-[#c6ff00]";
  return (
    <main className="bg-[#030d26] text-white font-sans min-h-screen">
      <div
        id="credential"
        className="mx-auto max-w-[1536px] px-4 lg:px-8 pb-4 xl:min-h-[1024px]"
      >
        <h1 className="flex items-center gap-4 py-2 font-bold uppercase tracking-widest md:gap-9 md:text-xl md:tracking-[0.3em]">
          <span className="flex justify-center rounded-xl bg-white w-28 md:w-60 shrink-0 -skew-x-12">
            <Image
              src={logo}
              alt="JogaBola"
              className="h-20 w-auto skew-x-12 object-contain"
            />
          </span>
          {t("title")}
          <span className="h-1 bg-[#c6ff00] flex-1" />
        </h1>
        <div className="grid gap-6 xl:grid-cols-[minmax(0,2.2fr)_1fr]">
          <PlayerCredential player={player} showcase />
          <aside className="flex flex-col justify-start gap-12 xl:border-l border-slate-400 xl:pl-6">
            <section>
              <h2 className={heading}>
                <Users />
                {guide("squad")}
              </h2>
              <CompactPlayer
                name={player.name}
                image={player.image}
                number={8}
                position={player.position}
                rating={84}
              />
            </section>
            <section>
              <h2 className={heading}>
                <CalendarCheck />
                {guide("call")}
              </h2>
              <CompactPlayer
                name={player.name}
                number={8}
                image="/images/tiago-avatar.webp"
                position={player.position}
                confirmed
              />
            </section>
            <section>
              <h2 className={heading}>
                <Goal />
                {t("field")}
              </h2>
              <div className="relative mx-auto max-w-lg grid place-items-center aspect-[5/3] rounded-xl overflow-hidden border-4 border-white bg-green-700">
                <svg
                  className="absolute inset-0 w-full h-full"
                  viewBox="0 0 400 240"
                  aria-hidden="true"
                  fill="none"
                  stroke="white"
                  strokeWidth="2"
                >
                  <rect x="10" y="10" width="380" height="220" rx="6" />
                  <path d="M140 10v32h120V10M140 230v-32h120v32M10 120h380" />
                  <circle cx="200" cy="120" r="44" />
                </svg>
                {positions.map(([x, y]) => (
                  <i
                    key={`${x}-${y}`}
                    className="absolute size-[6%] h-auto aspect-square rounded-full bg-white border-2 border-black shadow-md -translate-1/2"
                    style={{ left: `${x}%`, top: `${y}%` }}
                  />
                ))}
                <PitchMarker
                  name={player.name}
                  number={8}
                  image={player.image}
                  size={76}
                />
              </div>
            </section>
          </aside>
        </div>
      </div>
      <p className="text-center p-4 text-slate-300">{guide("demo")}</p>
    </main>
  );
}
