import { NextResponse } from "next/server";
import { withApiGuard } from "@/lib/apiGuard";
import { getClientIp } from "@/lib/rateLimiter";
import { favoriteGameVersionsQuerySchema } from "@/lib/favoriteVersions/gameVersionsQuerySchema";
import { hubFavoriteVersionsUpstream } from "@/lib/favoriteGameVersionsUpstream";
import { resolveFavoriteGameVersionsUpstream } from "@/lib/favoriteVersions/serverGameVersions";

const querySchema = favoriteGameVersionsQuerySchema;

/**
 * GET /api/favorites/game-versions?modrinth=a,b&curseforge=1,2
 */
export const GET = withApiGuard(
  {
    rateLimit: {
      windowMs: 60 * 1000,
      maxRequests: 30,
      customIdentifier: (request) => `favorite-game-versions:${getClientIp(request)}`,
    },
    querySchema,
  },
  async ({ query }) => {
    const versions = await resolveFavoriteGameVersionsUpstream(query, hubFavoriteVersionsUpstream());
    return NextResponse.json({ versions });
  },
);

export const dynamic = "force-dynamic";