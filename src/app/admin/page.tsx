"use client";

import { useEffect, useState } from "react";
import {
  Shield,
  CheckCircle,
  Trash2,
  Mail,
  Clock3,
  ShieldAlert,
  BadgeCheck,
} from "lucide-react";
import { useAuth } from "@/providers/AuthProvider";
import {
  createNotification,
  deleteItem,
  getAllItems,
  getAllMatches,
  getClaimRequests,
  updateClaimRequestStatus,
  updateItemStatus,
  updateMatchStatus,
} from "@/lib/firestore";
import { LoadingPage } from "@/components/shared/LoadingSpinner";
import { getStatusColor, formatDate, getMatchScoreBg } from "@/lib/utils";
import type { ClaimRequest, Item, Match } from "@/types";

type AdminTab = "items" | "matches" | "claims";

export default function AdminPage() {
  const { isAdminUser, loading: authLoading } = useAuth();
  const [items, setItems] = useState<Item[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [claims, setClaims] = useState<ClaimRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<AdminTab>("items");

  useEffect(() => {
    if (authLoading || !isAdminUser) return;

    async function loadData() {
      try {
        const [lost, found, allMatches, allClaims] = await Promise.all([
          getAllItems("lost"),
          getAllItems("found"),
          getAllMatches(),
          getClaimRequests(),
        ]);

        const allItems = [...lost, ...found].sort((a, b) => {
          const dateA = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : 0;
          const dateB = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : 0;
          return dateB - dateA;
        });

        setItems(allItems);
        setMatches(allMatches);
        setClaims(allClaims);
      } catch (error) {
        console.error("Error loading admin data:", error);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [authLoading, isAdminUser]);

  if (authLoading || (isAdminUser && loading)) return <LoadingPage />;

  if (!isAdminUser) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center text-center px-4">
        <Shield className="w-16 h-16 text-red-500/50 mb-4" />
        <h1 className="text-3xl font-bold text-white mb-2">Access Denied</h1>
        <p className="text-white/50 max-w-md">
          You need administrator privileges to view this page. Ensure your UID
          is added to the NEXT_PUBLIC_ADMIN_UIDS environment variable.
        </p>
      </div>
    );
  }

  const updateLocalItem = (itemId: string, status: Item["status"]) => {
    setItems((current) =>
      current.map((item) => (item.id === itemId ? { ...item, status } : item))
    );
  };

  const handleUpdateStatus = async (
    item: Item,
    newStatus: Item["status"]
  ) => {
    if (!confirm(`Are you sure you want to mark this item as ${newStatus}?`)) {
      return;
    }

    try {
      await updateItemStatus(item.type, item.id, newStatus);
      updateLocalItem(item.id, newStatus);
    } catch (error) {
      console.error("Error updating status:", error);
      alert("Failed to update status");
    }
  };

  const handleDelete = async (item: Item) => {
    if (
      !confirm(
        "Are you sure you want to permanently delete this item? This action cannot be undone."
      )
    ) {
      return;
    }

    try {
      await deleteItem(item.type, item.id);
      setItems((current) => current.filter((i) => i.id !== item.id));
    } catch (error) {
      console.error("Error deleting item:", error);
      alert("Failed to delete item");
    }
  };

  const handleApproveClaim = async (claim: ClaimRequest) => {
    try {
      await updateClaimRequestStatus(claim.id, "approved");
      await updateItemStatus(claim.itemType, claim.itemId, "claimed");
      await createNotification({
        userId: claim.claimantEmail,
        title: "Claim approved",
        message: `Your claim for ${claim.itemName} has been approved.`,
        itemId: claim.itemId,
      });

      setClaims((current) =>
        current.map((request) =>
          request.id === claim.id ? { ...request, status: "approved" } : request
        )
      );
      updateLocalItem(claim.itemId, "claimed");
    } catch (error) {
      console.error("Error approving claim:", error);
      alert("Failed to approve claim");
    }
  };

  const handleRejectClaim = async (claim: ClaimRequest) => {
    try {
      await updateClaimRequestStatus(claim.id, "rejected");
      await createNotification({
        userId: claim.claimantEmail,
        title: "Claim rejected",
        message: `Your claim for ${claim.itemName} was rejected.`,
        itemId: claim.itemId,
      });

      setClaims((current) =>
        current.map((request) =>
          request.id === claim.id ? { ...request, status: "rejected" } : request
        )
      );
    } catch (error) {
      console.error("Error rejecting claim:", error);
      alert("Failed to reject claim");
    }
  };


  const handleUpdateMatchStatus = async (
    match: Match,
    newStatus: Match["status"]
  ) => {
    try {
      await updateMatchStatus(match.id, newStatus);
      setMatches((current) =>
        current.map((item) =>
          item.id === match.id ? { ...item, status: newStatus } : item
        )
      );

      if (newStatus === "confirmed") {
        await Promise.all([
          updateItemStatus("lost", match.lostItemId, "claimed"),
          updateItemStatus("found", match.foundItemId, "claimed"),
        ]);
        setItems((current) =>
          current.map((item) =>
            item.id === match.lostItemId || item.id === match.foundItemId
              ? { ...item, status: "claimed" }
              : item
          )
        );
      }
    } catch (error) {
      console.error("Error updating match:", error);
      alert("Failed to update match status");
    }
  };

  const tabs = [
    { key: "items" as const, label: "All Items", count: items.length },
    { key: "matches" as const, label: "All Matches", count: matches.length },
    { key: "claims" as const, label: "Claims", count: claims.length },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex items-center gap-3">
        <Shield className="w-8 h-8 text-purple-400" />
        <div>
          <h1 className="text-3xl font-bold text-white">Admin Control Panel</h1>
          <p className="text-white/50">Manage items, claims, and matches</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 p-1 rounded-xl bg-white/5 border border-white/10 w-fit">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-5 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === tab.key
                ? "bg-white/10 text-white"
                : "text-white/50 hover:text-white/80"
            }`}
          >
            {tab.label} ({tab.count})
          </button>
        ))}
      </div>

      {activeTab === "items" && (
        <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden backdrop-blur-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-white/70">
              <thead className="text-xs text-white uppercase bg-white/5 border-b border-white/10">
                <tr>
                  <th className="px-6 py-4">Item</th>
                  <th className="px-6 py-4">Type</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">User</th>
                  <th className="px-6 py-4">Date</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="border-b border-white/5 hover:bg-white/5">
                    <td className="px-6 py-4">
                      <div className="font-medium text-white">{item.name}</div>
                      <div className="text-xs text-white/40 line-clamp-1">
                        {item.description}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-2 py-1 rounded text-xs ${
                          item.type === "lost"
                            ? "bg-red-500/20 text-red-400"
                            : "bg-emerald-500/20 text-emerald-400"
                        }`}
                      >
                        {item.type.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-medium border ${getStatusColor(
                          item.status
                        )}`}
                      >
                        {item.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-white">{item.userName}</div>
                      <div className="text-xs text-white/40">
                        {item.userEmail}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {formatDate(
                        item.createdAt?.toDate
                          ? item.createdAt.toDate().toISOString()
                          : item.date
                      )}
                    </td>
                    <td className="px-6 py-4 text-right space-x-2 whitespace-nowrap">
                      <a
                        href={`/items/${item.id}?type=${item.type}`}
                        className="text-blue-400 hover:text-blue-300 text-xs mr-2"
                      >
                        View
                      </a>
                      {item.status !== "claimed" && (
                        <button
                          onClick={() => handleUpdateStatus(item, "claimed")}
                          className="text-amber-400 hover:text-amber-300 mr-2"
                          title="Mark Claimed"
                        >
                          <BadgeCheck className="w-4 h-4" />
                        </button>
                      )}
                      {item.status !== "resolved" && (
                        <button
                          onClick={() => handleUpdateStatus(item, "resolved")}
                          className="text-emerald-400 hover:text-emerald-300 mr-2"
                          title="Mark Resolved"
                        >
                          <CheckCircle className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        onClick={() => handleDelete(item)}
                        className="text-red-400 hover:text-red-300"
                        title="Delete permanently"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
                {items.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center text-white/40">
                      No items found in the database.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "matches" && (
        <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden backdrop-blur-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-white/70">
              <thead className="text-xs text-white uppercase bg-white/5 border-b border-white/10">
                <tr>
                  <th className="px-6 py-4">Match</th>
                  <th className="px-6 py-4">Score</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Created</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {matches.map((match) => (
                  <tr key={match.id} className="border-b border-white/5 hover:bg-white/5">
                    <td className="px-6 py-4">
                      <div className="font-medium text-white">
                        {match.lostItemName} ↔ {match.foundItemName}
                      </div>
                      <div className="text-xs text-white/40 line-clamp-1">
                        {match.matchExplanation}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${getMatchScoreBg(match.similarityScore)}`}>
                        {match.similarityScore}%
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] text-white/70">
                        {match.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {formatDate(
                        match.createdAt?.toDate
                          ? match.createdAt.toDate().toISOString()
                          : new Date().toISOString()
                      )}
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      <button
                        onClick={() => handleUpdateMatchStatus(match, "confirmed")}
                        disabled={match.status === "confirmed"}
                        className="mr-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-300 disabled:opacity-40"
                      >
                        Confirm
                      </button>
                      <button
                        onClick={() => handleUpdateMatchStatus(match, "rejected")}
                        disabled={match.status === "rejected"}
                        className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs text-red-300 disabled:opacity-40"
                      >
                        Reject
                      </button>
                    </td>
                  </tr>
                ))}
                {matches.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-white/40">
                      No matches available yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "claims" && (
        <div className="space-y-4">
          {claims.map((claim) => (
            <div
              key={claim.id}
              className="bg-white/5 border border-white/10 rounded-2xl p-5 backdrop-blur-xl"
            >
              <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-white">
                    <ShieldAlert className="w-4 h-4 text-amber-400" />
                    <span className="font-semibold">{claim.itemName}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] border border-white/10 text-white/60">
                      {claim.status.toUpperCase()}
                    </span>
                  </div>
                  <p className="text-white/60 text-sm">{claim.message}</p>
                  <div className="flex flex-wrap gap-3 text-xs text-white/40">
                    <span className="flex items-center gap-1">
                      <Mail className="w-3 h-3" />
                      {claim.claimantEmail}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock3 className="w-3 h-3" />
                      {claim.claimantPhone}
                    </span>
                    <span>{claim.claimantName}</span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => handleApproveClaim(claim)}
                    disabled={claim.status !== "pending"}
                    className="px-4 py-2 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 disabled:opacity-40"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => handleRejectClaim(claim)}
                    disabled={claim.status !== "pending"}
                    className="px-4 py-2 rounded-lg bg-red-500/20 text-red-300 border border-red-500/30 disabled:opacity-40"
                  >
                    Reject
                  </button>
                </div>
              </div>
            </div>
          ))}

          {claims.length === 0 && (
            <div className="bg-white/5 border border-white/10 rounded-2xl p-8 backdrop-blur-xl text-center text-white/50">
              No claim requests yet.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
