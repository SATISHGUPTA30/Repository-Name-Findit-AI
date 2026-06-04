"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Zap, ShieldCheck } from "lucide-react";
import { getAllMatches } from "@/lib/firestore";
import { LoadingPage } from "@/components/shared/LoadingSpinner";
import { MatchCard } from "@/components/items/MatchCard";
import { getMatchScoreBg } from "@/lib/utils";
import type { Match } from "@/types";

export default function MatchesPage() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadMatches() {
      try {
        const allMatches = await getAllMatches();
        setMatches(
          allMatches.sort((a, b) => b.similarityScore - a.similarityScore)
        );
      } catch (error) {
        console.error("Error loading matches:", error);
      } finally {
        setLoading(false);
      }
    }

    loadMatches();
  }, []);

  if (loading) return <LoadingPage />;

  const strongMatches = matches.filter((match) => match.similarityScore >= 75).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12 space-y-8">
      <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 sm:p-8 backdrop-blur-xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-purple-500/30 bg-purple-500/10 px-3 py-1 text-xs text-purple-200">
              <Zap className="h-3.5 w-3.5" /> Smart Match Engine
            </div>
            <h1 className="text-3xl font-bold text-white">All Matches</h1>
            <p className="mt-2 max-w-2xl text-white/50">
              Lost and found reports are compared automatically by item name, category, color, tags, location and description.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="rounded-2xl border border-white/10 bg-white/5 px-5 py-3">
              <p className="text-2xl font-bold text-white">{matches.length}</p>
              <p className="text-xs text-white/40">Total Matches</p>
            </div>
            <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 px-5 py-3">
              <p className="text-2xl font-bold text-emerald-300">{strongMatches}</p>
              <p className="text-xs text-white/40">Strong Matches</p>
            </div>
          </div>
        </div>
      </div>

      {matches.length === 0 ? (
        <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-10 text-center text-white/50">
          <ShieldCheck className="mx-auto mb-4 h-12 w-12 text-white/20" />
          <h2 className="text-xl font-semibold text-white">No matches yet</h2>
          <p className="mt-2 text-sm">Report one lost item and one similar found item to see automatic percentage matching.</p>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/report/lost" className="rounded-xl bg-red-500/20 px-4 py-2 text-sm text-red-200 border border-red-500/30">Report Lost</Link>
            <Link href="/report/found" className="rounded-xl bg-emerald-500/20 px-4 py-2 text-sm text-emerald-200 border border-emerald-500/30">Report Found</Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {matches.map((match) => (
            <div key={match.id} className={`rounded-3xl border p-1 ${getMatchScoreBg(match.similarityScore)}`}>
              <MatchCard match={match} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
