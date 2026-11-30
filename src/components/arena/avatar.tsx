"use client";

import { useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
}

export function JbAvatar({
  name,
  size = 36,
  id = 1,
  className,
  image,
  verified,
}: JbAvatarProps) {
  const col = avatarColor(id);
  const ini = initials(name);
  const [hasError, setHasError] = useState(false);

  const isValidImage =
    image &&
    image !== "null" &&
    image !== "undefined" &&
    image !== "" &&
    (image.startsWith("http://") ||
      image.startsWith("https://") ||
      image.startsWith("/") ||
      image.startsWith("data:"));

  const shouldRenderImage = isValidImage && !hasError;

  const avatar = (
    <Avatar
      className={className}
      style={{
        width: size,
        height: size,
        border: `1.5px solid ${col}44`,
      }}
    >
      {shouldRenderImage && (
        <AvatarImage
          src={image}
          alt={name}
          className="object-cover"
          onError={() => setHasError(true)}
        />
      )}
      <AvatarFallback
        style={{
          background: `${col}22`,
          color: col,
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
    <span className="relative inline-flex shrink-0">
      {avatar}
      <VerifiedAvatarMark avatarSize={size} />
    </span>
  );
}
