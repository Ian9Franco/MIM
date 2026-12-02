/**
 * Compatibilidad de versiones de Minecraft para los favoritos del usuario.
 *
 * Las versiones compatibles de cada mod se resuelven contra las rutas API de la app
 * (Modrinth en lote, CurseForge uno por uno) y se cachean en memoria, igual que
 * `globalRecentUpdatesCache`. Las API keys nunca salen del servidor.
 *
 * Mantener sincronizado con `apps/hub/lib/favoriteVersions.ts` (MIMhub); solo cambia el
 * formato de respuesta de las rutas API de MIMdesktop.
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

function toStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

async function fetchModrinthVersions(ids: string[]): Promise<Record<string, string[]>> {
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
}

async function fetchCurseForgeVersions(projectId: string): Promise<string[] | null> {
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
}

/**
 * Devuelve `{ "<source>:<projectId>": ["1.21.1", ...] }` para los favoritos resolubles.
 * Los proyectos que no se pudieron resolver quedan fuera del resultado.
 */
export async function resolveFavoriteGameVersions(
  targets: FavoriteVersionTarget[],
): Promise<Record<string, string[]>> {
  const result = getCachedFavoriteVersions(targets);
  const pending = targets.filter(
    (target) => isResolvableFavorite(target) && !result[favoriteVersionKey(target.source, target.projectId)],
  );

  const modrinthIds = Array.from(
    new Set(pending.filter((t) => t.source !== "curseforge").map((t) => t.projectId)),
  );
  if (modrinthIds.length > 0) {
    const resolved = await fetchModrinthVersions(modrinthIds);
    for (const [key, versions] of Object.entries(resolved)) {
      writeCached(key, versions);
      result[key] = versions;
    }
  }

  const curseForgeIds = Array.from(
    new Set(pending.filter((t) => t.source === "curseforge").map((t) => t.projectId)),
  );
  let cursor = 0;
  const worker = async () => {
    while (cursor < curseForgeIds.length) {
      const projectId = curseForgeIds[cursor++];
      if (!projectId) continue;
      const versions = await fetchCurseForgeVersions(projectId);
      if (!versions) continue;
      const key = favoriteVersionKey("curseforge", projectId);
      writeCached(key, versions);
      result[key] = versions;
    }
  };
  await Promise.all(Array.from({ length: Math.min(3, curseForgeIds.length) }, worker));

  return result;
}

/** `true` si el favorito es compatible con `filter`. Sin versiones resueltas solo aparece en "all". */
export function matchesFavoriteVersion(versions: string[] | undefined, filter: FavoriteVersionFilter): boolean {
  if (filter === "all") return true;
  return Boolean(versions?.includes(filter));
}
