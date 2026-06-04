import { ItemCard } from "./ItemCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { SkeletonGrid } from "@/components/shared/LoadingSpinner";
import type { Item } from "@/types";

interface ItemGridProps {
  items: Item[];
  loading: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
}

export function ItemGrid({
  items,
  loading,
  emptyTitle = "No items found",
  emptyDescription = "Try adjusting your search or filters",
}: ItemGridProps) {
  if (loading) {
    return <SkeletonGrid count={6} />;
  }

  if (items.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        icon="search"
      />
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {items.map((item) => (
        <ItemCard key={item.id} item={item} />
      ))}
    </div>
  );
}
