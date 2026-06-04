"use client";

import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";
import { getItem, getMatchesForItem, createClaimRequest } from "@/lib/firestore";
import { getStatusColor, formatDate, timeAgo } from "@/lib/utils";
import { MatchCard } from "@/components/items/MatchCard";
import { LoadingPage } from "@/components/shared/LoadingSpinner";
import { EmptyState } from "@/components/shared/EmptyState";
import { MapPin, Clock, Tag, User, Mail, ShieldAlert, Send } from "lucide-react";
import type { Item, Match } from "@/types";

export default function ItemDetailsPage() {
  const { user } = useAuth();
  const params = useParams();
  const searchParams = useSearchParams();
  const id = params.id as string;
  const type = (searchParams.get("type") as "lost" | "found") || "lost";

  const [item, setItem] = useState<Item | null>(null);
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [claimSubmitting, setClaimSubmitting] = useState(false);
  const [claimForm, setClaimForm] = useState({
    name: "",
    email: "",
    phone: "",
    message: "",
  });

  useEffect(() => {
    async function loadData() {
      try {
        const itemData = await getItem(type, id);
        setItem(itemData);
        if (itemData) {
          const matchData = await getMatchesForItem(id);
          setMatches(matchData);
        }
      } catch (error) {
        console.error("Error loading item details:", error);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [id, type]);

  if (loading) return <LoadingPage />;

  if (!item) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center">
        <EmptyState
          title="Item Not Found"
          description="The item you are looking for does not exist or has been removed."
          action={{ label: "Back to Dashboard", href: "/dashboard" }}
        />
      </div>
    );
  }

  const createdDate = item.createdAt?.toDate ? item.createdAt.toDate() : new Date();

  const handleClaimSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!user) {
      alert("Please sign in to submit a claim request.");
      return;
    }

    if (!claimForm.name || !claimForm.email || !claimForm.phone || !claimForm.message) {
      alert("Please fill in all claim fields.");
      return;
    }

    setClaimSubmitting(true);

    try {
      await createClaimRequest({
        itemId: item.id,
        itemType: item.type,
        itemName: item.name,
        claimantUserId: user.uid,
        claimantName: claimForm.name,
        claimantEmail: claimForm.email,
        claimantPhone: claimForm.phone,
        message: claimForm.message,
      });

      setClaimForm({ name: "", email: "", phone: "", message: "" });
      alert("Claim request submitted successfully.");
    } catch (error) {
      console.error("Error submitting claim request:", error);
      alert("Failed to submit claim request.");
    } finally {
      setClaimSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Main Content (Left Column) */}
        <div className="lg:col-span-2 space-y-8">
          {/* Image */}
          <div className="rounded-2xl overflow-hidden bg-white/5 border border-white/10 relative">
            {item.imageUrl ? (
              <img
                src={item.imageUrl}
                alt={item.name}
                className="w-full h-[400px] object-cover"
              />
            ) : (
              <div className="w-full h-[400px] flex items-center justify-center bg-gradient-to-br from-purple-900/20 to-blue-900/20">
                <Tag className="w-20 h-20 text-white/10" />
              </div>
            )}
            
            <div className="absolute top-4 left-4">
              <span
                className={`px-4 py-1.5 rounded-full text-sm font-semibold backdrop-blur-xl ${
                  item.type === "lost"
                    ? "bg-red-500/80 text-white"
                    : "bg-emerald-500/80 text-white"
                }`}
              >
                {item.type === "lost" ? "Lost Item" : "Found Item"}
              </span>
            </div>
            <div className="absolute top-4 right-4">
              <span
                className={`px-3 py-1.5 rounded-full text-xs font-medium border backdrop-blur-xl ${getStatusColor(
                  item.status
                )}`}
              >
                {item.status.toUpperCase()}
              </span>
            </div>
          </div>

          {/* Details */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-6 sm:p-8 backdrop-blur-xl space-y-6">
            <div>
              <h1 className="text-3xl font-bold text-white mb-4">{item.name}</h1>
              <p className="text-white/70 text-lg leading-relaxed whitespace-pre-wrap">
                {item.description}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-6 border-y border-white/10">
              <div className="flex items-center gap-3 text-white/70">
                <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center">
                  <MapPin className="w-5 h-5 text-purple-400" />
                </div>
                <div>
                  <p className="text-xs text-white/40 mb-0.5">Location</p>
                  <p className="font-medium">{item.location}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 text-white/70">
                <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center">
                  <Clock className="w-5 h-5 text-blue-400" />
                </div>
                <div>
                  <p className="text-xs text-white/40 mb-0.5">Reported On</p>
                  <p className="font-medium">{formatDate(item.date)}</p>
                  <p className="text-[10px] text-white/30">{timeAgo(createdDate)}</p>
                </div>
              </div>
            </div>

            {/* AI Tags */}
            {item.aiTags && (
              <div>
                <h3 className="text-sm font-semibold text-white/80 mb-3 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-purple-400" />
                  AI Generated Tags
                </h3>
                <div className="flex flex-wrap gap-2">
                  <span className="px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-300 text-xs">
                    Category: {item.aiTags.category}
                  </span>
                  <span className="px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-300 text-xs">
                    Color: {item.aiTags.color}
                  </span>
                  {item.aiTags.searchTags?.map((tag, i) => (
                    <span
                      key={i}
                      className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-white/60 text-xs"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar (Right Column) */}
        <div className="space-y-6">
          {/* Owner Info */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-xl">
            <h3 className="text-sm font-semibold text-white/80 mb-4 flex items-center gap-2">
              <User className="w-4 h-4 text-emerald-400" />
              Reported By
            </h3>
            <div className="flex items-center gap-4 mb-4">
              {item.userPhotoURL ? (
                <img
                  src={item.userPhotoURL}
                  alt={item.userName}
                  className="w-12 h-12 rounded-full border border-white/10"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center">
                  <User className="w-6 h-6 text-white/40" />
                </div>
              )}
              <div>
                <p className="text-white font-medium">{item.userName}</p>
              </div>
            </div>
            
            <a
              href={`mailto:${item.userEmail}`}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white/80 hover:bg-white/10 transition-colors"
            >
              <Mail className="w-4 h-4" />
              Contact Finder
            </a>
          </div>

          {/* Potential Matches */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-xl">
            <h3 className="text-sm font-semibold text-white/80 mb-4 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-400" />
                Potential Matches
              </span>
              <span className="px-2 py-0.5 rounded-full bg-white/10 text-xs">
                {matches.length}
              </span>
            </h3>

            {matches.length === 0 ? (
              <div className="text-center py-6">
                <p className="text-white/40 text-sm">No matches found yet.</p>
                <p className="text-white/30 text-xs mt-1">
                  We&apos;ll keep analyzing new items.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {matches.map((match) => (
                  <MatchCard key={match.id} match={match} />
                ))}
              </div>
            )}
          </div>

          {/* Claim Request */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-xl">
            <h3 className="text-sm font-semibold text-white/80 mb-4 flex items-center gap-2">
              <Send className="w-4 h-4 text-emerald-400" />
              Request Claim
            </h3>

            <form className="space-y-4" onSubmit={handleClaimSubmit}>
              <input
                type="text"
                value={claimForm.name}
                onChange={(e) => setClaimForm((current) => ({ ...current, name: e.target.value }))}
                placeholder="Your name"
                className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
              />
              <input
                type="email"
                value={claimForm.email}
                onChange={(e) => setClaimForm((current) => ({ ...current, email: e.target.value }))}
                placeholder="Your email"
                className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
              />
              <input
                type="tel"
                value={claimForm.phone}
                onChange={(e) => setClaimForm((current) => ({ ...current, phone: e.target.value }))}
                placeholder="Phone number"
                className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
              />
              <textarea
                value={claimForm.message}
                onChange={(e) => setClaimForm((current) => ({ ...current, message: e.target.value }))}
                placeholder="Explain why this item belongs to you"
                rows={4}
                className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 resize-none"
              />
              <button
                type="submit"
                disabled={claimSubmitting}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/30 transition-colors disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                {claimSubmitting ? "Submitting..." : "Submit Claim Request"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

// Ensure the page doesn't break during build due to missing Sparkles import at top level
import { Sparkles } from "lucide-react";
