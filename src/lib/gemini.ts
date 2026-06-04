import { findLocalMatches } from "@/lib/matching";
import type { AIItemAnalysis, AITags } from "@/types";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const FEATHERLESS_URL = "https://api.featherless.ai/v1/chat/completions";

const OPENROUTER_MODELS = [
  process.env.OPENROUTER_MODEL,
  "google/gemini-3.1-flash-lite",
  "google/gemini-3.1-flash-lite-preview",
  "google/gemini-2.5-flash-lite",
  "google/gemini-2.5-flash",
].filter(Boolean) as string[];

const FEATHERLESS_MODELS = [
  process.env.FEATHERLESS_MODEL,
  "Qwen/Qwen2.5-VL-7B-Instruct",
  "Qwen/Qwen2.5-VL-32B-Instruct",
  "Qwen/Qwen2.5-VL-72B-Instruct",
].filter(Boolean) as string[];

type ProviderConfig = {
  name: "openrouter" | "featherless";
  url: string;
  apiKey: string;
  models: string[];
};

type ChatContent = string | Array<Record<string, unknown>>;

function validKey(value?: string | null): string {
  const key = value?.trim() || "";
  if (!key) return "";
  const invalidParts = ["your_", "your-", "paste", "example", "xxx", "PASTE_"];
  if (invalidParts.some((part) => key.toLowerCase().includes(part.toLowerCase()))) {
    return "";
  }
  return key;
}

function getProviderConfig(): ProviderConfig | null {
  const openRouterKey = validKey(process.env.OPENROUTER_API_KEY);
  const featherlessKey = validKey(process.env.FEATHERLESS_API_KEY);

  if (openRouterKey.startsWith("sk-or-v1-")) {
    return {
      name: "openrouter",
      url: OPENROUTER_URL,
      apiKey: openRouterKey,
      models: OPENROUTER_MODELS,
    };
  }

  if (featherlessKey) {
    return {
      name: "featherless",
      url: FEATHERLESS_URL,
      apiKey: featherlessKey,
      models: FEATHERLESS_MODELS,
    };
  }

  // Many users accidentally paste a Featherless rc_ key into OPENROUTER_API_KEY.
  // Detect that and send it to Featherless instead of OpenRouter.
  if (openRouterKey.startsWith("rc_")) {
    return {
      name: "featherless",
      url: FEATHERLESS_URL,
      apiKey: openRouterKey,
      models: FEATHERLESS_MODELS,
    };
  }

  if (openRouterKey) {
    console.warn(
      "AI key exists but provider is unknown. OpenRouter keys start with sk-or-v1-. Featherless keys commonly start with rc_."
    );
  } else {
    console.warn("No AI API key found. Set OPENROUTER_API_KEY or FEATHERLESS_API_KEY in .env.local and restart npm run dev.");
  }

  return null;
}

function safeWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 2 && !["the", "and", "with", "from", "item"].includes(word))
    .slice(0, 10);
}

function guessCategory(text: string): string {
  const value = text.toLowerCase();
  if (/keyboard|mouse|laptop|charger|phone|earbud|airpod|headphone|calculator|usb|cable|watch/.test(value)) return "Electronics";
  if (/bottle|flask|sipper|tumbler/.test(value)) return "Bottle";
  if (/bag|backpack|pouch|handbag/.test(value)) return "Bag";
  if (/id|card|identity|aadhar|student/.test(value)) return "ID Card";
  if (/wallet|purse/.test(value)) return "Wallet";
  if (/book|notebook|copy|register/.test(value)) return "Books";
  if (/key|keys|keychain/.test(value)) return "Keys";
  if (/umbrella/.test(value)) return "Umbrella";
  if (/shirt|jacket|hoodie|cap|cloth|clothing/.test(value)) return "Clothing";
  return "Other";
}

