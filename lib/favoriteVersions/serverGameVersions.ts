import { fetchWithRetry } from "@/lib/network";
import {
  isAllowedCurseForgeProjectId,
  isAllowedModrinthProjectId,
} from "@/lib/favoriteVersions/gameVersionsQuerySchema";

const MODRINTH_PROJECTS_URL = "https://api.modrinth.com/v2/projects" as const;
const CURSEFORGE_MODS_URL = "https://api.curseforge.com/v1/mods" as const;
const CHUNK = 50;
const MC_VERSION = /^\d+(?:\.\d+){1,3}$/;
const UPSTREAM_TIMEOUT_MS = 25_000;

interface ModrinthProject {
  id?: string;
  game_versions?: unknown;
}

interface CurseForgeBatchMod {
  id: number;
  latestFilesIndexes?: Array<{ gameVersion?: string }>;
  latestFiles?: Array<{ gameVersions?: string[] }>;
}

function chunks<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

function extractCurseForgeGameVersions(mod: CurseForgeBatchMod): string[] {
  const versions = new Set<string>();
  for (const index of mod.latestFilesIndexes ?? []) {
    if (index.gameVersion && MC_VERSION.test(index.gameVersion)) versions.add(index.gameVersion);
  }
  for (const file of mod.latestFiles ?? []) {
    for (const version of file.gameVersions ?? []) if (MC_VERSION.test(version)) versions.add(version);
  }
  return Array.from(versions);
}

function mapCurseForgeBatch(payload: { data?: CurseForgeBatchMod[] }): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const mod of payload.data ?? []) {
    out[`curseforge:${mod.id}`] = extractCurseForgeGameVersions(mod);
  }
  return out;
}

export interface FavoriteGameVersionsQuery {
  modrinth: string[];
  curseforge: string[];
}

export interface FavoriteGameVersionsUpstreamOptions {
  modrinthHeaders: Record<string, string>;
  modrinthRequestInit?: Omit<RequestInit, "headers" | "signal">;
  curseforgeApiKey: string | null;
}

async function modrinthVersions(
  ids: string[],
  headers: Record<string, string>,
  extraInit?: Omit<RequestInit, "headers" | "signal">,
): Promise<Record<string, string[]>> {
  const out: Record<string, string[]> = {};
  const signal = AbortSignal.timeout(UPSTREAM_TIMEOUT_MS);
  const safeIds = ids.filter(isAllowedModrinthProjectId);
  await Promise.all(
    chunks(safeIds, CHUNK).map(async (chunk) => {
      const url = new URL(MODRINTH_PROJECTS_URL);
      url.searchParams.set("ids", JSON.stringify(chunk));
      const result = await fetchWithRetry<ModrinthProject[]>(url, {
        ...extraInit,
        headers,
        signal,
        policy: { maxAttempts: 2, baseDelayMs: 250 },
        parser: async (res) => {
          if (!res.ok) throw new Error(`modrinth upstream ${res.status}`);
          return (await res.json()) as ModrinthProject[];
        },
      });
      if (!result.ok) return;
      const projects = result.data;
      for (const project of Array.isArray(projects) ? projects : []) {
        if (!project?.id || !Array.isArray(project.game_versions)) continue;
        out[`modrinth:${project.id}`] = project.game_versions.filter((v): v is string => typeof v === "string");
      }
    }),
  );
  return out;
}

async function curseForgeVersions(ids: string[], apiKey: string): Promise<Record<string, string[]>> {
  const out: Record<string, string[]> = {};
  const signal = AbortSignal.timeout(UPSTREAM_TIMEOUT_MS);
  const numericIds = ids
    .filter(isAllowedCurseForgeProjectId)
    .map((id) => Number(id))
    .filter((id) => Number.isInteger(id) && id > 0 && id <= 2_147_483_647);
  await Promise.all(
    chunks(numericIds, CHUNK).map(async (modIds) => {
      const result = await fetchWithRetry<{ data?: CurseForgeBatchMod[] }>(CURSEFORGE_MODS_URL, {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json", "x-api-key": apiKey },
        body: JSON.stringify({ modIds }),
        signal,
        policy: { maxAttempts: 2, baseDelayMs: 250 },
        parser: async (res) => {
          if (!res.ok) throw new Error(`curseforge upstream ${res.status}`);
          return (await res.json()) as { data?: CurseForgeBatchMod[] };
        },
      });
      if (!result.ok) return;
      Object.assign(out, mapCurseForgeBatch(result.data));
    }),
  );
  return out;
}

/** Resuelve versiones compatibles upstream (Modrinth + CurseForge) para una query validada. */
export async function resolveFavoriteGameVersionsUpstream(
  query: FavoriteGameVersionsQuery,
  options: FavoriteGameVersionsUpstreamOptions,
): Promise<Record<string, string[]>> {
  const [modrinth, curseforge] = await Promise.all([
    query.modrinth.length
      ? modrinthVersions(query.modrinth, options.modrinthHeaders, options.modrinthRequestInit).catch((err) => {
          console.error("favorite game-versions modrinth upstream", err);
          return {};
        })
      : Promise.resolve({}),
    query.curseforge.length && options.curseforgeApiKey
      ? curseForgeVersions(query.curseforge, options.curseforgeApiKey).catch((err) => {
          console.error("favorite game-versions curseforge upstream", err);
          return {};
        })
      : Promise.resolve({}),
  ]);
  return { ...modrinth, ...curseforge };
}