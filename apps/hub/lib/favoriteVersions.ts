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

const hubAdapters: FavoriteVersionFetchAdapters = {
  async fetchModrinthVersions(ids: string[]) {
    const out: Record<string, string[]> = {};
    for (let i = 0; i < ids.length; i += 50) {
      const chunk = ids.slice(i, i + 50);
      try {
        const res = await fetch(`/api/modrinth/projects?ids=${encodeURIComponent(JSON.stringify(chunk))}`);
        if (!res.ok) continue;
        const projects: unknown = await res.json();
        if (!Array.isArray(projects)) continue;
        for (const project of projects as Array<{ id?: string; game_versions?: unknown }>) {
          if (!project?.id) continue;
          out[favoriteVersionKey("modrinth", String(project.id))] = toStringArray(project.game_versions);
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
      const data = (await res.json()) as { details?: { game_versions?: unknown } };
      return toStringArray(data.details?.game_versions);
    } catch {
      return null;
    }
  },
};

export async function resolveFavoriteGameVersions(
  targets: Parameters<typeof resolveFavoriteGameVersionsWithAdapters>[0],
) {
  return resolveFavoriteGameVersionsWithAdapters(targets, hubAdapters);
}