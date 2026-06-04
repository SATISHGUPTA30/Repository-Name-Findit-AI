"use client";

import { useEffect, useState } from "react";
import { getPlatformStats } from "@/lib/firestore";
import type { PlatformStats } from "@/types";
import { AlertTriangle, CheckCircle, Zap, Users, Award } from "lucide-react";

function AnimatedCounter({
  end,
  duration = 2000,
}: {
  end: number;
  duration?: number;
}) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (end === 0) return;
    let startTimestamp: number | null = null;
    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      setCount(Math.floor(progress * end));
      if (progress < 1) {
        window.requestAnimationFrame(step);
      }
    };
    window.requestAnimationFrame(step);
  }, [end, duration]);

  return <span>{count}</span>;
}

export function StatsSection() {
  const [stats, setStats] = useState<PlatformStats>({
    totalLostItems: 0,
    totalFoundItems: 0,
    totalMatches: 0,
    totalUsers: 0,
    resolvedItems: 0,
  });

  useEffect(() => {
    getPlatformStats().then(setStats);
  }, []);

  const statItems = [
    {
      label: "Items Reported Lost",
      value: stats.totalLostItems,
      icon: AlertTriangle,
      color: "text-red-400",
      bg: "bg-red-500/10 border-red-500/20",
    },
    {
      label: "Items Found",
      value: stats.totalFoundItems,
      icon: CheckCircle,
      color: "text-emerald-400",
      bg: "bg-emerald-500/10 border-emerald-500/20",
    },
    {
      label: "AI Matches Made",
      value: stats.totalMatches,
      icon: Zap,
      color: "text-purple-400",
      bg: "bg-purple-500/10 border-purple-500/20",
    },
    {
      label: "Active Users",
      value: stats.totalUsers,
      icon: Users,
      color: "text-blue-400",
      bg: "bg-blue-500/10 border-blue-500/20",
    },
    {
      label: "Items Resolved",
      value: stats.resolvedItems,
      icon: Award,
      color: "text-amber-400",
      bg: "bg-amber-500/10 border-amber-500/20",
    },
  ];

  return (
    <section className="py-24 relative">
      {/* Background accent */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-purple-600/[0.03] to-transparent" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
            Platform{" "}
            <span className="bg-gradient-to-r from-amber-400 to-orange-400 bg-clip-text text-transparent">
              Statistics
            </span>
          </h2>
          <p className="text-white/40 max-w-xl mx-auto">
            Real-time numbers from our campus community
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {statItems.map((stat) => (
            <div
              key={stat.label}
              className={`rounded-2xl border p-6 text-center ${stat.bg} backdrop-blur-xl hover:scale-105 transition-transform duration-300`}
            >
              <stat.icon className={`w-8 h-8 ${stat.color} mx-auto mb-3`} />
              <p className={`text-3xl font-bold ${stat.color} mb-1`}>
                <AnimatedCounter end={stat.value} />
              </p>
              <p className="text-white/40 text-xs">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
