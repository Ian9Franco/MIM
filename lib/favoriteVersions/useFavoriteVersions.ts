"use client";

import { useEffect, useMemo, useState } from "react";
import {
  favoriteVersionKey,
  isResolvableFavorite,
  type FavoriteVersionTarget,
} from "./core";

type ResolveFn = (targets: FavoriteVersionTarget[]) => Promise<Record<string, string[]>>;

/**
 * Resuelve versiones compatibles de favoritos. Solo consulta APIs cuando `enabled` es true.
 */
export function createUseFavoriteVersions(resolveFavoriteGameVersions: ResolveFn) {
  return function useFavoriteVersions(targets: FavoriteVersionTarget[], enabled: boolean) {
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
    // Favoritos que el servidor no pudo resolver: solo aparecen bajo "Todas".
    const unresolvedCount = enabled && !loading ? keys.filter((key) => !versionsByKey[key]).length : 0;
    return { versionsByKey, loading, unresolvedCount, keys };
  };
}