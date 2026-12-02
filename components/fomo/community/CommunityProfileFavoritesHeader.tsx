"use client";

import React from "react";

interface CommunityProfileFavoritesHeaderProps {
  textMain: string;
  totalVisible: number;
  expanded: boolean;
  onToggleExpanded: () => void;
}

export function CommunityProfileFavoritesHeader({
  textMain,
  totalVisible,
  expanded,
  onToggleExpanded,
}: CommunityProfileFavoritesHeaderProps) {
  return (
    <div className="flex items-end justify-between mb-2">
      <h3 className={`text-xs font-black ${textMain}`}>Favoritos</h3>
      {totalVisible > 4 && (
        <button type="button" onClick={onToggleExpanded} className="text-[9px] font-bold text-primary">
          {expanded ? "Ver menos" : `Ver todos (${totalVisible})`}
        </button>
      )}
    </div>
  );
}