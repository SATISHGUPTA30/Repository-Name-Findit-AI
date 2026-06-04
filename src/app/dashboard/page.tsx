"use client";

import { useEffect, useState } from "react";
import { PackageSearch, History } from "lucide-react";
import { useSearchItems } from "@/hooks/useItems";
import { SearchBar } from "@/components/dashboard/SearchBar";
import { QuickActions } from "@/components/dashboard/QuickActions";
import { ItemGrid } from "@/components/dashboard/ItemGrid";

export default function DashboardPage() {
  const [activeTab, setActiveTab] = useState<"lost" | "found">("lost");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [location, setLocation] = useState("");
  const [date, setDate] = useState("");

  const {
    items: lostItems,
    loading: lostLoading,
    search: searchLost,
  } = useSearchItems("lost");

  const {
    items: foundItems,
    loading: foundLoading,
    search: searchFound,
  } = useSearchItems("found");

  useEffect(() => {
    const filters = { location, date };

    if (activeTab === "lost") {
      searchLost(searchTerm, selectedCategory, filters);
      return;
    }

    searchFound(searchTerm, selectedCategory, filters);
  }, [activeTab, date, location, searchLost, searchFound, searchTerm, selectedCategory]);

  const currentItems = activeTab === "lost" ? lostItems : foundItems;
  const currentLoading = activeTab === "lost" ? lostLoading : foundLoading;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Dashboard</h1>
          <p className="text-white/50">Browse open lost and found reports.</p>
        </div>
        <QuickActions />
      </div>

      <div className="h-px bg-white/5 w-full" />

      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row gap-4 justify-between items-start lg:items-center">
          <div className="flex p-1 rounded-xl bg-white/5 border border-white/10 w-full lg:w-auto">
            <button
              onClick={() => setActiveTab("lost")}
              className={`flex-1 lg:flex-none flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-sm font-medium transition-all duration-300 ${
                activeTab === "lost"
                  ? "bg-white/10 text-white shadow-sm"
                  : "text-white/50 hover:text-white/80 hover:bg-white/5"
              }`}
            >
              <PackageSearch className="w-4 h-4" />
              Lost Items
            </button>
            <button
              onClick={() => setActiveTab("found")}
              className={`flex-1 lg:flex-none flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-sm font-medium transition-all duration-300 ${
                activeTab === "found"
                  ? "bg-white/10 text-white shadow-sm"
                  : "text-white/50 hover:text-white/80 hover:bg-white/5"
              }`}
            >
              <History className="w-4 h-4" />
              Found Items
            </button>
          </div>

          <div className="w-full lg:w-auto">
            <SearchBar
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
              selectedCategory={selectedCategory}
              onCategoryChange={setSelectedCategory}
              location={location}
              onLocationChange={setLocation}
              date={date}
              onDateChange={setDate}
            />
          </div>
        </div>

        <ItemGrid
          items={currentItems}
          loading={currentLoading}
          emptyTitle={`No ${activeTab} items found`}
          emptyDescription={
            searchTerm || selectedCategory !== "All" || location || date
              ? "Try adjusting your filters"
              : `There are currently no open ${activeTab} items reported.`
          }
        />
      </div>
    </div>
  );
}
