"use client";

import Link from "next/link";
import { AlertTriangle, CheckCircle, Search, Sparkles } from "lucide-react";
import { useAuth } from "@/providers/AuthProvider";

export function QuickActions() {
  const { user } = useAuth();

  const actions = [
    {
      href: "/report/lost",
      label: "Report Lost",
      description: "Lost something? Report it here",
      icon: AlertTriangle,
      gradient: "from-red-600 to-orange-600",
      shadow: "shadow-red-500/20 hover:shadow-red-500/40",
      requiresAuth: true,
    },
    {
      href: "/report/found",
      label: "Report Found",
      description: "Found something? Help reunite it",
      icon: CheckCircle,
      gradient: "from-emerald-600 to-teal-600",
      shadow: "shadow-emerald-500/20 hover:shadow-emerald-500/40",
      requiresAuth: true,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {actions.map((action) => (
        <Link
          key={action.href}
          href={user || !action.requiresAuth ? action.href : "#"}
          onClick={(e) => {
            if (!user && action.requiresAuth) {
              e.preventDefault();
              alert("Please sign in first to report items");
            }
          }}
        >
          <div
            className={`group relative rounded-2xl bg-gradient-to-br ${action.gradient} p-[1px] transition-all duration-500 shadow-lg ${action.shadow}`}
          >
            <div className="rounded-2xl bg-black/80 backdrop-blur-xl p-5 h-full group-hover:bg-black/60 transition-colors duration-500">
              <div className="flex items-start gap-4">
                <div
                  className={`w-12 h-12 rounded-xl bg-gradient-to-br ${action.gradient} flex items-center justify-center flex-shrink-0`}
                >
                  <action.icon className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-white font-semibold text-lg group-hover:text-white/90 transition-colors">
                    {action.label}
                  </h3>
                  <p className="text-white/50 text-sm mt-0.5">
                    {action.description}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