function guessColor(text: string): string {
  const colors = ["black", "white", "red", "blue", "green", "yellow", "purple", "pink", "grey", "gray", "silver", "gold", "brown", "orange"];
  const value = text.toLowerCase();
  return colors.find((color) => value.includes(color)) || "unknown";
}

function fallbackTags(itemName: string, itemDescription = "", extraTags: string[] = []): AITags {
  const combined = [itemName, itemDescription, ...extraTags].join(" ").trim();
  const name = itemName?.trim() || "Item";
  const words = safeWords(combined);
  const category = guessCategory(combined);
  const color = guessColor(combined);
  const itemType = category === "Other" ? name : category;
  const tags = Array.from(new Set([name.toLowerCase(), category.toLowerCase(), color, ...words, ...extraTags.map((tag) => tag.toLowerCase())]))
    .filter(Boolean)
    .filter((tag) => tag !== "unknown")
    .slice(0, 10);

  return {
    category,
    keywords: tags.slice(0, 8),
    itemType,
    color,
    searchTags: tags,
  };
}

function fallbackAnalysis(itemName: string, itemDescription = "", extraTags: string[] = []): AIItemAnalysis {
  const tags = fallbackTags(itemName, itemDescription, extraTags);
  const safeName = itemName?.trim() || (tags.itemType !== "Other" ? tags.itemType : "Item");
  const safeDescription =
    itemDescription?.trim() ||
    `Could not reach AI provider. Saved basic details for ${safeName}. Please verify name, color and category.`;

  return {
    name: safeName,
    description: safeDescription,
    category: tags.category,
    confidence: 0,
    tags,
  };
}

function cleanJson(text: string): string {
  const cleaned = text.replace(/```json/gi, "").replace(/```/g, "").trim();
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace >= 0 && lastBrace > firstBrace) return cleaned.slice(firstBrace, lastBrace + 1);
  const firstBracket = cleaned.indexOf("[");
  const lastBracket = cleaned.lastIndexOf("]");
  if (firstBracket >= 0 && lastBracket > firstBracket) return cleaned.slice(firstBracket, lastBracket + 1);
  return cleaned;
}

