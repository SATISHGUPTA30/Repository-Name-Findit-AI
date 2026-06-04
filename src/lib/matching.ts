import type { AITags } from "@/types";

export type MatchCandidate = {
  id: string;
  name: string;
  description: string;
  location: string;
  aiTags?: AITags;
  imageUrl?: string;
};

export type NewMatchItem = MatchCandidate & {
  type?: "lost" | "found";
};

export type LocalMatchResult = {
  itemId: string;
  similarityScore: number;
  matchExplanation: string;
};

const STOP_WORDS = new Set([
  "the",
  "a",
  "an",
  "and",
  "or",
  "with",
  "for",
  "item",
  "lost",
  "found",
  "please",
  "unknown",
  "other",
  "at",
  "in",
  "on",
  "near",
  "from",
  "this",
  "that",
  "is",
  "was",
]);

function normalize(value?: string): string {
  return (value || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokens(...values: (string | string[] | undefined)[]): Set<string> {
  const parts = values.flatMap((value) => {
    if (!value) return [];
    return Array.isArray(value) ? value : [value];
  });

  return new Set(
    parts
      .flatMap((part) => normalize(part).split(" "))
      .map((part) => part.trim())
      .filter((part) => part.length > 1 && !STOP_WORDS.has(part))
  );
}

function overlapScore(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let common = 0;
  for (const token of a) {
    if (b.has(token)) common += 1;
  }
  return common / Math.max(a.size, b.size);
}

function sameText(a?: string, b?: string): boolean {
  const x = normalize(a);
  const y = normalize(b);
  return Boolean(x && y && x === y);
}

function includesText(a?: string, b?: string): boolean {
  const x = normalize(a);
  const y = normalize(b);
  return Boolean(x && y && (x.includes(y) || y.includes(x)));
}

function tagTokens(item: MatchCandidate): Set<string> {
  return tokens(
    item.name,
    item.description,
    item.location,
    item.aiTags?.category,
    item.aiTags?.color,
    item.aiTags?.itemType,
    item.aiTags?.keywords,
    item.aiTags?.searchTags
  );
}

export function scoreItemMatch(newItem: NewMatchItem, candidate: MatchCandidate): LocalMatchResult {
  let score = 0;
  const reasons: string[] = [];

  const newNameTokens = tokens(newItem.name, newItem.aiTags?.itemType, newItem.aiTags?.keywords);
  const candidateNameTokens = tokens(candidate.name, candidate.aiTags?.itemType, candidate.aiTags?.keywords);
  const nameScore = overlapScore(newNameTokens, candidateNameTokens);
  if (sameText(newItem.name, candidate.name) || includesText(newItem.aiTags?.itemType, candidate.aiTags?.itemType)) {
    score += 30;
    reasons.push("item name/type looks same");
  } else if (nameScore >= 0.5) {
    score += 24;
    reasons.push("item name/type is very similar");
  } else if (nameScore >= 0.25) {
    score += 14;
    reasons.push("some item keywords match");
  }

  if (sameText(newItem.aiTags?.category, candidate.aiTags?.category)) {
    score += 20;
    reasons.push(`same category (${newItem.aiTags?.category})`);
  }

  const newColor = normalize(newItem.aiTags?.color);
  const candidateColor = normalize(candidate.aiTags?.color);
  if (newColor && candidateColor && newColor !== "unknown" && candidateColor !== "unknown") {
    if (newColor === candidateColor || newColor.includes(candidateColor) || candidateColor.includes(newColor)) {
      score += 15;
      reasons.push(`same/similar color (${newItem.aiTags?.color})`);
    }
  }

  const tagsScore = overlapScore(
    tokens(newItem.aiTags?.searchTags, newItem.aiTags?.keywords),
    tokens(candidate.aiTags?.searchTags, candidate.aiTags?.keywords)
  );
  if (tagsScore >= 0.5) {
    score += 20;
    reasons.push("AI/search tags strongly overlap");
  } else if (tagsScore >= 0.25) {
    score += 12;
    reasons.push("AI/search tags partially overlap");
  }

  const locationScore = overlapScore(tokens(newItem.location), tokens(candidate.location));
  if (sameText(newItem.location, candidate.location)) {
    score += 10;
    reasons.push("same location");
  } else if (locationScore > 0) {
    score += 6;
    reasons.push("near/similar location words");
  }

  const descriptionScore = overlapScore(tokens(newItem.description), tokens(candidate.description));
  if (descriptionScore >= 0.35) {
    score += 5;
    reasons.push("description details match");
  } else if (overlapScore(tagTokens(newItem), tagTokens(candidate)) >= 0.35) {
    score += 3;
    reasons.push("overall details look related");
  }

  const finalScore = Math.max(0, Math.min(100, Math.round(score)));
  return {
    itemId: candidate.id,
    similarityScore: finalScore,
    matchExplanation:
      reasons.length > 0
        ? reasons.join(" • ")
        : "Low similarity based on name, category, color, tags, location and description.",
  };
}

export function findLocalMatches(
  newItem: NewMatchItem,
  candidates: MatchCandidate[],
  minScore = 45
): LocalMatchResult[] {
  return candidates
    .filter((candidate) => candidate.id !== newItem.id)
    .map((candidate) => scoreItemMatch(newItem, candidate))
    .filter((match) => match.similarityScore >= minScore)
    .sort((a, b) => b.similarityScore - a.similarityScore)
    .slice(0, 10);
}
