"use client";

import { useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { avatarColor, initials } from "./tokens";
import { VerifiedAvatarMark } from "./verified-badge";

interface JbAvatarProps {
  name: string;
  size?: number;
  id?: number | string;
  className?: string;
  image?: string | null;
  /** Mostra o selo de verificado flutuante no canto do avatar. */
  verified?: boolean | null;
  /** "neutral" uses a dark crest fill that sits on tier-colored cards. */
  fallbackStyle?: "colored" | "neutral";
}

export function JbAvatar({
  name,
  size = 36,
  id = 1,
  className,
  image,
  verified,
  fallbackStyle = "colored",
}: JbAvatarProps) {
  const col = avatarColor(id);
  const ini = initials(name);
  const [failedImage, setFailedImage] = useState<string | null>(null);

  const isValidImage =
    image &&
    image !== "null" &&
    image !== "undefined" &&
    image !== "" &&
    (image.startsWith("http://") ||
      image.startsWith("https://") ||
      image.startsWith("/") ||
      image.startsWith("data:"));

  const shouldRenderImage = Boolean(isValidImage && failedImage !== image);

  const avatar = (
    <Avatar
      className={cn("shrink-0", className)}
      style={{
        width: size,
        height: size,
        border: `1.5px solid ${col}44`,
      }}
    >
      {shouldRenderImage && image && (
        <AvatarImage
          key={image}
          src={image}
          alt={name}
          className="size-full object-cover"
          onError={() => setFailedImage(image)}
        />
      )}
      <AvatarFallback
        style={{
          background:
            fallbackStyle === "neutral"
              ? "radial-gradient(circle at 35% 25%, #243041 0%, #151C26 65%, #0B0F14 100%)"
              : `${col}22`,
          color: fallbackStyle === "neutral" ? "#F5F7FA" : col,
          fontSize: size * 0.34,
          fontWeight: 700,
        }}
      >
        {ini}
      </AvatarFallback>
    </Avatar>
  );

  if (!verified) return avatar;

  return (
    <span className="relative inline-flex shrink-0 leading-none">
      {avatar}
      <VerifiedAvatarMark avatarSize={size} />
    </span>
  );
}
