import { withApiGuard } from "@/lib/apiGuard";
import { getClientIp } from "@/lib/rateLimiter";
import {
  favoriteGameVersionsBodySchema,
  favoriteGameVersionsQuerySchema,
} from "@/lib/favoriteVersions/gameVersionsQuerySchema";
import { desktopFavoriteVersionsUpstream } from "@/lib/favoriteVersions/desktopGameVersionsUpstream";
import { respondFavoriteGameVersions } from "@/lib/favoriteVersions/respondGameVersions";

const rateLimit = {
  windowMs: 60 * 1000,
  maxRequests: 30,
  customIdentifier: (request: Request) => `favorite-game-versions:${getClientIp(request)}`,
};

/**
 * GET /api/favorites/game-versions?modrinth=a,b&curseforge=1,2
 * POST /api/favorites/game-versions  { "modrinth": ["..."], "curseforge": ["123"] }
 */
export const GET = withApiGuard({ rateLimit, querySchema: favoriteGameVersionsQuerySchema }, async ({ query }) =>
  respondFavoriteGameVersions(query, desktopFavoriteVersionsUpstream()),
);

export const POST = withApiGuard({ rateLimit, bodySchema: favoriteGameVersionsBodySchema }, async ({ body }) =>
  respondFavoriteGameVersions(body, desktopFavoriteVersionsUpstream()),
);

export const dynamic = "force-dynamic";