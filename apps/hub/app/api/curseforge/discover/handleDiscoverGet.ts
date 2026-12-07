import {
  DISCOVER_THRESHOLD_MAX_UPSTREAM_PAGES,
  discoverThresholdsActive,
  paginateDiscoverWithThresholds,
  paginateInMemoryWithThresholds,
  parseDiscoverThresholdParams,
} from "@/lib/discover/discoverThresholds";
import { PROJECT_TYPE_TO_CLASS_ID, LOADER_TO_CF_ID, SORT_TO_CF_FIELD, CF_CATEGORY_MAPS } from "./CurseForgeMapper";

const CURSEFORGE_API = "https://api.curseforge.com/v1";

const CLASS_ID_TO_PROJECT_TYPE: Record<number, string> = {
  6: "mod",
  4471: "modpack",
  12: "resourcepack",
  6552: "shader",
  6945: "datapack",
};

interface CurseForgeRawMod {
  id: number;
  classId: number;
  name: string;
  summary?: string;
  downloadCount: number;
  dateModified?: string;
  dateCreated?: string;
  dateReleased?: string;
  logo?: { thumbnailUrl?: string; url?: string };
  authors?: Array<{ name: string }>;
  links?: { websiteUrl?: string };
  categories?: Array<{ name: string }>;
  latestFilesIndexes?: Array<{ gameVersion: string }>;
}

interface CurseForgeSearchResponse {
  data?: CurseForgeRawMod[];
  pagination?: { totalCount: number };
}

export interface CurseForgeDiscoverQuery {
  loader: string;
  page: number;
  pageSize: number;
  projectType: string;
  q: string;
  gameVersions?: string;
  gameVersion: string;
  categories?: string;
  category: string;
  sort: string;
  minDownloads: number;
  maxDaysSinceUpdate: number;
}

function parseJsonArray(value: string | undefined): string[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string" && Boolean(item.trim()))
      : [];
  } catch {
    return [];
  }
}

function parseLoaderFilter(value: string): string[] {
  if (!value || value === "any" || value === "all" || value === "unknown") return [];
  return value.split(",").map((item) => item.trim()).filter(Boolean);
}

function mapCfMod(m: CurseForgeRawMod, projectType: string) {
  return {
    projectId: m.id.toString(),
    title: m.name,
    description: m.summary || "",
    iconUrl: m.logo?.thumbnailUrl || m.logo?.url || null,
    author: m.authors?.[0]?.name || "Desconocido",
    downloads: m.downloadCount,
    dateModified: m.dateModified || m.dateCreated || m.dateReleased || "",
    url: m.links?.websiteUrl || "",
    categories: m.categories?.map((c) => c.name) || [],
    latestVersion: m.latestFilesIndexes?.[0]?.gameVersion || null,
    projectType: CLASS_ID_TO_PROJECT_TYPE[m.classId] || projectType,
    _source: "curseforge" as const,
  };
}

