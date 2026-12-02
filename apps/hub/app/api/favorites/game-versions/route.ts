import { withApiGuard } from "@/lib/apiGuard";
import { getClientIp } from "@/lib/rateLimiter";
import {
  favoriteGameVersionsBodySchema,
  favoriteGameVersionsQuerySchema,
} from "@/lib/favoriteVersions/gameVersionsQuerySchema";
import { hubFavoriteVersionsUpstream } from "@/lib/favoriteGameVersionsUpstream";
import { respondFavoriteGameVersions } from "@/lib/favoriteVersions/respondGameVersions";

const rateLimit = {
  windowMs: 60 * 1000,
  maxRequests: 30,
  customIdentifier: (request: Request) => `favorite-game-versions:${getClientIp(request)}`,
};

export const GET = withApiGuard({ rateLimit, querySchema: favoriteGameVersionsQuerySchema }, async ({ query }) =>
  respondFavoriteGameVersions(query, hubFavoriteVersionsUpstream()),
);

export const POST = withApiGuard({ rateLimit, bodySchema: favoriteGameVersionsBodySchema }, async ({ body }) =>
  respondFavoriteGameVersions(body, hubFavoriteVersionsUpstream()),
);

export const dynamic = "force-dynamic";