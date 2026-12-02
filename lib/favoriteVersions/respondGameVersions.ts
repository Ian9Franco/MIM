import { NextResponse } from "next/server";
import {
  resolveFavoriteGameVersionsUpstream,
  type FavoriteGameVersionsQuery,
  type FavoriteGameVersionsUpstreamOptions,
} from "./serverGameVersions";

export async function respondFavoriteGameVersions(
  query: FavoriteGameVersionsQuery,
  options: FavoriteGameVersionsUpstreamOptions,
) {
  const versions = await resolveFavoriteGameVersionsUpstream(query, options);
  return NextResponse.json({ versions });
}