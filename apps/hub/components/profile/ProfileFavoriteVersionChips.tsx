"use client";

import React from "react";
import { FAVORITE_VERSION_OPTIONS, type FavoriteVersionFilter } from "../../lib/favoriteVersions";

interface ProfileFavoriteVersionChipsProps {
  versionFilter: FavoriteVersionFilter;
  onVersionFilterChange: (filter: FavoriteVersionFilter) => void;
  /** Cantidad de favoritos compatibles con cada versión (se muestra junto al chip). */
  counts?: Partial<Record<(typeof FAVORITE_VERSION_OPTIONS)[number], number>>;
  total?: number;
  loading?: boolean;
  unresolvedCount?: number;
}

export function ProfileFavoriteVersionChips({
  versionFilter,
  onVersionFilterChange,
  counts,
  total,
  loading = false,
  unresolvedCount = 0,
}: ProfileFavoriteVersionChipsProps) {
  return (
    <div className="flex flex-col gap-1">
      <div
        className="inline-flex w-fit rounded-xl border border-border bg-surface/70 p-0.5"
        role="group"
        aria-label="Filtrar favoritos por versión"
      >
        {(["all", ...FAVORITE_VERSION_OPTIONS] as const).map((value) => {
          const count = value === "all" ? total : counts?.[value];
          return (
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
              {count !== undefined && !loading ? ` · ${count}` : ""}
            </button>
          );
        })}
      </div>
      {loading ? (
        <p className="text-[8px] text-white/35">Resolviendo versiones compatibles...</p>
      ) : unresolvedCount > 0 ? (
        <p className="text-[8px] text-white/35">
          {unresolvedCount} sin versión resuelta: solo aparecen en Todas.
        </p>
      ) : null}
    </div>
  );
}
