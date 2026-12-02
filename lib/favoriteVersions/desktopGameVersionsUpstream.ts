import { buildHeaders } from "@/services/modrinth/CollectionService";
import { getApiKey } from "@/lib/core/settings";
import type { FavoriteGameVersionsUpstreamOptions } from "./serverGameVersions";

export function desktopFavoriteVersionsUpstream(): FavoriteGameVersionsUpstreamOptions {
  return {
    modrinthHeaders: buildHeaders() ?? { "User-Agent": "MIM-App/1.0 (contact@mim.local)" },
    curseforgeApiKey: getApiKey("curseforge") || null,
  };
}