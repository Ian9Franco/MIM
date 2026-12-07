/** Max upstream API pages to scan when numeric thresholds shrink result sets (rate-limit guard). */
export const DISCOVER_THRESHOLD_MAX_UPSTREAM_PAGES = 5;

export interface DiscoverThresholdParams {
  minDownloads: number;
  maxDaysSinceUpdate: number;
}

export type DiscoverThresholdMod = {
  downloads?: number;
  dateModified?: string | null;
  dateCreated?: string | null;
  date_modified?: string | null;
  date_created?: string | null;
};

export function normalizeDiscoverThresholdValue(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return 0;
  const rounded = Math.floor(value);
  return rounded > 0 ? rounded : 0;
}

export function parseDiscoverThresholdParams(
  minDownloads: unknown,
  maxDaysSinceUpdate: unknown,
): DiscoverThresholdParams {
  return {
    minDownloads: normalizeDiscoverThresholdValue(minDownloads),
    maxDaysSinceUpdate: normalizeDiscoverThresholdValue(maxDaysSinceUpdate),
  };
}

export function discoverThresholdsActive(params: DiscoverThresholdParams): boolean {
  return params.minDownloads > 0 || params.maxDaysSinceUpdate > 0;
}

export function getModLastUpdatedMs(mod: DiscoverThresholdMod): number | null {
  const raw =
    mod.dateModified ??
    mod.date_modified ??
    mod.dateCreated ??
    mod.date_created ??
    null;
  if (!raw) return null;
  const time = new Date(raw).getTime();
  return Number.isFinite(time) ? time : null;
}

export function matchesDiscoverThresholds(
  mod: DiscoverThresholdMod,
  params: DiscoverThresholdParams,
  nowMs: number = Date.now(),
): boolean {
  if (!discoverThresholdsActive(params)) return true;

  if (params.minDownloads > 0) {
    const downloads = mod.downloads ?? 0;
    if (downloads < params.minDownloads) return false;
  }

  if (params.maxDaysSinceUpdate > 0) {
    const updatedMs = getModLastUpdatedMs(mod);
    if (updatedMs === null) return false;
    const cutoffMs = nowMs - params.maxDaysSinceUpdate * 86_400_000;
    if (updatedMs < cutoffMs) return false;
  }

  return true;
}

export function filterModsByDiscoverThresholds<T extends DiscoverThresholdMod>(
  mods: T[],
  params: DiscoverThresholdParams,
  nowMs?: number,
): T[] {
  if (!discoverThresholdsActive(params)) return mods;
  return mods.filter((mod) => matchesDiscoverThresholds(mod, params, nowMs));
}

export interface DiscoverUpstreamBatch<T> {
  mods: T[];
  hasMore: boolean;
}

export interface ThresholdPaginatedResult<T> {
  mods: T[];
  total: number;
}

/**
 * Walks sequential upstream pages, applies thresholds, and returns one UI page.
 * Total is a pragmatic lower bound when more upstream data may exist.
 */
function appendThresholdMatch<T extends DiscoverThresholdMod>(
  mod: T,
  params: DiscoverThresholdParams,
  needSkip: number,
  state: { matchedBeforePage: number; pageMods: T[]; needTake: number },
  nowMs?: number,
): void {
  if (!matchesDiscoverThresholds(mod, params, nowMs)) return;
  if (state.matchedBeforePage < needSkip) {
    state.matchedBeforePage += 1;
    return;
  }
  if (state.pageMods.length < state.needTake) {
    state.pageMods.push(mod);
  }
}

function estimateThresholdTotal(
  matchedBeforePage: number,
  pageModsLength: number,
  needTake: number,
  upstreamHasMore: boolean,
  hitUpstreamCap: boolean,
): number {
  const matchedThroughPage = matchedBeforePage + pageModsLength;
  const mightHaveMore = pageModsLength === needTake && (upstreamHasMore || hitUpstreamCap);
  return mightHaveMore ? matchedThroughPage + 1 : matchedThroughPage;
}

async function collectThresholdPageMods<T extends DiscoverThresholdMod>(
  pageSize: number,
  needSkip: number,
  params: DiscoverThresholdParams,
  fetchUpstreamPage: (upstreamPage: number) => Promise<DiscoverUpstreamBatch<T>>,
  nowMs?: number,
): Promise<{ pageMods: T[]; matchedBeforePage: number; upstreamHasMore: boolean; hitUpstreamCap: boolean }> {
  const collection = { matchedBeforePage: 0, pageMods: [] as T[], needTake: pageSize };
  let upstreamPage = 1;
  let upstreamPagesFetched = 0;
  let upstreamHasMore = true;

  while (
    collection.pageMods.length < pageSize &&
    upstreamPagesFetched < DISCOVER_THRESHOLD_MAX_UPSTREAM_PAGES
  ) {
    const batch = await fetchUpstreamPage(upstreamPage);
    upstreamPagesFetched += 1;

    for (const mod of batch.mods) {
      appendThresholdMatch(mod, params, needSkip, collection, nowMs);
    }

    upstreamHasMore = batch.hasMore;
    if (!batch.hasMore || batch.mods.length === 0) break;
    upstreamPage += 1;
  }

  const hitUpstreamCap =
    upstreamPagesFetched >= DISCOVER_THRESHOLD_MAX_UPSTREAM_PAGES && upstreamHasMore;

  return {
    pageMods: collection.pageMods,
    matchedBeforePage: collection.matchedBeforePage,
    upstreamHasMore,
    hitUpstreamCap,
  };
}

export async function paginateDiscoverWithThresholds<T extends DiscoverThresholdMod>(
  page: number,
  pageSize: number,
  params: DiscoverThresholdParams,
  fetchUpstreamPage: (upstreamPage: number) => Promise<DiscoverUpstreamBatch<T>>,
  nowMs?: number,
): Promise<ThresholdPaginatedResult<T>> {
  if (!discoverThresholdsActive(params)) {
    const batch = await fetchUpstreamPage(page);
    return {
      mods: batch.mods.slice(0, pageSize),
      total: batch.mods.length < pageSize && !batch.hasMore
        ? (page - 1) * pageSize + batch.mods.length
        : page * pageSize + (batch.hasMore ? 1 : 0),
    };
  }

  const needSkip = Math.max(0, (page - 1) * pageSize);
  const collected = await collectThresholdPageMods(
    pageSize,
    needSkip,
    params,
    fetchUpstreamPage,
    nowMs,
  );
  const total = estimateThresholdTotal(
    collected.matchedBeforePage,
    collected.pageMods.length,
    pageSize,
    collected.upstreamHasMore,
    collected.hitUpstreamCap,
  );

  return { mods: collected.pageMods, total };
}

export function paginateInMemoryWithThresholds<T extends DiscoverThresholdMod>(
  allMods: T[],
  page: number,
  pageSize: number,
  params: DiscoverThresholdParams,
  nowMs?: number,
): ThresholdPaginatedResult<T> {
  const filtered = filterModsByDiscoverThresholds(allMods, params, nowMs);
  const skip = (page - 1) * pageSize;
  return {
    mods: filtered.slice(skip, skip + pageSize),
    total: filtered.length,
  };
}