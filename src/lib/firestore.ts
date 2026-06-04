import {
  collection,
  doc,
  addDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  getCountFromServer,
  type QueryConstraint,
} from "firebase/firestore";
import { db, isFirebaseConfigured } from "./firebase";
import type {
  AITags,
  ClaimRequest,
  Item,
  ItemStatus,
  Match,
  PlatformStats,
} from "@/types";

type ItemFilters = {
  category?: string;
  location?: string;
  date?: string;
};

type LocalTimestamp = { value: string; toDate: () => Date };
type LocalDb = {
  lostItems: Item[];
  foundItems: Item[];
  matches: Match[];
  claimRequests: ClaimRequest[];
  notifications: unknown[];
};

const LOCAL_DB_KEY = "findit_demo_database";

function getItemCollectionName(type: "lost" | "found"): "lostItems" | "foundItems" {
  return type === "lost" ? "lostItems" : "foundItems";
}

function ensureFirebaseReady(): void {
  if (!isFirebaseConfigured) {
    return;
  }
}

function nowTimestamp(): LocalTimestamp {
  const value = new Date().toISOString();
  return { value, toDate: () => new Date(value) };
}

function reviveTimestamp(value: unknown): LocalTimestamp {
  if (value && typeof value === "object" && "value" in value) {
    const stamp = value as { value?: string };
    const dateValue = stamp.value || new Date().toISOString();
    return { value: dateValue, toDate: () => new Date(dateValue) };
  }
  if (typeof value === "string") {
    return { value, toDate: () => new Date(value) };
  }
  return nowTimestamp();
}

function reviveItem(item: Item): Item {
  return {
    ...item,
    createdAt: reviveTimestamp(item.createdAt) as unknown as Item["createdAt"],
    updatedAt: reviveTimestamp(item.updatedAt) as unknown as Item["updatedAt"],
  };
}

function reviveMatch(match: Match): Match {
  return {
    ...match,
    createdAt: reviveTimestamp(match.createdAt) as unknown as Match["createdAt"],
  };
}

function reviveClaim(claim: ClaimRequest): ClaimRequest {
  return {
    ...claim,
    createdAt: reviveTimestamp(claim.createdAt) as unknown as ClaimRequest["createdAt"],
    updatedAt: reviveTimestamp(claim.updatedAt) as unknown as ClaimRequest["updatedAt"],
  };
}

function emptyLocalDb(): LocalDb {
  return {
    lostItems: [],
    foundItems: [],
    matches: [],
    claimRequests: [],
    notifications: [],
  };
}

function readLocalDb(): LocalDb {
  if (typeof window === "undefined") return emptyLocalDb();

  try {
    const raw = localStorage.getItem(LOCAL_DB_KEY);
    if (!raw) return emptyLocalDb();
    const parsed = JSON.parse(raw) as LocalDb;
    return {
      lostItems: (parsed.lostItems || []).map(reviveItem),
      foundItems: (parsed.foundItems || []).map(reviveItem),
      matches: (parsed.matches || []).map(reviveMatch),
      claimRequests: (parsed.claimRequests || []).map(reviveClaim),
      notifications: parsed.notifications || [],
    };
  } catch (error) {
    console.error("Error reading demo database:", error);
    return emptyLocalDb();
  }
}

function stripLocalImages(localDb: LocalDb): LocalDb {
  return {
    ...localDb,
    lostItems: localDb.lostItems.map((item) => ({
      ...item,
      imageUrl: item.imageUrl?.startsWith("data:") ? "" : item.imageUrl,
    })),
    foundItems: localDb.foundItems.map((item) => ({
      ...item,
      imageUrl: item.imageUrl?.startsWith("data:") ? "" : item.imageUrl,
    })),
    matches: localDb.matches.map((match) => ({
      ...match,
      lostItemImage: match.lostItemImage?.startsWith("data:") ? "" : match.lostItemImage,
      foundItemImage: match.foundItemImage?.startsWith("data:") ? "" : match.foundItemImage,
    })),
  };
}

function writeLocalDb(localDb: LocalDb): void {
  if (typeof window === "undefined") return;

  const safeDb = stripLocalImages(localDb);

  try {
    localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(safeDb));
  } catch (error) {
    console.warn("Demo localStorage was full. Clearing old demo data and saving latest item without images.", error);
    localStorage.removeItem(LOCAL_DB_KEY);
    localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(stripLocalImages(safeDb)));
  }
}

