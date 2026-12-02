import { NextResponse } from "next/server";
import { z } from "zod";
import { withApiGuard } from "@/lib/apiGuard";
import { getClientIp } from "@/lib/rateLimiter";
import { requireCurseForgeApiKey } from "@/lib/curseforgeApiKey";

const MODRINTH_API = "https://api.modrinth.com/v2";
const CURSEFORGE_API = "https://api.curseforge.com/v1";
const MAX_IDS = 200;
const CHUNK = 50;
const MC_VERSION = /^\d+(?:\.\d+){1,3}$/;

const idList = z
  .string()
  .optional()
  .transform((value) =>
    Array.from(new Set((value ?? "").split(",").map((id) => id.trim()).filter(Boolean))).slice(0, MAX_IDS),
  );

const querySchema = z.object({ modrinth: idList, curseforge: idList });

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

async function modrinthVersions(ids: string[]): Promise<Record<string, string[]>> {
  const headers: Record<string, string> = { "User-Agent": "MIM-Web-App/1.0 (contact@mim.local)" };
  if (process.env.MODRINTH_API_KEY) headers.Authorization = process.env.MODRINTH_API_KEY;
  const out: Record<string, string[]> = {};
  await Promise.all(
    chunks(ids, CHUNK).map(async (chunk) => {
      const res = await fetch(`${MODRINTH_API}/projects?ids=${encodeURIComponent(JSON.stringify(chunk))}`, {
        headers,
        next: { revalidate: 1800 },
      });
      if (!res.ok) return;
      const projects = (await res.json()) as ModrinthProject[];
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
  await Promise.all(
    chunks(ids.filter((id) => /^\d+$/.test(id)).map(Number), CHUNK).map(async (modIds) => {
      const res = await fetch(`${CURSEFORGE_API}/mods`, {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json", "x-api-key": apiKey },
        body: JSON.stringify({ modIds }),
      });
      if (!res.ok) return;
      const payload = (await res.json()) as { data?: CurseForgeBatchMod[] };
      for (const mod of payload.data ?? []) {
        const versions = new Set<string>();
        for (const index of mod.latestFilesIndexes ?? []) {
          if (index.gameVersion && MC_VERSION.test(index.gameVersion)) versions.add(index.gameVersion);
        }
        for (const file of mod.latestFiles ?? []) {
          for (const version of file.gameVersions ?? []) if (MC_VERSION.test(version)) versions.add(version);
        }
        out[`curseforge:${mod.id}`] = Array.from(versions);
      }
    }),
  );
  return out;
}

/**
 * GET /api/favorites/game-versions?modrinth=a,b&curseforge=1,2
 * Devuelve las versiones de Minecraft compatibles de cada proyecto en una sola ida y vuelta,
 * sin bajar descripciones ni archivos. Las API keys nunca salen del servidor.
 */
export const GET = withApiGuard(
  {
    // Bucket propio: no compite con el resto de rutas que comparten el límite por IP.
    rateLimit: {
      windowMs: 60 * 1000,
      maxRequests: 30,
      customIdentifier: (request) => `favorite-game-versions:${getClientIp(request)}`,
    },
    querySchema,
  },
  async ({ query }) => {
    const apiKey = requireCurseForgeApiKey();
    const [modrinth, curseforge] = await Promise.all([
      query.modrinth.length ? modrinthVersions(query.modrinth).catch(() => ({})) : Promise.resolve({}),
      query.curseforge.length && apiKey ? curseForgeVersions(query.curseforge, apiKey).catch(() => ({})) : Promise.resolve({}),
    ]);
    return NextResponse.json({ versions: { ...modrinth, ...curseforge } });
  },
);

export const dynamic = "force-dynamic";
