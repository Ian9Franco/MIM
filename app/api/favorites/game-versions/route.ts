import { NextResponse } from "next/server";
import { z } from "zod";
import { withApiGuard } from "@/lib/apiGuard";
import { getClientIp } from "@/lib/rateLimiter";
import { getApiKey } from "@/lib/core/settings";
import { buildHeaders } from "@/services/modrinth/CollectionService";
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
    const modrinthHeaders: Record<string, string> =
      buildHeaders() ?? { "User-Agent": "MIM-App/1.0 (contact@mim.local)" };
    const versions = await resolveFavoriteGameVersionsUpstream(query, {
      modrinthHeaders,
      curseforgeApiKey: getApiKey("curseforge") || null,
    });
    return NextResponse.json({ versions });
  },
);

export const dynamic = "force-dynamic";