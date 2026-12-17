"use client";

import React, { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { getAvatarOption, getInitials } from "@/lib/avatars";
import { cn } from "@/lib/utils";

interface UserAvatarProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_MAP = {
  sm: { box: "h-8 w-8 text-[11px]", icon: "h-4 w-4" },
  md: { box: "h-9 w-9 text-xs", icon: "h-4 w-4" },
  lg: { box: "h-12 w-12 text-base", icon: "h-5 w-5" },
};

export function UserAvatar({ size = "md", className }: UserAvatarProps) {
  const { user, userProfile } = useAuth();
  const [imgError, setImgError] = useState(false);

  const dims = SIZE_MAP[size];
  const photoURL = user?.photoURL || userProfile?.photoURL;
  const avatarId = userProfile?.avatarId;
  const selectedAvatar = getAvatarOption(avatarId);
  const initials = getInitials(
    userProfile?.displayName || user?.displayName,
    userProfile?.email || user?.email
  );

  // 1. User explicitly chose one of the 5 avatars
  if (selectedAvatar) {
    const AvatarIcon = selectedAvatar.icon;
    return (
      <div
        className={cn(
          "flex items-center justify-center rounded-xl border shrink-0 transition-colors",
          dims.box,
          selectedAvatar.bgClass,
          selectedAvatar.textClass,
          selectedAvatar.borderClass,
          className
        )}
      >
        <AvatarIcon className={dims.icon} strokeWidth={2} />
      </div>
    );
  }

  // 2. Profile photo available (and user hasn't forced "initials")
  if (photoURL && avatarId !== "initials" && !imgError) {
    return (
      <div
        className={cn(
          "overflow-hidden rounded-xl border border-border bg-surface-subtle shrink-0",
          dims.box,
          className
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photoURL}
          alt={userProfile?.displayName || "User profile"}
          className="h-full w-full object-cover"
          onError={() => setImgError(true)}
          referrerPolicy="no-referrer"
        />
      </div>
    );
  }

  // 3. Default fallback: first two letters of the user's name
  return (
    <div
      className={cn(
        "flex items-center justify-center rounded-xl border border-border bg-surface-subtle font-mono font-semibold text-foreground shrink-0",
        dims.box,
        className
      )}
    >
      {initials}
    </div>
  );
}
