"use client";

import React from "react";
import { FAVORITE_VERSION_OPTIONS, type FavoriteVersionFilter } from "../../lib/favoriteVersions";

interface ProfileFavoriteVersionChipsProps {
  versionFilter: FavoriteVersionFilter;
  onVersionFilterChange: (filter: FavoriteVersionFilter) => void;
}

export function ProfileFavoriteVersionChips({
  versionFilter,
  onVersionFilterChange,
}: ProfileFavoriteVersionChipsProps) {
  return (
    <div
      className="inline-flex w-fit rounded-xl border border-border bg-surface/70 p-0.5"
      role="group"
      aria-label="Filtrar favoritos por versión"
    >
      {(["all", ...FAVORITE_VERSION_OPTIONS] as const).map((value) => (
        <button
          key={value}
          type="button"
          aria-pressed={versionFilter === value}
          onClick={() => onVersionFilterChange(value)}
          className={`rounded-lg px-3 py-1 text-[9px] font-bold transition-all ${
            versionFilter === value ? "mim-control-3d-active bg-orange-500/15 text-orange-400" : "text-white/40"
          }`}
        >
          {value === "all" ? "Todas" : value}
        </button>
      ))}
    </div>
  );
}