"use client";

import { useMemo, useState } from "react";
import { parseShareMeta } from "@/lib/fomo/communityShareMeta";
import {
  favoriteVersionKey,
  matchesFavoriteVersion,
  type FavoriteVersionFilter,
} from "@/lib/fomo/favoriteVersions";
import { useFavoriteVersions } from "@/hooks/fomo/useFavoriteVersions";
import type { ProfileFavoriteRow } from "@/components/fomo/community/CommunityProfileOwnFavorites";

export function useCommunityProfileOwnFavorites(privateFavorites: ProfileFavoriteRow[]) {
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

  // Con un filtro de versión activo se muestran todos los resultados.
  const listFavorites = favoritesExpanded || versionFilter !== "all" ? visibleFavorites : visibleFavorites.slice(0, 4);

  return {
    modFavorites,
    versionFilter,
    setVersionFilter,
    favoritesExpanded,
    setFavoritesExpanded,
    versionsLoading,
    visibleFavorites,
    listFavorites,
  };
}