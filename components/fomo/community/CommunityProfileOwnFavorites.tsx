"use client";

import React from "react";
import { useCommunityProfileOwnFavorites } from "@/hooks/fomo/useCommunityProfileOwnFavorites";
import { CommunityFavoriteVersionChips } from "./CommunityFavoriteVersionChips";
import { CommunityProfileFavoritesBody } from "./CommunityProfileFavoritesBody";
import { CommunityProfileFavoritesHeader } from "./CommunityProfileFavoritesHeader";

export interface ProfileFavoriteRow {
  id: string;
  mod_id?: string | null;
  platform?: string | null;
  name?: string | null;
  icon_url?: string | null;
  summary?: string | null;
}

interface CommunityProfileOwnFavoritesProps {
  privateFavorites: ProfileFavoriteRow[];
  isModern: boolean;
  textMuted: string;
  textMain: string;
  borderCls: string;
  onOpenProjectDetails?: (id: string, platform?: string) => void;
}

export function CommunityProfileOwnFavorites(props: CommunityProfileOwnFavoritesProps) {
  const { privateFavorites, isModern, textMuted, textMain, borderCls, onOpenProjectDetails } = props;
  const state = useCommunityProfileOwnFavorites(privateFavorites);

  if (state.modFavorites.length === 0) return null;

  return (
    <section id="profile-favorites">
      <CommunityProfileFavoritesHeader
        textMain={textMain}
        totalVisible={state.visibleFavorites.length}
        expanded={state.favoritesExpanded}
        onToggleExpanded={() => state.setFavoritesExpanded((prev) => !prev)}
      />
      <CommunityFavoriteVersionChips
        versionFilter={state.versionFilter}
        onVersionFilterChange={state.setVersionFilter}
        borderCls={borderCls}
        textMuted={textMuted}
      />
      <CommunityProfileFavoritesBody
        versionsLoading={state.versionsLoading}
        versionFilter={state.versionFilter}
        visibleCount={state.visibleFavorites.length}
        listFavorites={state.listFavorites}
        isModern={isModern}
        textMain={textMain}
        textMuted={textMuted}
        borderCls={borderCls}
        onOpenProjectDetails={onOpenProjectDetails}
      />
    </section>
  );
}