/**
 * Núcleo compartido: compatibilidad de versiones de Minecraft para favoritos (hub + desktop).
 * Las API keys permanecen en el servidor: el cliente solo llama a `/api/favorites/game-versions`.
 */

import { fetchJsonWithRetry } from "@/lib/core/fetchJsonWithRetry";
import { isAllowedCurseForgeProjectId, isAllowedModrinthProjectId } from "./gameVersionsQuerySchema";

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

const BATCH_SIZE = 100;
const CLIENT_FETCH_TIMEOUT_MS = 30_000;

async function fetchVersionsBatch(modrinth: string[], curseforge: string[]): Promise<Record<string, string[]>> {
  const params = new URLSearchParams();
  const safeModrinth = modrinth.filter(isAllowedModrinthProjectId);
  const safeCurseforge = curseforge.filter(isAllowedCurseForgeProjectId);
  if (safeModrinth.length) params.set("modrinth", safeModrinth.join(","));
  if (safeCurseforge.length) params.set("curseforge", safeCurseforge.join(","));
  const path = `/api/favorites/game-versions?${params.toString()}`;
  const result = await fetchJsonWithRetry<{ versions?: Record<string, unknown> }>(path, {
    signal: AbortSignal.timeout(CLIENT_FETCH_TIMEOUT_MS),
    retries: 1,
  });
  if (!result.ok) {
    console.error("Error resolving favorite versions:", result.error);
    return {};
  }
  const out: Record<string, string[]> = {};
  for (const [key, value] of Object.entries(result.data.versions ?? {})) out[key] = toStringArray(value);
  return out;
}

/**
 * Resuelve las versiones compatibles con una sola ida y vuelta a `/api/favorites/game-versions`
 * (por lotes de 100 por plataforma). Los proyectos que el servidor no pudo resolver quedan fuera.
 */
export async function resolveFavoriteGameVersions(
  targets: FavoriteVersionTarget[],
): Promise<Record<string, string[]>> {
  const result = getCachedFavoriteVersions(targets);
  const pending = targets.filter(
    (target) => isResolvableFavorite(target) && !result[favoriteVersionKey(target.source, target.projectId)],
  );
  const modrinthIds = Array.from(new Set(pending.filter((t) => t.source !== "curseforge").map((t) => t.projectId)));
  const curseForgeIds = Array.from(new Set(pending.filter((t) => t.source === "curseforge").map((t) => t.projectId)));

  const batches: Array<Promise<Record<string, string[]>>> = [];
  const rounds = Math.max(Math.ceil(modrinthIds.length / BATCH_SIZE), Math.ceil(curseForgeIds.length / BATCH_SIZE));
  for (let round = 0; round < rounds; round++) {
    const from = round * BATCH_SIZE;
    batches.push(
      fetchVersionsBatch(modrinthIds.slice(from, from + BATCH_SIZE), curseForgeIds.slice(from, from + BATCH_SIZE)),
    );
  }
  for (const resolved of await Promise.all(batches)) {
    for (const [key, versions] of Object.entries(resolved)) {
      writeCached(key, versions);
      result[key] = versions;
    }
  }
  return result;
}

/** Cuántos favoritos son compatibles con cada versión del filtro (los sin resolver no cuentan). */
export function countFavoritesByVersion(
  keys: string[],
  versionsByKey: Record<string, string[]>,
): Record<(typeof FAVORITE_VERSION_OPTIONS)[number], number> {
  const counts = { "1.21.1": 0, "1.20.1": 0 };
  for (const key of keys) {
    for (const option of FAVORITE_VERSION_OPTIONS) {
      if (versionsByKey[key]?.includes(option)) counts[option] += 1;
    }
  }
  return counts;
}

export function matchesFavoriteVersion(versions: string[] | undefined, filter: FavoriteVersionFilter): boolean {
  if (filter === "all") return true;
  return Boolean(versions?.includes(filter));
}