function buildItemFilters(
  searchTerm: string,
  category?: string,
  filters?: ItemFilters
): (item: Item) => boolean {
  const normalizedSearch = searchTerm.trim().toLowerCase();
  const normalizedCategory = category?.trim().toLowerCase();
  const normalizedLocation = filters?.location?.trim().toLowerCase();
  const normalizedDate = filters?.date?.trim();

  return (item: Item) => {
    const matchesSearch =
      !normalizedSearch ||
      item.name.toLowerCase().includes(normalizedSearch) ||
      item.description.toLowerCase().includes(normalizedSearch) ||
      item.location.toLowerCase().includes(normalizedSearch) ||
      item.aiTags?.searchTags?.some((tag) =>
        tag.toLowerCase().includes(normalizedSearch)
      ) ||
      item.aiTags?.keywords?.some((keyword) =>
        keyword.toLowerCase().includes(normalizedSearch)
      );

    const matchesCategory =
      !normalizedCategory ||
      normalizedCategory === "all" ||
      item.aiTags?.category?.toLowerCase() === normalizedCategory;

    const matchesLocation =
      !normalizedLocation ||
      item.location.toLowerCase().includes(normalizedLocation);

    const matchesDate = !normalizedDate || item.date === normalizedDate;
    const isOpen = item.status === "open";

    return matchesSearch && matchesCategory && matchesLocation && matchesDate && isOpen;
  };
}

// ==================== Items CRUD ====================

export async function createItem(
  type: "lost" | "found",
  data: {
    name: string;
    description: string;
    location: string;
    date: string;
    imageUrl: string;
    userId: string;
    userName: string;
    userEmail: string;
    userPhotoURL: string;
    aiTags: AITags;
  }
): Promise<string> {
  if (!isFirebaseConfigured) {
    const localDb = readLocalDb();
    const collectionName = getItemCollectionName(type);
    const id = `demo-${type}-${Date.now()}`;
    const item = {
      id,
      type,
      name: data.name,
      description: data.description,
      location: data.location,
      date: data.date,
      imageUrl: data.imageUrl,
      status: "open" as ItemStatus,
      userId: data.userId,
      userName: data.userName,
      userEmail: data.userEmail,
      userPhotoURL: data.userPhotoURL,
      aiTags: data.aiTags,
      createdAt: nowTimestamp() as unknown as Item["createdAt"],
      updatedAt: nowTimestamp() as unknown as Item["updatedAt"],
    } as Item;
    localDb[collectionName].unshift(item);
    writeLocalDb(localDb);
    return id;
  }

  ensureFirebaseReady();
  const collectionName = getItemCollectionName(type);
  const itemData = {
    type,
    name: data.name,
    description: data.description,
    location: data.location,
    date: data.date,
    imageUrl: data.imageUrl,
    status: "open" as ItemStatus,
    userId: data.userId,
    userName: data.userName,
    userEmail: data.userEmail,
    userPhotoURL: data.userPhotoURL,
    aiTags: data.aiTags,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const docRef = await addDoc(collection(db, collectionName), itemData);
  return docRef.id;
}

export async function getItem(
  type: "lost" | "found",
  id: string
): Promise<Item | null> {
  if (!isFirebaseConfigured) {
    const collectionName = getItemCollectionName(type);
    return readLocalDb()[collectionName].find((item) => item.id === id) || null;
  }

  const collectionName = getItemCollectionName(type);
  const docSnap = await getDoc(doc(db, collectionName, id));

  if (!docSnap.exists()) return null;
  return { id: docSnap.id, ...docSnap.data() } as Item;
}

export async function getItemById(id: string): Promise<Item | null> {
  const lostItem = await getItem("lost", id);
  if (lostItem) return lostItem;
  return getItem("found", id);
}

export async function getRecentItems(
  type: "lost" | "found",
  count: number = 12
): Promise<Item[]> {
  if (!isFirebaseConfigured) {
    const collectionName = getItemCollectionName(type);
    return readLocalDb()[collectionName]
      .filter((item) => item.status === "open")
      .slice(0, count);
  }

  const collectionName = getItemCollectionName(type);
  const q = query(
    collection(db, collectionName),
    where("status", "==", "open"),
    orderBy("createdAt", "desc"),
    limit(count)
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() } as Item));
}

export async function getAllItems(type: "lost" | "found"): Promise<Item[]> {
  if (!isFirebaseConfigured) {
    const collectionName = getItemCollectionName(type);
    return readLocalDb()[collectionName];
  }

  const collectionName = getItemCollectionName(type);
  const q = query(collection(db, collectionName), orderBy("createdAt", "desc"));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() } as Item));
}