async function callAiProvider(content: ChatContent): Promise<string | null> {
  const provider = getProviderConfig();
  if (!provider) return null;

  let lastError = "";

  for (const model of provider.models) {
    try {
      const response = await fetch(provider.url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${provider.apiKey}`,
          "Content-Type": "application/json",
          ...(provider.name === "openrouter"
            ? {
                "HTTP-Referer": process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
                "X-Title": "Findit AI",
              }
            : {}),
        },
        body: JSON.stringify({
          model,
          messages: [{ role: "user", content }],
          temperature: 0.1,
          max_tokens: 900,
        }),
      });

      const raw = await response.text();
      if (!response.ok) {
        lastError = `${provider.name} ${model}: ${raw}`;
        console.error("AI provider error:", lastError);
        continue;
      }

      const data = JSON.parse(raw);
      const message = data?.choices?.[0]?.message?.content;
      if (typeof message === "string" && message.trim()) return message;

      lastError = `${provider.name} ${model}: empty response`;
    } catch (error) {
      lastError = `${provider.name} ${model}: ${String(error)}`;
      console.error("AI request failed:", error);
    }
  }

  console.warn("All AI models failed. Falling back to local tags.", lastError);
  return null;
}

function normalizeStringArray(value: unknown, fallback: string[]): string[] {
  if (Array.isArray(value)) {
    const cleaned = value.map((item) => String(item).trim().toLowerCase()).filter(Boolean);
    if (cleaned.length > 0) return Array.from(new Set(cleaned)).slice(0, 10);
  }
  return fallback;
}

function normalizeAnalysis(value: unknown, fallbackName: string, fallbackDescription: string): AIItemAnalysis {
  const raw = (value && typeof value === "object" ? value : {}) as Partial<AIItemAnalysis> & {
    itemName?: string;
    itemDescription?: string;
    itemType?: string;
    color?: string;
    keywords?: string[];
    searchTags?: string[];
  };

  const name =
    raw.name?.trim() ||
    raw.itemName?.trim() ||
    raw.tags?.itemType?.trim() ||
    raw.itemType?.trim() ||
    fallbackName?.trim() ||
    "Item";

  const description =
    raw.description?.trim() ||
    raw.itemDescription?.trim() ||
    fallbackDescription?.trim() ||
    `Looks like ${name}. Please verify the details before submitting.`;

  const combined = `${name} ${description} ${raw.category || ""} ${raw.tags?.category || ""}`;
  const fallback = fallbackTags(name, description);
  const category = raw.tags?.category || raw.category || guessCategory(combined) || fallback.category;
  const color = raw.tags?.color || raw.color || guessColor(combined) || fallback.color;
  const keywords = normalizeStringArray(raw.tags?.keywords || raw.keywords, fallback.keywords);
  const searchTags = normalizeStringArray(raw.tags?.searchTags || raw.searchTags, fallback.searchTags);

  const tags: AITags = {
    category,
    keywords,
    itemType: raw.tags?.itemType || raw.itemType || name,
    color,
    searchTags: Array.from(new Set([category.toLowerCase(), color, ...searchTags, ...keywords])).filter(Boolean).slice(0, 12),
  };

  return {
    name,
    description,
    category: tags.category,
    confidence: typeof raw.confidence === "number" ? Math.max(0, Math.min(100, raw.confidence)) : 75,
    tags,
  };
}

export async function analyzeItemImage(
  imageBase64: string,
  itemName = "",
  itemDescription = "",
  location = ""
): Promise<AIItemAnalysis> {
  const base64Data = imageBase64.includes(",") ? imageBase64.split(",")[1] : imageBase64;
  const mimeType = imageBase64.includes("image/png")
    ? "image/png"
    : imageBase64.includes("image/webp")
      ? "image/webp"
      : "image/jpeg";

  const prompt = `You are an AI assistant for a college Lost & Found app named Findit AI.
Analyze the uploaded item photo and auto-fill the form fields.

User typed item name: ${itemName || "not provided"}
User typed description: ${itemDescription || "not provided"}
Location: ${location || "not provided"}

Return ONLY valid JSON with this exact shape:
{
  "name": "short item name inferred from image, e.g. Black Keyboard, Green Earbuds Case",
  "description": "2-3 practical lines mentioning visible color, object type, brand/text if visible, and identifying features",
  "category": "Electronics | Clothing | Accessories | Books | Bottle | Bag | Keys | ID Card | Wallet | Phone | Laptop | Headphones | Charger | Umbrella | Other",
  "confidence": 0-100,
  "tags": {
    "category": "same category",
    "keywords": ["keyword1", "keyword2"],
    "itemType": "specific object type",
    "color": "dominant visible color or unknown",
    "searchTags": ["tag1", "tag2", "tag3", "tag4"]
  }
}`;

  const text = await callAiProvider([
    { type: "text", text: prompt },
    { type: "image_url", image_url: { url: `data:${mimeType};base64,${base64Data}` } },
  ]);

  if (!text) return fallbackAnalysis(itemName, itemDescription, [location.toLowerCase()]);

  try {
    return normalizeAnalysis(JSON.parse(cleanJson(text)), itemName, itemDescription);
  } catch (error) {
    console.error("Could not parse AI image response:", error, text);
    return fallbackAnalysis(itemName, itemDescription, [location.toLowerCase(), "ai"]);
  }
}

export async function analyzeTextItem(
  itemName: string,
  itemDescription: string,
  location: string
): Promise<AIItemAnalysis> {
  const prompt = `You are an AI assistant for a college Lost & Found platform.
Auto-improve the item details and generate category/search tags.

Item Name: ${itemName || "not provided"}
Description: ${itemDescription || "not provided"}
Location: ${location || "not provided"}

Return ONLY valid JSON with this exact shape:
{
  "name": "clean item name",
  "description": "better short description",
  "category": "main category",
  "confidence": 0-100,
  "tags": {
    "category": "main category",
    "keywords": ["keyword1", "keyword2"],
    "itemType": "specific item type",
    "color": "likely dominant color or unknown",
    "searchTags": ["tag1", "tag2", "tag3"]
  }
}`;

  const text = await callAiProvider(prompt);
  if (!text) return fallbackAnalysis(itemName, itemDescription, [location.toLowerCase()]);

  try {
    return normalizeAnalysis(JSON.parse(cleanJson(text)), itemName, itemDescription);
  } catch (error) {
    console.error("Could not parse AI text response:", error, text);
    return fallbackAnalysis(itemName, itemDescription, [location.toLowerCase(), "ai"]);
  }
}

export async function analyzeImage(
  imageBase64: string,
  itemName: string,
  itemDescription: string
): Promise<AITags> {
  return (await analyzeItemImage(imageBase64, itemName, itemDescription)).tags;
}

export async function analyzeImageFromText(
  itemName: string,
  itemDescription: string,
  location: string
): Promise<AITags> {
  return (await analyzeTextItem(itemName, itemDescription, location)).tags;
}

export async function findMatches(
  newItem: {
    id: string;
    name: string;
    description: string;
    location: string;
    aiTags: AITags;
    type: "lost" | "found";
  },
  oppositeItems: {
    id: string;
    name: string;
    description: string;
    location: string;
    aiTags: AITags;
    imageUrl: string;
  }[]
): Promise<{ itemId: string; similarityScore: number; matchExplanation: string }[]> {
  if (oppositeItems.length === 0) return [];

  const localMatches = findLocalMatches(newItem, oppositeItems, 45);
  const itemsSummary = oppositeItems
    .map(
      (item, i) =>
        `Item ${i + 1} (ID: ${item.id}):\nName: ${item.name}\nDescription: ${item.description}\nLocation: ${item.location}\nCategory: ${item.aiTags?.category || "Unknown"}\nColor: ${item.aiTags?.color || "Unknown"}\nTags: ${item.aiTags?.searchTags?.join(", ") || "None"}`
    )
    .join("\n\n");

  const prompt = `You are an AI matching engine for a college Lost & Found platform.
Compare this ${newItem.type} item with the opposite items and return likely matches only.

New Item:
Name: ${newItem.name}
Description: ${newItem.description}
Location: ${newItem.location}
Category: ${newItem.aiTags?.category || "Unknown"}
Color: ${newItem.aiTags?.color || "Unknown"}
Tags: ${newItem.aiTags?.searchTags?.join(", ") || "None"}

Opposite Items:
${itemsSummary}

Return ONLY a valid JSON array. Each object must have itemId, similarityScore number 0-100, and matchExplanation. Only include score 40 or above. If no match, return [].`;

  const text = await callAiProvider(prompt);
  if (!text) return localMatches;

  try {
    const matches = JSON.parse(cleanJson(text));
    if (!Array.isArray(matches)) return localMatches;
    const aiMatches = matches
      .filter((match) => match?.itemId && Number(match?.similarityScore) >= 40)
      .map((match) => ({
        itemId: String(match.itemId),
        similarityScore: Math.max(0, Math.min(100, Number(match.similarityScore) || 0)),
        matchExplanation: String(match.matchExplanation || "Potential match found."),
      }));

    const merged = new Map<string, { itemId: string; similarityScore: number; matchExplanation: string }>();
    [...aiMatches, ...localMatches].forEach((match) => {
      const current = merged.get(match.itemId);
      if (!current || match.similarityScore > current.similarityScore) merged.set(match.itemId, match);
    });
    return [...merged.values()].sort((a, b) => b.similarityScore - a.similarityScore);
  } catch (error) {
    console.error("Could not parse AI matching response:", error, text);
    return localMatches;
  }
}
