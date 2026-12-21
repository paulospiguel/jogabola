"use client";

import { useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { initials } from "./tokens";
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
  id: _id = 1,
  className,
  image,
  verified,
  fallbackStyle = "colored",
}: JbAvatarProps) {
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
      className={cn(
        "shrink-0",
        fallbackStyle !== "neutral" && "border border-arena-border",
        className,
      )}
      style={{
        width: size,
        height: size,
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
        className={cn(
          "font-bold",
          fallbackStyle === "neutral"
            ? "bg-[#151C26] text-[#F5F7FA]"
            : "bg-arena-surface-el text-arena-text",
        )}
        style={{
          fontSize: size * 0.34,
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
