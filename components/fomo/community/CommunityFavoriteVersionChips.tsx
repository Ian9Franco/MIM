"use client";

import React from "react";
import { FAVORITE_VERSION_OPTIONS, type FavoriteVersionFilter } from "@/lib/fomo/favoriteVersions";

interface CommunityFavoriteVersionChipsProps {
  versionFilter: FavoriteVersionFilter;
  onVersionFilterChange: (filter: FavoriteVersionFilter) => void;
  borderCls: string;
  textMuted: string;
}

export function CommunityFavoriteVersionChips({
  versionFilter,
  onVersionFilterChange,
  borderCls,
  textMuted,
}: CommunityFavoriteVersionChipsProps) {
  return (
    <div
      role="group"
      aria-label="Filtrar favoritos por versión"
      className={`mb-2 inline-flex w-fit rounded-xl border p-0.5 ${borderCls}`}
    >
      {(["all", ...FAVORITE_VERSION_OPTIONS] as const).map((value) => (
        <button
          key={value}
          type="button"
          aria-pressed={versionFilter === value}
          onClick={() => onVersionFilterChange(value)}
          className={`rounded-lg px-3 py-1 text-[9px] font-bold transition-all cursor-pointer ${
            versionFilter === value ? "bg-primary/15 text-primary" : textMuted
          }`}
        >
          {value === "all" ? "Todas" : value}
        </button>
      ))}
    </div>
  );
}