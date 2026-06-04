import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function timeAgo(date: Date): string {
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) return "Just now";
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
  return formatDate(date.toISOString());
}

export function getStatusColor(status: string): string {
  switch (status) {
    case "open":
      return "bg-emerald-500/20 text-emerald-400 border-emerald-500/30";
    case "claimed":
      return "bg-amber-500/20 text-amber-400 border-amber-500/30";
    case "resolved":
      return "bg-blue-500/20 text-blue-400 border-blue-500/30";
    default:
      return "bg-gray-500/20 text-gray-400 border-gray-500/30";
  }
}

export function getMatchScoreColor(score: number): string {
  if (score >= 80) return "text-emerald-400";
  if (score >= 60) return "text-yellow-400";
  if (score >= 40) return "text-orange-400";
  return "text-red-400";
}

export function getMatchScoreBg(score: number): string {
  if (score >= 80) return "bg-emerald-500/20 border-emerald-500/30";
  if (score >= 60) return "bg-yellow-500/20 border-yellow-500/30";
  if (score >= 40) return "bg-orange-500/20 border-orange-500/30";
  return "bg-red-500/20 border-red-500/30";
}

export function isAdmin(uid?: string | null, email?: string | null): boolean {
  const uidList = [
    ...(process.env.NEXT_PUBLIC_ADMIN_UIDS?.split(",") || []),
    ...(process.env.NEXT_PUBLIC_ADMIN_UID?.split(",") || []),
  ]
    .map((value) => value.trim())
    .filter(Boolean);

  const emailList = (process.env.NEXT_PUBLIC_ADMIN_EMAIL?.split(",") || [])
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);

  return Boolean(
    (uid && uidList.includes(uid)) ||
      (email && emailList.includes(email.toLowerCase())) ||
      uid === "demo-user"
  );
}

export function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str;
  return str.slice(0, maxLength) + "...";
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
  });
}
