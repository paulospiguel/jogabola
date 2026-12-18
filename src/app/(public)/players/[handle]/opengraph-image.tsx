import { ImageResponse } from "next/og";
import { getTranslations } from "next-intl/server";
import { getPublicPlayerProfile } from "@/db/queries/player-profile";
import { cardAccent } from "./_utils/card-accent";

/** Reads the live profile from the DB: render per request, never at build time. */
export const dynamic = "force-dynamic";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "JogaBola";

/**
 * Only inline data or our own bucket: the renderer fetches this server-side,
 * so an arbitrary user-supplied URL must never reach it. WebP is unsupported.
 */
function safeImage(image: string | null): string | null {
  if (!image) return null;
  if (/^data:image\/(png|jpe?g);/.test(image)) return image;
  const bucket = process.env.R2_PUBLIC_URL?.replace(/\/$/, "");
  if (bucket && image.startsWith(`${bucket}/`) && /\.(png|jpe?g)$/.test(image))
    return image;
  return null;
}

export default async function Image({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  // Anonymous view: closed profiles render the generic brand card.
  const player = await getPublicPlayerProfile(handle.toLowerCase(), null);
  const t = await getTranslations("playerProfile");
  const accent = cardAccent(player?.rating?.overall);
  const photo = safeImage(player?.image ?? null);

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: 72,
        background: `linear-gradient(135deg, #0B0F14 55%, ${accent}40 100%)`,
        color: "#F5F7FA",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", maxWidth: 680 }}>
        <div style={{ display: "flex", fontSize: 32, color: accent }}>
          JogaBola
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 76,
            fontWeight: 800,
            marginTop: 16,
          }}
        >
          {player?.name ?? "JogaBola"}
        </div>
        {player?.city ? (
          <div style={{ display: "flex", fontSize: 32, color: "#A7B0BE" }}>
            {player.city}
          </div>
        ) : null}
        {player?.rating ? (
          <div
            style={{
              display: "flex",
              alignItems: "baseline",
              marginTop: 40,
              gap: 20,
            }}
          >
            <div
              style={{
                display: "flex",
                fontSize: 140,
                fontWeight: 800,
                color: accent,
              }}
            >
              {player.rating.overall.toFixed(1)}
            </div>
            <div style={{ display: "flex", fontSize: 32, color: "#A7B0BE" }}>
              {t("card.overall")}
            </div>
          </div>
        ) : null}
      </div>
      {photo ? (
        // biome-ignore lint/performance/noImgElement: ImageResponse only supports img
        <img
          src={photo}
          alt=""
          width={360}
          height={450}
          style={{
            objectFit: "cover",
            borderRadius: 32,
            border: `6px solid ${accent}`,
          }}
        />
      ) : null}
    </div>,
    size,
  );
}
