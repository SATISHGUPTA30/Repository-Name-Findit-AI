import { Timestamp } from "firebase/firestore";

// ==================== User Types ====================

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  role: "user" | "admin";
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// ==================== AI Types ====================

export interface AITags {
  category: string;
  keywords: string[];
  itemType: string;
  color: string;
  searchTags: string[];
}

export interface AIItemAnalysis {
  name: string;
  description: string;
  category: string;
  confidence: number;
  tags: AITags;
}

// ==================== Item Types ====================

export type ItemType = "lost" | "found";
export type ItemStatus = "open" | "claimed" | "resolved";

export interface ItemBase {
  id: string;
  type: ItemType;
  name: string;
  description: string;
  location: string;
  date: string;
  imageUrl: string;
  status: ItemStatus;
  userId: string;
  userName: string;
  userEmail: string;
  userPhotoURL: string;
  aiTags: AITags;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface ClaimRequest {
  id: string;
  itemId: string;
  itemType: ItemType;
  itemName: string;
  claimantUserId: string;
  claimantName: string;
  claimantEmail: string;
  claimantPhone: string;
  message: string;
  status: "pending" | "approved" | "rejected";
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface LostItem extends ItemBase {
  type: "lost";
}

export interface FoundItem extends ItemBase {
  type: "found";
}

export type Item = LostItem | FoundItem;

// ==================== Match Types ====================

export type MatchStatus = "pending" | "confirmed" | "rejected";

export interface Match {
  id: string;
  lostItemId: string;
  foundItemId: string;
  lostItemName: string;
  foundItemName: string;
  lostItemImage: string;
  foundItemImage: string;
  similarityScore: number;
  matchExplanation: string;
  status: MatchStatus;
  createdAt: Timestamp;
}

// ==================== Form Types ====================

export interface ReportFormData {
  name: string;
  description: string;
  location: string;
  date: string;
  image: File | null;
}

// ==================== API Types ====================

export interface GeminiAnalysisResponse {
  success: boolean;
  tags?: AITags;
  error?: string;
}

export interface GeminiMatchResponse {
  success: boolean;
  matches?: {
    itemId: string;
    similarityScore: number;
    matchExplanation: string;
  }[];
  error?: string;
}

// ==================== Stats Types ====================

export interface PlatformStats {
  totalLostItems: number;
  totalFoundItems: number;
  totalMatches: number;
  totalUsers: number;
  resolvedItems: number;
}

// ==================== Category Types ====================

export const ITEM_CATEGORIES = [
  "All",
  "Electronics",
  "Clothing",
  "Accessories",
  "Books",
  "Bottle",
  "Bag",
  "Keys",
  "ID Card",
  "Wallet",
  "Phone",
  "Laptop",
  "Headphones",
  "Charger",
  "Umbrella",
  "Other",
] as const;

export type ItemCategory = (typeof ITEM_CATEGORIES)[number];
