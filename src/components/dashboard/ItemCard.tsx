"use client";

import Link from "next/link";
import { MapPin, Clock, Tag } from "lucide-react";
import { getStatusColor, formatDate, timeAgo } from "@/lib/utils";
import type { Item } from "@/types";

interface ItemCardProps {
  item: Item;
}

export function ItemCard({ item }: ItemCardProps) {
  const createdDate = item.createdAt?.toDate
    ? item.createdAt.toDate()
    : new Date();

  return (
    <Link href={`/items/${item.id}?type=${item.type}`}>
      <div className="group rounded-2xl bg-white/[0.03] border border-white/[0.06] overflow-hidden hover:bg-white/[0.06] hover:border-white/[0.12] transition-all duration-500 hover:shadow-2xl hover:shadow-purple-500/5 hover:-translate-y-1">
        {/* Image */}
        <div className="relative h-48 overflow-hidden">
          {item.imageUrl ? (
            <img
              src={item.imageUrl}
              alt={item.name}
              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-purple-900/30 to-blue-900/30 flex items-center justify-center">
              <Tag className="w-12 h-12 text-white/10" />
            </div>
          )}
          {/* Type Badge */}
          <div className="absolute top-3 left-3">
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold backdrop-blur-xl ${
                item.type === "lost"
                  ? "bg-red-500/80 text-white"
                  : "bg-emerald-500/80 text-white"
              }`}
            >
              {item.type === "lost" ? "Lost" : "Found"}
            </span>
          </div>
          {/* Status Badge */}
          <div className="absolute top-3 right-3">
            <span
              className={`px-2.5 py-1 rounded-full text-[10px] font-medium border backdrop-blur-xl ${getStatusColor(
                item.status
              )}`}
            >
              {item.status}
            </span>
          </div>
          {/* Gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
        </div>

        {/* Content */}
        <div className="p-4 space-y-3">
          <h3 className="text-white font-semibold text-base group-hover:text-purple-300 transition-colors line-clamp-1">
            {item.name}
          </h3>

          <p className="text-white/40 text-sm line-clamp-2 leading-relaxed">
            {item.description}
          </p>

          <div className="flex items-center gap-3 text-xs text-white/40">
            <span className="flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              <span className="line-clamp-1">{item.location}</span>
            </span>
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {timeAgo(createdDate)}
            </span>
          </div>

          {/* AI Tags */}
          {item.aiTags?.searchTags && item.aiTags.searchTags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {item.aiTags.searchTags.slice(0, 3).map((tag, i) => (
                <span
                  key={i}
                  className="px-2 py-0.5 rounded-md bg-purple-500/10 border border-purple-500/20 text-purple-300/70 text-[10px]"
                >
                  {tag}
                </span>
              ))}
              {item.aiTags.searchTags.length > 3 && (
                <span className="px-2 py-0.5 text-white/30 text-[10px]">
                  +{item.aiTags.searchTags.length - 3}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}
