import {
  favoriteVersionKey,
  resolveFavoriteGameVersionsWithAdapters,
  toStringArray,
  type FavoriteVersionFetchAdapters,
} from "@/lib/favoriteVersions/core";

export {
  FAVORITE_VERSION_OPTIONS,
  type FavoriteVersionFilter,
  type FavoriteVersionTarget,
  favoriteVersionKey,
  getCachedFavoriteVersions,
  globalFavoriteVersionsCache,
  isResolvableFavorite,
  matchesFavoriteVersion,
} from "@/lib/favoriteVersions/core";

const desktopAdapters: FavoriteVersionFetchAdapters = {
  async fetchModrinthVersions(ids: string[]) {
    const out: Record<string, string[]> = {};
    for (let i = 0; i < ids.length; i += 50) {
      const chunk = ids.slice(i, i + 50);
      try {
        const res = await fetch(`/api/modrinth/projects?ids=${encodeURIComponent(JSON.stringify(chunk))}`);
        if (!res.ok) continue;
        const payload = (await res.json()) as { mods?: Array<{ projectId?: string; gameVersions?: unknown }> };
        for (const mod of payload.mods ?? []) {
          if (!mod?.projectId) continue;
          out[favoriteVersionKey("modrinth", String(mod.projectId))] = toStringArray(mod.gameVersions);
        }
      } catch (err) {
        console.error("Error resolving Modrinth favorite versions:", err);
      }
    }
    return out;
  },
  async fetchCurseForgeVersions(projectId: string) {
    try {
      const res = await fetch(`/api/curseforge/project?projectId=${encodeURIComponent(projectId)}`);
      if (!res.ok) return null;
      const data = (await res.json()) as {
        latestFilesIndexes?: Array<{ gameVersion?: unknown }>;
      };
      return Array.from(
        new Set(
          (data.latestFilesIndexes ?? [])
            .map((index) => index.gameVersion)
            .filter((value): value is string => typeof value === "string"),
        ),
      );
    } catch {
      return null;
    }
  },
};

export async function resolveFavoriteGameVersions(
  targets: Parameters<typeof resolveFavoriteGameVersionsWithAdapters>[0],
) {
  return resolveFavoriteGameVersionsWithAdapters(targets, desktopAdapters);
}