export async function handleCurseForgeDiscover(query: CurseForgeDiscoverQuery, apiKey: string) {
  const thresholdParams = parseDiscoverThresholdParams(query.minDownloads, query.maxDaysSinceUpdate);
  const parsedGameVersions = parseJsonArray(query.gameVersions);
  const parsedCategories = parseJsonArray(query.categories);
  const selectedLoaders = parseLoaderFilter(query.loader);

  const index = (query.page - 1) * query.pageSize;
  const isAnyType = query.projectType === "any" || query.projectType === "all";
  const classId = !isAnyType ? PROJECT_TYPE_TO_CLASS_ID[query.projectType] || 6 : null;
  const versionOptions = parsedGameVersions.length
    ? parsedGameVersions
    : query.gameVersion
      ? [query.gameVersion]
      : [""];
  const loaderOptions = classId === 6 && selectedLoaders.length ? selectedLoaders : [""];
  const activeCategory = parsedCategories[0] || query.category;
  const hasCombinationFilters = versionOptions.length * loaderOptions.length > 1;

  const fetchMergedRawMods = async (requestIndex: number, requestPageSize: number) => {
    const buildQuery = (gVersion: string, activeLoader: string) => {
      const qParams = new URLSearchParams({
        gameId: "432",
        sortField: String(SORT_TO_CF_FIELD[query.sort] || SORT_TO_CF_FIELD.newest || 11),
        sortOrder: "desc",
        index: requestIndex.toString(),
        pageSize: requestPageSize.toString(),
      });

      if (classId) {
        qParams.set("classId", classId.toString());
        if (classId === 6 && activeLoader) {
          const cfLoaderId = LOADER_TO_CF_ID[activeLoader];
          if (cfLoaderId) qParams.set("modLoaderType", cfLoaderId.toString());
        }
      }

      if (query.q) qParams.set("searchFilter", query.q);
      if (gVersion) qParams.set("gameVersion", gVersion);

      if (activeCategory && !isAnyType) {
        const map = CF_CATEGORY_MAPS[query.projectType] || {};
        const catId = map[activeCategory.toLowerCase()];
        if (catId) qParams.set("categoryId", catId.toString());
      }

      return qParams;
    };

    const responses: CurseForgeSearchResponse[] = await Promise.all(
      versionOptions.flatMap((v) =>
        loaderOptions.map(async (activeLoader) => {
          const qParams = buildQuery(v, activeLoader);
          const res = await fetch(`${CURSEFORGE_API}/mods/search?${qParams.toString()}`, {
            headers: { Accept: "application/json", "x-api-key": apiKey },
          });

          if (!res.ok) {
            const errText = await res.text();
            throw new Error(`CurseForge API Error: ${res.status} - ${errText}`);
          }

          return res.json() as Promise<CurseForgeSearchResponse>;
        }),
      ),
    );

    const totalFromApi = responses.reduce(
      (sum, data) => sum + (data.pagination?.totalCount || 0),
      0,
    );
    const rawMods = responses.flatMap((data) => data.data || []);
    const seen = new Set<number>();
    const uniqueMods = rawMods.filter((mod) => {
      if (seen.has(mod.id)) return false;
      seen.add(mod.id);
      return true;
    });

    const maxTotal = hasCombinationFilters ? uniqueMods.length : totalFromApi;
    const hasMore = requestIndex + uniqueMods.length < maxTotal;

    return { uniqueMods, totalFromApi, hasMore };
  };

  const jsonResponse = (mods: ReturnType<typeof mapCfMod>[], total: number) => ({
    mods,
    total,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
  });

  if (!discoverThresholdsActive(thresholdParams)) {
    const requestPageSize = hasCombinationFilters ? Math.min(50, query.page * query.pageSize) : query.pageSize;
    const requestIndex = hasCombinationFilters ? 0 : index;
    const { uniqueMods, totalFromApi } = await fetchMergedRawMods(requestIndex, requestPageSize);
    const pagedMods = hasCombinationFilters
      ? uniqueMods.slice(index, index + query.pageSize)
      : uniqueMods;
    const total = hasCombinationFilters ? uniqueMods.length : totalFromApi;
    return jsonResponse(pagedMods.map((mod) => mapCfMod(mod, query.projectType)), total);
  }

  if (hasCombinationFilters) {
    const merged: CurseForgeRawMod[] = [];
    const seen = new Set<number>();
    let hasMore = true;

    for (let round = 0; round < DISCOVER_THRESHOLD_MAX_UPSTREAM_PAGES && hasMore; round += 1) {
      const requestIndex = round * 50;
      const batch = await fetchMergedRawMods(requestIndex, 50);
      for (const mod of batch.uniqueMods) {
        if (seen.has(mod.id)) continue;
        seen.add(mod.id);
        merged.push(mod);
      }
      hasMore = batch.hasMore && batch.uniqueMods.length > 0;

      const mapped = merged.map((mod) => mapCfMod(mod, query.projectType));
      const paginated = paginateInMemoryWithThresholds(
        mapped,
        query.page,
        query.pageSize,
        thresholdParams,
      );
      if (paginated.mods.length >= query.pageSize || !hasMore) {
        return jsonResponse(paginated.mods, paginated.total);
      }
    }

    const mapped = merged.map((mod) => mapCfMod(mod, query.projectType));
    const paginated = paginateInMemoryWithThresholds(
      mapped,
      query.page,
      query.pageSize,
      thresholdParams,
    );
    return jsonResponse(paginated.mods, paginated.total);
  }

  const paginated = await paginateDiscoverWithThresholds(
    query.page,
    query.pageSize,
    thresholdParams,
    async (upstreamPage) => {
      const requestIndex = (upstreamPage - 1) * query.pageSize;
      const batch = await fetchMergedRawMods(requestIndex, query.pageSize);
      return {
        mods: batch.uniqueMods.map((mod) => mapCfMod(mod, query.projectType)),
        hasMore: batch.hasMore,
      };
    },
  );

  return jsonResponse(paginated.mods, paginated.total);
}