/**
 * Núcleo compartido: compatibilidad de versiones de Minecraft para favoritos (hub + desktop).
 * Las API keys permanecen en el servidor; cada superficie inyecta adaptadores de fetch.
 */

export const FAVORITE_VERSION_OPTIONS = ["1.21.1", "1.20.1"] as const;
export type FavoriteVersionFilter = "all" | (typeof FAVORITE_VERSION_OPTIONS)[number];

export const FAVORITE_VERSIONS_CACHE_MS = 30 * 60 * 1000;

interface CachedVersions {
  versions: string[];
  fetchedAt: number;
}

export const globalFavoriteVersionsCache: Record<string, CachedVersions> = {};

export interface FavoriteVersionTarget {
  projectId: string;
  source?: string;
}

export interface FavoriteVersionFetchAdapters {
  fetchModrinthVersions: (ids: string[]) => Promise<Record<string, string[]>>;
  fetchCurseForgeVersions: (projectId: string) => Promise<string[] | null>;
}

export function favoriteVersionKey(source: string | undefined, projectId: string): string {
  return `${source === "curseforge" ? "curseforge" : "modrinth"}:${projectId}`;
}

export function isResolvableFavorite(target: FavoriteVersionTarget): boolean {
  return Boolean(target.projectId) && target.source !== "youtube" && !target.projectId.startsWith("youtube:");
}

function readCached(key: string): string[] | undefined {
  const entry = globalFavoriteVersionsCache[key];
  if (!entry) return undefined;
  if (Date.now() - entry.fetchedAt > FAVORITE_VERSIONS_CACHE_MS) return undefined;
  return entry.versions;
}

function writeCached(key: string, versions: string[]) {
  globalFavoriteVersionsCache[key] = { versions, fetchedAt: Date.now() };
}

export function getCachedFavoriteVersions(targets: FavoriteVersionTarget[]): Record<string, string[]> {
  const result: Record<string, string[]> = {};
  for (const target of targets) {
    if (!isResolvableFavorite(target)) continue;
    const key = favoriteVersionKey(target.source, target.projectId);
    const cached = readCached(key);
    if (cached) result[key] = cached;
  }
  return result;
}

export function toStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

export async function resolveFavoriteGameVersionsWithAdapters(
  targets: FavoriteVersionTarget[],
  adapters: FavoriteVersionFetchAdapters,
): Promise<Record<string, string[]>> {
  const result = getCachedFavoriteVersions(targets);
  const pending = targets.filter(
    (target) => isResolvableFavorite(target) && !result[favoriteVersionKey(target.source, target.projectId)],
  );

  const modrinthIds = Array.from(new Set(pending.filter((t) => t.source !== "curseforge").map((t) => t.projectId)));
  if (modrinthIds.length > 0) {
    const resolved = await adapters.fetchModrinthVersions(modrinthIds);
    for (const [key, versions] of Object.entries(resolved)) {
      writeCached(key, versions);
      result[key] = versions;
    }
  }

  const curseForgeIds = Array.from(new Set(pending.filter((t) => t.source === "curseforge").map((t) => t.projectId)));
  let cursor = 0;
  const worker = async () => {
    while (cursor < curseForgeIds.length) {
      const projectId = curseForgeIds[cursor++];
      if (!projectId) continue;
      const versions = await adapters.fetchCurseForgeVersions(projectId);
      if (!versions) continue;
      const key = favoriteVersionKey("curseforge", projectId);
      writeCached(key, versions);
      result[key] = versions;
    }
  };
  await Promise.all(Array.from({ length: Math.min(3, curseForgeIds.length) }, worker));

  return result;
}

export function matchesFavoriteVersion(versions: string[] | undefined, filter: FavoriteVersionFilter): boolean {
  if (filter === "all") return true;
  return Boolean(versions?.includes(filter));
}