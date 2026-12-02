export {
  FAVORITE_VERSION_OPTIONS,
  type FavoriteVersionFilter,
  type FavoriteVersionTarget,
  countFavoritesByVersion,
  favoriteVersionKey,
  getCachedFavoriteVersions,
  globalFavoriteVersionsCache,
  isResolvableFavorite,
  matchesFavoriteVersion,
  resolveFavoriteGameVersions,
} from "@/lib/favoriteVersions/core";
