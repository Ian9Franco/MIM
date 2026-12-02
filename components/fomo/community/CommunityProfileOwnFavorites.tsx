"use client";

import React, { useMemo, useState } from "react";
import { Heart } from "lucide-react";
import { parseShareMeta } from "@/lib/fomo/communityShareMeta";
import {
  FAVORITE_VERSION_OPTIONS,
  favoriteVersionKey,
  matchesFavoriteVersion,
  type FavoriteVersionFilter,
} from "@/lib/fomo/favoriteVersions";
import { useFavoriteVersions } from "@/hooks/fomo/useFavoriteVersions";

export interface ProfileFavoriteRow {
  id: string;
  mod_id?: string | null;
  platform?: string | null;
  name?: string | null;
  icon_url?: string | null;
  summary?: string | null;
}

interface CommunityProfileOwnFavoritesProps {
  privateFavorites: ProfileFavoriteRow[];
  isModern: boolean;
  textMuted: string;
  textMain: string;
  borderCls: string;
  onOpenProjectDetails?: (id: string, platform?: string) => void;
}

export function CommunityProfileOwnFavorites({
  privateFavorites,
  isModern,
  textMuted,
  textMain,
  borderCls,
  onOpenProjectDetails,
}: CommunityProfileOwnFavoritesProps) {
  const [versionFilter, setVersionFilter] = useState<FavoriteVersionFilter>("all");
  const [favoritesExpanded, setFavoritesExpanded] = useState(false);

  const modFavorites = useMemo(
    () => privateFavorites.filter((fav) => parseShareMeta(fav.summary).projectType !== "autor"),
    [privateFavorites],
  );

  const favoriteTargets = useMemo(
    () =>
      modFavorites.map((fav) => ({
        projectId: String(fav.mod_id ?? ""),
        source: String(fav.platform ?? "modrinth"),
      })),
    [modFavorites],
  );

  const { versionsByKey, loading: versionsLoading } = useFavoriteVersions(
    favoriteTargets,
    versionFilter !== "all",
  );

  const visibleFavorites = useMemo(
    () =>
      modFavorites.filter((fav) =>
        matchesFavoriteVersion(
          versionsByKey[favoriteVersionKey(String(fav.platform ?? "modrinth"), String(fav.mod_id ?? ""))],
          versionFilter,
        ),
      ),
    [modFavorites, versionsByKey, versionFilter],
  );

  if (modFavorites.length === 0) return null;

  return (
    <section id="profile-favorites">
      <div className="flex items-end justify-between mb-2">
        <h3 className={`text-xs font-black ${textMain}`}>Favoritos</h3>
        {visibleFavorites.length > 4 && (
          <button
            type="button"
            onClick={() => setFavoritesExpanded((prev) => !prev)}
            className="text-[9px] font-bold text-primary"
          >
            {favoritesExpanded ? "Ver menos" : `Ver todos (${visibleFavorites.length})`}
          </button>
        )}
      </div>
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
            onClick={() => setVersionFilter(value)}
            className={`rounded-lg px-3 py-1 text-[9px] font-bold transition-all cursor-pointer ${
              versionFilter === value ? "bg-primary/15 text-primary" : textMuted
            }`}
          >
            {value === "all" ? "Todas" : value}
          </button>
        ))}
      </div>
      {versionsLoading ? (
        <p className={`py-4 text-center text-[10px] ${textMuted}`}>Resolviendo versiones compatibles...</p>
      ) : visibleFavorites.length === 0 ? (
        <p className={`py-4 text-center text-[10px] ${textMuted}`}>
          Ningún favorito es compatible con {versionFilter}.
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {(favoritesExpanded ? visibleFavorites : visibleFavorites.slice(0, 4)).map((fav) => (
            <button
              key={fav.id}
              type="button"
              onClick={() => onOpenProjectDetails?.(String(fav.mod_id ?? ""), fav.platform ?? undefined)}
              className={`flex items-center gap-3 rounded-2xl border p-3 text-left ${borderCls} ${isModern ? "bg-card" : "bg-white/3"}`}
            >
              <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-white/5">
                {fav.icon_url ? (
                  <img src={fav.icon_url} alt="" className="h-full w-full object-cover" />
                ) : (
                  <Heart className="h-4 w-4 m-auto opacity-30" />
                )}
              </div>
              <div className="min-w-0">
                <p className={`truncate text-[11px] font-bold ${textMain}`}>{fav.name}</p>
                <p className={`text-[8px] capitalize ${textMuted}`}>{fav.platform}</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}