import { NextResponse } from "next/server";
import { z } from "zod";
import { withApiGuard } from "@/lib/apiGuard";
import { getClientIp } from "@/lib/rateLimiter";
import { requireCurseForgeApiKey } from "@/lib/curseforgeApiKey";
import { resolveFavoriteGameVersionsUpstream } from "@/lib/favoriteVersions/serverGameVersions";

const MAX_IDS = 200;

const idList = z
  .string()
  .optional()
  .transform((value) =>
    Array.from(new Set((value ?? "").split(",").map((id) => id.trim()).filter(Boolean))).slice(0, MAX_IDS),
  );

const querySchema = z.object({ modrinth: idList, curseforge: idList });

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
    const modrinthHeaders: Record<string, string> = { "User-Agent": "MIM-Web-App/1.0 (contact@mim.local)" };
    if (process.env.MODRINTH_API_KEY) modrinthHeaders.Authorization = process.env.MODRINTH_API_KEY;
    const versions = await resolveFavoriteGameVersionsUpstream(query, {
      modrinthHeaders,
      modrinthRequestInit: { next: { revalidate: 1800 } },
      curseforgeApiKey: requireCurseForgeApiKey(),
    });
    return NextResponse.json({ versions });
  },
);

export const dynamic = "force-dynamic";