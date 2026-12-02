"use client";

import { createUseFavoriteVersions } from "@/lib/favoriteVersions/useFavoriteVersions";
import { resolveFavoriteGameVersions } from "@/lib/fomo/favoriteVersions";

export const useFavoriteVersions = createUseFavoriteVersions(resolveFavoriteGameVersions);