"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";
import { ImageUpload } from "@/components/forms/ImageUpload";
import { createItem } from "@/lib/firestore";
import { uploadItemImage } from "@/lib/storage";
import { fileToBase64 } from "@/lib/utils";
import { getRecentItems, createMatch, createNotification } from "@/lib/firestore";
import {
  Loader2,
  Send,
  MapPin,
  Calendar,
  FileText,
  Tag,
  Sparkles,
  CheckCircle,
} from "lucide-react";
import type { ReportFormData, AITags } from "@/types";

interface ReportFormProps {
  type: "lost" | "found";
}

export function ReportForm({ type }: ReportFormProps) {
  const { user } = useAuth();
  const router = useRouter();
  const [formData, setFormData] = useState<ReportFormData>({
    name: "",
    description: "",
    location: "",
    date: new Date().toISOString().split("T")[0],
    image: null,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [aiTags, setAiTags] = useState<AITags | null>(null);
  const [step, setStep] = useState<
    "form" | "analyzing" | "tags" | "matching" | "done"
  >("form");
  const [matchCount, setMatchCount] = useState(0);
  const [isAutoFilling, setIsAutoFilling] = useState(false);
  const [autoFillMessage, setAutoFillMessage] = useState<string | null>(null);

  const runAiAutoFill = async (file?: File | null) => {
    const imageFile = file ?? formData.image;
    if (!imageFile) {
      alert("Please upload an image first so AI can fill details.");
      return;
    }

    setIsAutoFilling(true);
    setAutoFillMessage("AI is reading the photo and filling item details...");

    try {
      const imageBase64 = await fileToBase64(imageFile);
      const response = await fetch("/api/gemini/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64,
          itemName: formData.name,
          itemDescription: formData.description,
          location: formData.location,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "AI analysis failed");
      }

      const analysis = data.analysis;
      const tags: AITags = analysis.tags;

      setFormData((prev) => ({
        ...prev,
        image: imageFile,
        name: analysis.name || prev.name,
        description: analysis.description || prev.description,
      }));
      setAiTags(tags);
      setAutoFillMessage(
        `AI filled: ${analysis.name || tags.itemType} • ${tags.category} • ${tags.color}`
      );
    } catch (error) {
      console.error("AI auto-fill failed:", error);
      setAutoFillMessage(
        "AI auto-fill failed. Check OPENROUTER_API_KEY in .env.local, then restart npm run dev."
      );
    } finally {
      setIsAutoFilling(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      alert("Please sign in to report an item");
      return;
    }
    if (!formData.name || !formData.description || !formData.location) {
      alert("Please fill in all required fields");
      return;
    }

    setIsSubmitting(true);

    try {
      // Step 1: Upload image
      let imageUrl = "";
      let imageBase64 = "";
      if (formData.image) {
        setStep("analyzing");
        imageUrl = await uploadItemImage(formData.image, type);
        imageBase64 = await fileToBase64(formData.image);
      }

      // Step 2: Analyze with Gemini AI
      setStep("analyzing");
      const analysisRes = await fetch("/api/gemini/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: imageBase64 || null,
          itemName: formData.name,
          itemDescription: formData.description,
          location: formData.location,
        }),
      });

      const analysisData = await analysisRes.json();
      const tags: AITags = aiTags || (analysisData.success
        ? analysisData.tags
        : {
            category: "Other",
            keywords: [formData.name.toLowerCase()],
            itemType: formData.name,
            color: "unknown",
            searchTags: [formData.name.toLowerCase()],
          });
      setAiTags(tags);
      setStep("tags");

      // Wait a moment so user can see the tags
      await new Promise((resolve) => setTimeout(resolve, 1500));

      // Step 3: Save to Firestore
      const itemId = await createItem(type, {
        name: formData.name,
        description: formData.description,
        location: formData.location,
        date: formData.date,
        imageUrl,
        userId: user.uid,
        userName: user.displayName || "Anonymous",
        userEmail: user.email || "",
        userPhotoURL: user.photoURL || "",
        aiTags: tags,
      });

      // Step 4: Smart Matching
      setStep("matching");
      const oppositeType = type === "lost" ? "found" : "lost";
      const oppositeItems = await getRecentItems(oppositeType, 20);

      if (oppositeItems.length > 0) {
        const matchRes = await fetch("/api/gemini/match", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            newItem: {
              id: itemId,
              name: formData.name,
              description: formData.description,
              location: formData.location,
              aiTags: tags,
              type,
            },
            oppositeItems: oppositeItems.map((item) => ({
              id: item.id,
              name: item.name,
              description: item.description,
              location: item.location,
              aiTags: item.aiTags,
              imageUrl: item.imageUrl,
            })),
          }),
        });

        const matchData = await matchRes.json();
          if (matchData.success && matchData.matches?.length > 0) {
            setMatchCount(matchData.matches.length);
            // Save matches to Firestore
            for (const match of matchData.matches) {
              const oppositeItem = oppositeItems.find((i) => i.id === match.itemId);
              if (oppositeItem) {
                const matchId = await createMatch({
                  lostItemId: type === "lost" ? itemId : match.itemId,
                  foundItemId: type === "found" ? itemId : match.itemId,
                  lostItemName: type === "lost" ? formData.name : oppositeItem.name,
                  foundItemName: type === "found" ? formData.name : oppositeItem.name,
                  lostItemImage: type === "lost" ? imageUrl : oppositeItem.imageUrl,
                  foundItemImage: type === "found" ? imageUrl : oppositeItem.imageUrl,
                  similarityScore: match.similarityScore,
                  matchExplanation: match.matchExplanation,
                });

                await createNotification({
                  userId: oppositeItem.userId,
                  title: "Potential match found",
                  message: `A new ${type} item "${formData.name}" may match your reported ${oppositeType} item "${oppositeItem.name}".`,
                  itemId,
                  matchId,
                });
              }
            }
          }
      }

      setStep("done");
      await new Promise((resolve) => setTimeout(resolve, 2000));
      router.push("/dashboard");
    } catch (error) {
      console.error("Error submitting report:", error);
      alert("Failed to submit report. Please try again.");
      setStep("form");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Overlay status UI
  if (step !== "form") {
    return (
      <div className="rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xl p-8">
        <div className="flex flex-col items-center text-center gap-6 py-8">
          {step === "analyzing" && (
            <>
              <div className="relative">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-purple-600/20 to-blue-600/20 border border-purple-500/30 flex items-center justify-center">
                  <Sparkles className="w-10 h-10 text-purple-400 animate-pulse" />
                </div>
              </div>
              <div>
                <h3 className="text-xl font-semibold text-white mb-2">
                  AI is analyzing your item...
                </h3>
                <p className="text-white/50 text-sm">
                  Gemini is generating smart tags and categories
                </p>
              </div>
              <div className="w-48 h-1.5 bg-white/10 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-purple-500 to-blue-500 rounded-full animate-progress" />
              </div>
            </>
          )}

          {step === "tags" && aiTags && (
            <>
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-emerald-600/20 to-teal-600/20 border border-emerald-500/30 flex items-center justify-center">
                <Tag className="w-10 h-10 text-emerald-400" />
              </div>
              <div>
                <h3 className="text-xl font-semibold text-white mb-2">
                  AI Tags Generated!
                </h3>
                <p className="text-white/50 text-sm mb-4">
                  Category: <span className="text-purple-400 font-medium">{aiTags.category}</span> • 
                  Type: <span className="text-blue-400 font-medium">{aiTags.itemType}</span> • 
                  Color: <span className="text-emerald-400 font-medium">{aiTags.color}</span>
                </p>
                <div className="flex flex-wrap gap-2 justify-center">
                  {aiTags.searchTags.map((tag, i) => (
                    <span
                      key={i}
                      className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-white/70 text-xs"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </>
          )}

          {step === "matching" && (
            <>
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-amber-600/20 to-orange-600/20 border border-amber-500/30 flex items-center justify-center">
                <Sparkles className="w-10 h-10 text-amber-400 animate-spin" />
              </div>
              <div>
                <h3 className="text-xl font-semibold text-white mb-2">
                  Finding potential matches...
                </h3>
                <p className="text-white/50 text-sm">
                  Comparing against {type === "lost" ? "found" : "lost"} items
                  using AI
                </p>
              </div>
            </>
          )}

          {step === "done" && (
            <>
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-emerald-600/20 to-green-600/20 border border-emerald-500/30 flex items-center justify-center">
                <CheckCircle className="w-10 h-10 text-emerald-400" />
              </div>
              <div>
                <h3 className="text-xl font-semibold text-white mb-2">
                  Report Submitted Successfully!
                </h3>
                <p className="text-white/50 text-sm">
                  {matchCount > 0
                    ? `🎉 ${matchCount} potential match${matchCount > 1 ? "es" : ""} found!`
                    : "We'll notify you when a match is found."}
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Image Upload */}
      <div>
        <label className="block text-sm font-medium text-white/70 mb-2">
          Upload Image
        </label>
        <ImageUpload
          onImageSelect={(file) => {
            setFormData((prev) => ({ ...prev, image: file }));
            void runAiAutoFill(file);
          }}
          currentImage={formData.image}
          onClear={() => {
            setFormData((prev) => ({ ...prev, image: null }));
            setAutoFillMessage(null);
          }}
        />
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-purple-500/20 bg-purple-500/10 px-4 py-3">
          <div>
            <p className="text-sm font-medium text-purple-100">AI Auto Fill</p>
            <p className="text-xs text-white/50">Upload photo → Gemini fills name, description, category and tags.</p>
          </div>
          <button
            type="button"
            onClick={() => runAiAutoFill()}
            disabled={isAutoFilling || !formData.image}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-white/10 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isAutoFilling ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {isAutoFilling ? "Filling..." : "Fill with AI"}
          </button>
        </div>
        {autoFillMessage && (
          <p className="mt-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs text-white/70">
            {autoFillMessage}
          </p>
        )}
        {aiTags && step === "form" && (
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-200">
              Category: {aiTags.category}
            </span>
            <span className="rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs text-blue-200">
              Type: {aiTags.itemType}
            </span>
            <span className="rounded-full border border-purple-500/30 bg-purple-500/10 px-3 py-1 text-xs text-purple-200">
              Color: {aiTags.color}
            </span>
          </div>
        )}
      </div>

      {/* Item Name */}
      <div>
        <label className="block text-sm font-medium text-white/70 mb-2">
          <FileText className="w-4 h-4 inline mr-1" />
          Item Name *
        </label>
        <input
          type="text"
          value={formData.name}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, name: e.target.value }))
          }
          placeholder="e.g., Black Water Bottle"
          required
          className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 transition-all"
        />
      </div>

      {/* Description */}
      <div>
        <label className="block text-sm font-medium text-white/70 mb-2">
          <FileText className="w-4 h-4 inline mr-1" />
          Description *
        </label>
        <textarea
          value={formData.description}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, description: e.target.value }))
          }
          placeholder="Describe the item in detail — brand, color, distinguishing features..."
          required
          rows={4}
          className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 transition-all resize-none"
        />
      </div>

      {/* Location */}
      <div>
        <label className="block text-sm font-medium text-white/70 mb-2">
          <MapPin className="w-4 h-4 inline mr-1" />
          {type === "lost" ? "Last Seen Location" : "Found Location"} *
        </label>
        <input
          type="text"
          value={formData.location}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, location: e.target.value }))
          }
          placeholder="e.g., Library 2nd Floor, Canteen, Room 302"
          required
          className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 transition-all"
        />
      </div>

      {/* Date */}
      <div>
        <label className="block text-sm font-medium text-white/70 mb-2">
          <Calendar className="w-4 h-4 inline mr-1" />
          Date
        </label>
        <input
          type="date"
          value={formData.date}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, date: e.target.value }))
          }
          className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 transition-all [color-scheme:dark]"
        />
      </div>

      {/* Submit */}
      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 text-white font-semibold hover:from-purple-500 hover:to-blue-500 transition-all duration-300 shadow-lg shadow-purple-500/25 hover:shadow-purple-500/40 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            Processing...
          </>
        ) : (
          <>
            <Send className="w-5 h-5" />
            Submit Report
          </>
        )}
      </button>
    </form>
  );
}
