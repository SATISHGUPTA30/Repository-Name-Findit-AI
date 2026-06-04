import { Search, PackageX } from "lucide-react";

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: "search" | "package";
  action?: {
    label: string;
    href: string;
  };
}

export function EmptyState({
  title,
  description,
  icon = "package",
  action,
}: EmptyStateProps) {
  const Icon = icon === "search" ? Search : PackageX;

  return (
    <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
      <div className="w-20 h-20 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-6">
        <Icon className="w-10 h-10 text-white/20" />
      </div>
      <h3 className="text-xl font-semibold text-white/80 mb-2">{title}</h3>
      <p className="text-white/40 text-sm max-w-md mb-6">{description}</p>
      {action && (
        <a
          href={action.href}
          className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 text-white text-sm font-medium hover:from-purple-500 hover:to-blue-500 transition-all duration-300 shadow-lg shadow-purple-500/25"
        >
          {action.label}
        </a>
      )}
    </div>
  );
}
