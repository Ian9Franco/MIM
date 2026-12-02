"use client";

import React from "react";
import { useFavoriteVersions } from "./useFavoriteVersions";
import {
  countFavoritesByVersion,
  favoriteVersionKey,
  matchesFavoriteVersion,
  type FavoriteVersionFilter,
} from "../lib/favoriteVersions";
import { projectUpdateKey } from "../components/profile/utils";

type FavoriteRow = {
  mod_id?: string;
  project_id?: string;
  projectId?: string;
  id?: string;
  platform?: string;
  source?: string;
};

export function useProfileFavoriteVersionFilter(
  userFavorites: FavoriteRow[],
  sortedUserFavorites: FavoriteRow[],
  favoriteFilter: "all" | "updated",
  recentUpdates: Record<string, boolean>,
) {
  const [versionFilter, setVersionFilter] = React.useState<FavoriteVersionFilter>("all");

  const favoriteVersionTargets = React.useMemo(
    () =>
      userFavorites.map((item) => ({
        projectId: String(item.mod_id ?? item.project_id ?? item.projectId ?? item.id ?? ""),
        source: String(item.platform ?? item.source ?? "modrinth"),
      })),
    [userFavorites],
  );

  // Se resuelve siempre (una sola llamada en lote) para poder mostrar cuántos favoritos hay por versión.
  const {
    versionsByKey: favoriteVersions,
    loading: favoriteVersionsLoading,
    unresolvedCount: favoriteVersionsUnresolved,
    keys: favoriteVersionKeys,
  } = useFavoriteVersions(favoriteVersionTargets, favoriteVersionTargets.length > 0);

  const favoriteVersionCounts = React.useMemo(
    () => countFavoritesByVersion(favoriteVersionKeys, favoriteVersions),
    [favoriteVersionKeys, favoriteVersions],
  );

  const filteredUserFavorites = React.useMemo(
    () =>
      sortedUserFavorites.filter((item) => {
        const id = String(item.mod_id ?? item.project_id ?? item.projectId ?? item.id ?? "");
        const source = String(item.platform ?? item.source ?? "modrinth");
        if (favoriteFilter === "updated" && !recentUpdates[projectUpdateKey(source, id)]) return false;
        return matchesFavoriteVersion(favoriteVersions[favoriteVersionKey(source, id)], versionFilter);
      }),
    [favoriteFilter, favoriteVersions, recentUpdates, sortedUserFavorites, versionFilter],
  );

  return {
    versionFilter,
    setVersionFilter,
    filteredUserFavorites,
    favoriteVersionsLoading,
    favoriteVersionsUnresolved,
    favoriteVersionCounts,
  };
}