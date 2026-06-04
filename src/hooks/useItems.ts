"use client";

import { useState, useEffect, useCallback } from "react";
import { getRecentItems, searchItems } from "@/lib/firestore";
import type { Item } from "@/types";

export function useItems(type: "lost" | "found", count: number = 12) {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchItems = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getRecentItems(type, count);
      setItems(data);
    } catch (err) {
      console.error("Error fetching items:", err);
      setError("Failed to load items. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [type, count]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchItems();
  }, [fetchItems]);

  return { items, loading, error, refetch: fetchItems };
}

export function useSearchItems(type: "lost" | "found") {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const search = useCallback(
    async (
      searchTerm: string,
      category?: string,
      filters?: { location?: string; date?: string }
    ) => {
      try {
        setLoading(true);
        setError(null);
        const data = await searchItems(type, searchTerm, category, filters);
        setItems(data);
      } catch (err) {
        console.error("Error searching items:", err);
        setError("Failed to search items. Please try again.");
      } finally {
        setLoading(false);
      }
    },
    [type]
  );

  return { items, loading, error, search };
}
