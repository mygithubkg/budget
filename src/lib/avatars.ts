import {
  Briefcase,
  Compass,
  Feather,
  Shield,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

export interface AvatarOption {
  id: string;
  label: string;
  icon: LucideIcon;
  bgClass: string;
  textClass: string;
  borderClass: string;
}

export const AVATAR_OPTIONS: AvatarOption[] = [
  {
    id: "slate-briefcase",
    label: "Executive",
    icon: Briefcase,
    bgClass: "bg-slate-800 dark:bg-slate-700",
    textClass: "text-slate-100",
    borderClass: "border-slate-600/40",
  },
  {
    id: "amber-compass",
    label: "Explorer",
    icon: Compass,
    bgClass: "bg-amber-600 dark:bg-amber-500/25",
    textClass: "text-white dark:text-amber-300",
    borderClass: "border-amber-500/40",
  },
  {
    id: "emerald-leaf",
    label: "Growth",
    icon: Feather,
    bgClass: "bg-emerald-700 dark:bg-emerald-500/25",
    textClass: "text-white dark:text-emerald-300",
    borderClass: "border-emerald-500/40",
  },
  {
    id: "cobalt-shield",
    label: "Guardian",
    icon: Shield,
    bgClass: "bg-blue-700 dark:bg-blue-500/25",
    textClass: "text-white dark:text-blue-300",
    borderClass: "border-blue-500/40",
  },
  {
    id: "crimson-spark",
    label: "Pioneer",
    icon: Sparkles,
    bgClass: "bg-rose-700 dark:bg-rose-500/25",
    textClass: "text-white dark:text-rose-300",
    borderClass: "border-rose-500/40",
  },
];

export function getAvatarOption(avatarId?: string | null): AvatarOption | undefined {
  if (!avatarId) return undefined;
  return AVATAR_OPTIONS.find((opt) => opt.id === avatarId);
}

export function getInitials(name?: string | null, email?: string | null): string {
  const source = (name || "").trim();
  if (source) {
    const parts = source.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return source.slice(0, 2).toUpperCase();
  }
  const mail = (email || "").trim();
  if (mail) {
    return mail.slice(0, 2).toUpperCase();
  }
  return "US";
}
