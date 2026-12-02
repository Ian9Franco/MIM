"use client";

import { useEffect, useMemo, useState } from "react";
import {
  favoriteVersionKey,
  isResolvableFavorite,
  resolveFavoriteGameVersions,
  type FavoriteVersionTarget,
} from "@/lib/fomo/favoriteVersions";

/**
 * Resuelve las versiones de Minecraft compatibles de los favoritos dados.
 * Solo consulta las APIs cuando `enabled` es true (ej. al elegir un filtro de versión).
 */
export function useFavoriteVersions(targets: FavoriteVersionTarget[], enabled: boolean) {
  const [versionsByKey, setVersionsByKey] = useState<Record<string, string[]>>({});
  const [settledKeys, setSettledKeys] = useState<Record<string, true>>({});

  const keys = useMemo(
    () => targets.filter(isResolvableFavorite).map((target) => favoriteVersionKey(target.source, target.projectId)),
    [targets],
  );

  useEffect(() => {
    if (!enabled || targets.length === 0) return;
    let cancelled = false;
    void resolveFavoriteGameVersions(targets)
      .then((resolved) => {
        if (cancelled) return;
        setVersionsByKey((prev) => ({ ...prev, ...resolved }));
      })
      .catch((err) => {
        console.error("Error resolving favorite versions:", err);
      })
      .finally(() => {
        if (cancelled) return;
        setSettledKeys((prev) => ({ ...prev, ...Object.fromEntries(keys.map((key) => [key, true as const])) }));
      });
    return () => {
      cancelled = true;
    };
  }, [enabled, targets, keys]);

  const loading = enabled && keys.some((key) => !settledKeys[key]);
  return { versionsByKey, loading };
}