export async function searchItems(
  type: "lost" | "found",
  searchTerm: string,
  category?: string,
  filters?: ItemFilters
): Promise<Item[]> {
  const allItems = await getAllItems(type);
  const matches = buildItemFilters(searchTerm, category, filters);
  return allItems.filter(matches);
}

export async function updateItemStatus(
  type: "lost" | "found",
  id: string,
  status: ItemStatus
): Promise<void> {
  if (!isFirebaseConfigured) {
    const localDb = readLocalDb();
    const collectionName = getItemCollectionName(type);
    localDb[collectionName] = localDb[collectionName].map((item) =>
      item.id === id ? { ...item, status, updatedAt: nowTimestamp() as unknown as Item["updatedAt"] } : item
    );
    writeLocalDb(localDb);
    return;
  }

  const collectionName = getItemCollectionName(type);
  await updateDoc(doc(db, collectionName, id), {
    status,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteItem(
  type: "lost" | "found",
  id: string
): Promise<void> {
  if (!isFirebaseConfigured) {
    const localDb = readLocalDb();
    const collectionName = getItemCollectionName(type);
    localDb[collectionName] = localDb[collectionName].filter((item) => item.id !== id);
    writeLocalDb(localDb);
    return;
  }

  const collectionName = getItemCollectionName(type);
  await deleteDoc(doc(db, collectionName, id));
}

// ==================== Match notifications ====================

export async function createNotification(data: {
  userId: string;
  title: string;
  message: string;
  itemId?: string;
  matchId?: string;
  read?: boolean;
}): Promise<string> {
  if (!isFirebaseConfigured) {
    const localDb = readLocalDb();
    const id = `demo-notification-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    localDb.notifications.unshift({ id, ...data, read: data.read ?? false, createdAt: nowTimestamp() });
    writeLocalDb(localDb);
    return id;
  }

  const docRef = await addDoc(collection(db, "notifications"), {
    ...data,
    read: data.read ?? false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return docRef.id;
}

// ==================== Claim Requests ====================

export async function createClaimRequest(
  data: Omit<ClaimRequest, "id" | "status" | "createdAt" | "updatedAt">
): Promise<string> {
  if (!isFirebaseConfigured) {
    const localDb = readLocalDb();
    const id = `demo-claim-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    localDb.claimRequests.unshift({
      id,
      ...data,
      status: "pending",
      createdAt: nowTimestamp() as unknown as ClaimRequest["createdAt"],
      updatedAt: nowTimestamp() as unknown as ClaimRequest["updatedAt"],
    });
    writeLocalDb(localDb);
    return id;
  }

  const docRef = await addDoc(collection(db, "claimRequests"), {
    ...data,
    status: "pending",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return docRef.id;
}

export async function getClaimRequests(itemId?: string): Promise<ClaimRequest[]> {
  if (!isFirebaseConfigured) {
    const claims = readLocalDb().claimRequests;
    return itemId ? claims.filter((claim) => claim.itemId === itemId) : claims;
  }

  const constraints: QueryConstraint[] = [orderBy("createdAt", "desc")];

  if (itemId) {
    constraints.unshift(where("itemId", "==", itemId));
  }

  const snapshot = await getDocs(query(collection(db, "claimRequests"), ...constraints));
  return snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() } as ClaimRequest));
}

export async function updateClaimRequestStatus(
  id: string,
  status: "pending" | "approved" | "rejected"
): Promise<void> {
  if (!isFirebaseConfigured) {
    const localDb = readLocalDb();
    localDb.claimRequests = localDb.claimRequests.map((claim) =>
      claim.id === id ? { ...claim, status, updatedAt: nowTimestamp() as unknown as ClaimRequest["updatedAt"] } : claim
    );
    writeLocalDb(localDb);
    return;
  }

  await updateDoc(doc(db, "claimRequests", id), {
    status,
    updatedAt: serverTimestamp(),
  });
}

// ==================== Matches CRUD ====================

export async function createMatch(
  matchData: Omit<Match, "id" | "createdAt" | "status">
): Promise<string> {
  if (!isFirebaseConfigured) {
    const localDb = readLocalDb();
    const existing = localDb.matches.find(
      (match) =>
        match.lostItemId === matchData.lostItemId &&
        match.foundItemId === matchData.foundItemId
    );

    if (existing) {
      localDb.matches = localDb.matches.map((match) =>
        match.id === existing.id
          ? {
              ...match,
              similarityScore: Math.max(match.similarityScore, matchData.similarityScore),
              matchExplanation: matchData.matchExplanation || match.matchExplanation,
            }
          : match
      );
      writeLocalDb(localDb);
      return existing.id;
    }

    const id = `demo-match-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    localDb.matches.unshift({
      id,
      ...matchData,
      status: "pending",
      createdAt: nowTimestamp() as unknown as Match["createdAt"],
    });
    writeLocalDb(localDb);
    return id;
  }

  const existingSnapshot = await getDocs(
    query(
      collection(db, "matches"),
      where("lostItemId", "==", matchData.lostItemId),
      where("foundItemId", "==", matchData.foundItemId),
      limit(1)
    )
  );

  if (!existingSnapshot.empty) {
    const existingDoc = existingSnapshot.docs[0];
    const previous = existingDoc.data() as Match;
    await updateDoc(doc(db, "matches", existingDoc.id), {
      similarityScore: Math.max(previous.similarityScore || 0, matchData.similarityScore),
      matchExplanation: matchData.matchExplanation,
    });
    return existingDoc.id;
  }

  const docRef = await addDoc(collection(db, "matches"), {
    ...matchData,
    status: "pending",
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function getMatchesForItem(itemId: string): Promise<Match[]> {
  if (!isFirebaseConfigured) {
    return readLocalDb().matches.filter(
      (match) => match.lostItemId === itemId || match.foundItemId === itemId
    );
  }

  const [lostSnapshot, foundSnapshot] = await Promise.all([
    getDocs(query(collection(db, "matches"), where("lostItemId", "==", itemId))),
    getDocs(query(collection(db, "matches"), where("foundItemId", "==", itemId))),
  ]);

  const matches: Match[] = [
    ...lostSnapshot.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() } as Match)),
    ...foundSnapshot.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() } as Match)),
  ];

  return matches.sort((a, b) => b.similarityScore - a.similarityScore);
}

export async function getAllMatches(): Promise<Match[]> {
  if (!isFirebaseConfigured) {
    return readLocalDb().matches;
  }

  const snapshot = await getDocs(query(collection(db, "matches"), orderBy("createdAt", "desc")));
  return snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() } as Match));
}

export async function updateMatchStatus(
  id: string,
  status: "pending" | "confirmed" | "rejected"
): Promise<void> {
  if (!isFirebaseConfigured) {
    const localDb = readLocalDb();
    localDb.matches = localDb.matches.map((match) =>
      match.id === id ? { ...match, status } : match
    );
    writeLocalDb(localDb);
    return;
  }

  await updateDoc(doc(db, "matches", id), { status });
}

// ==================== Stats ====================

export async function getPlatformStats(): Promise<PlatformStats> {
  if (!isFirebaseConfigured) {
    const localDb = readLocalDb();
    const allItems = [...localDb.lostItems, ...localDb.foundItems];
    return {
      totalLostItems: localDb.lostItems.length,
      totalFoundItems: localDb.foundItems.length,
      totalMatches: localDb.matches.length,
      totalUsers: localStorage.getItem("findit_demo_user") ? 1 : 0,
      resolvedItems: allItems.filter((item) => item.status === "resolved").length,
    };
  }

  try {
    const [lostSnap, foundSnap, matchSnap, userSnap] = await Promise.all([
      getCountFromServer(collection(db, "lostItems")),
      getCountFromServer(collection(db, "foundItems")),
      getCountFromServer(collection(db, "matches")),
      getCountFromServer(collection(db, "users")),
    ]);

    const [resolvedLost, resolvedFound] = await Promise.all([
      getCountFromServer(query(collection(db, "lostItems"), where("status", "==", "resolved"))),
      getCountFromServer(query(collection(db, "foundItems"), where("status", "==", "resolved"))),
    ]);

    return {
      totalLostItems: lostSnap.data().count,
      totalFoundItems: foundSnap.data().count,
      totalMatches: matchSnap.data().count,
      totalUsers: userSnap.data().count,
      resolvedItems: resolvedLost.data().count + resolvedFound.data().count,
    };
  } catch (error) {
    console.error("Error getting platform stats:", error);
    return {
      totalLostItems: 0,
      totalFoundItems: 0,
      totalMatches: 0,
      totalUsers: 0,
      resolvedItems: 0,
    };
  }
}
