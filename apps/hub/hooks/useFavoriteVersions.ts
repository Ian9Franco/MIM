"use client";

import { createUseFavoriteVersions } from "@/lib/favoriteVersions/useFavoriteVersions";
import { resolveFavoriteGameVersions } from "../lib/favoriteVersions";

export const useFavoriteVersions = createUseFavoriteVersions(resolveFavoriteGameVersions);