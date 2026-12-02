import { requireCurseForgeApiKey } from "@/lib/curseforgeApiKey";
import type { FavoriteGameVersionsUpstreamOptions } from "@/lib/favoriteVersions/serverGameVersions";

export function hubFavoriteVersionsUpstream(): FavoriteGameVersionsUpstreamOptions {
  const modrinthHeaders: Record<string, string> = { "User-Agent": "MIM-Web-App/1.0 (contact@mim.local)" };
  const modrinthKey = process.env.MODRINTH_API_KEY?.trim();
  if (modrinthKey) modrinthHeaders.Authorization = modrinthKey;
  return {
    modrinthHeaders,
    modrinthRequestInit: { next: { revalidate: 1800 } },
    curseforgeApiKey: requireCurseForgeApiKey(),
  };
}