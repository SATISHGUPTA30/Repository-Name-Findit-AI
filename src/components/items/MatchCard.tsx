"use client";

import Link from "next/link";
import { Zap } from "lucide-react";
import { getMatchScoreColor, getMatchScoreBg } from "@/lib/utils";
import type { Match } from "@/types";

interface MatchCardProps {
  match: Match;
}

export function MatchCard({ match }: MatchCardProps) {
  return (
    <div
      className={`rounded-2xl border backdrop-blur-xl p-5 ${getMatchScoreBg(
        match.similarityScore
      )} transition-all duration-300 hover:scale-[1.02]`}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Zap
            className={`w-5 h-5 ${getMatchScoreColor(
              match.similarityScore
            )}`}
          />
          <span className="text-white/80 text-sm font-semibold">
            Potential Match
          </span>
        </div>
        <span
          className={`text-2xl font-bold ${getMatchScoreColor(
            match.similarityScore
          )}`}
        >
          {match.similarityScore}%
        </span>
      </div>

      {/* Items Preview */}
      <div className="flex gap-3 mb-4">
        <div className="flex-1 rounded-xl overflow-hidden bg-white/5 border border-white/10">
          {match.lostItemImage ? (
            <img
              src={match.lostItemImage}
              alt="Lost item"
              className="w-full h-24 object-cover"
            />
          ) : (
            <div className="w-full h-24 flex items-center justify-center text-white/20 text-xs">
              No Image
            </div>
          )}
          <div className="p-2">
            <p className="text-[10px] text-red-400 font-medium">LOST</p>
            <p className="text-xs text-white/70 line-clamp-1">
              {match.lostItemName}
            </p>
          </div>
        </div>

        <div className="flex items-center">
          <div className="w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center">
            <span className="text-white/50 text-xs">↔</span>
          </div>
        </div>

        <div className="flex-1 rounded-xl overflow-hidden bg-white/5 border border-white/10">
          {match.foundItemImage ? (
            <img
              src={match.foundItemImage}
              alt="Found item"
              className="w-full h-24 object-cover"
            />
          ) : (
            <div className="w-full h-24 flex items-center justify-center text-white/20 text-xs">
              No Image
            </div>
          )}
          <div className="p-2">
            <p className="text-[10px] text-emerald-400 font-medium">FOUND</p>
            <p className="text-xs text-white/70 line-clamp-1">
              {match.foundItemName}
            </p>
          </div>
        </div>
      </div>

      {/* Explanation */}
      <p className="text-white/50 text-xs leading-relaxed">
        {match.matchExplanation}
      </p>

      {/* Actions */}
      <div className="flex gap-2 mt-4">
        <Link
          href={`/items/${match.lostItemId}?type=lost`}
          className="flex-1 text-center px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-white/60 text-xs hover:bg-white/10 hover:text-white transition-all"
        >
          View Lost Item
        </Link>
        <Link
          href={`/items/${match.foundItemId}?type=found`}
          className="flex-1 text-center px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-white/60 text-xs hover:bg-white/10 hover:text-white transition-all"
        >
          View Found Item
        </Link>
      </div>
    </div>
  );
}
