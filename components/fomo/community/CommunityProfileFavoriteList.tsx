"use client";

import React from "react";
import { Heart } from "lucide-react";
import type { ProfileFavoriteRow } from "./CommunityProfileOwnFavorites";

interface CommunityProfileFavoriteListProps {
  favorites: ProfileFavoriteRow[];
  isModern: boolean;
  textMain: string;
  textMuted: string;
  borderCls: string;
  onOpenProjectDetails?: (id: string, platform?: string) => void;
}

export function CommunityProfileFavoriteList({
  favorites,
  isModern,
  textMain,
  textMuted,
  borderCls,
  onOpenProjectDetails,
}: CommunityProfileFavoriteListProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
      {favorites.map((fav) => (
        <button
          key={fav.id}
          type="button"
          onClick={() => onOpenProjectDetails?.(String(fav.mod_id ?? ""), fav.platform ?? undefined)}
          className={`flex items-center gap-3 rounded-2xl border p-3 text-left ${borderCls} ${isModern ? "bg-card" : "bg-white/3"}`}
        >
          <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-white/5">
            {fav.icon_url ? (
              // eslint-disable-next-line @next/next/no-img-element -- icon URLs externas en FOMO
              <img src={fav.icon_url} alt="" className="h-full w-full object-cover" />
            ) : (
              <Heart className="h-4 w-4 m-auto opacity-30" />
            )}
          </div>
          <div className="min-w-0">
            <p className={`truncate text-[11px] font-bold ${textMain}`}>{fav.name}</p>
            <p className={`text-[8px] capitalize ${textMuted}`}>{fav.platform}</p>
          </div>
        </button>
      ))}
    </div>
  );
}