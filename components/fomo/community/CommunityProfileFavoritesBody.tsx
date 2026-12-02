"use client";

import React from "react";
import type { FavoriteVersionFilter } from "@/lib/fomo/favoriteVersions";
import type { ProfileFavoriteRow } from "./CommunityProfileOwnFavorites";
import { CommunityProfileFavoriteList } from "./CommunityProfileFavoriteList";

interface CommunityProfileFavoritesBodyProps {
  versionsLoading: boolean;
  versionFilter: FavoriteVersionFilter;
  visibleCount: number;
  listFavorites: ProfileFavoriteRow[];
  isModern: boolean;
  textMain: string;
  textMuted: string;
  borderCls: string;
  onOpenProjectDetails?: (id: string, platform?: string) => void;
}

export function CommunityProfileFavoritesBody({
  versionsLoading,
  versionFilter,
  visibleCount,
  listFavorites,
  isModern,
  textMain,
  textMuted,
  borderCls,
  onOpenProjectDetails,
}: CommunityProfileFavoritesBodyProps) {
  if (versionsLoading) {
    return <p className={`py-4 text-center text-[10px] ${textMuted}`}>Resolviendo versiones compatibles...</p>;
  }
  if (visibleCount === 0) {
    return (
      <p className={`py-4 text-center text-[10px] ${textMuted}`}>
        Ningún favorito es compatible con {versionFilter}.
      </p>
    );
  }
  return (
    <CommunityProfileFavoriteList
      favorites={listFavorites}
      isModern={isModern}
      textMain={textMain}
      textMuted={textMuted}
      borderCls={borderCls}
      onOpenProjectDetails={onOpenProjectDetails}
    />
  );
}