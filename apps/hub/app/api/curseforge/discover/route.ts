import { NextResponse } from "next/server";
import { z } from "zod";
import { withApiGuard } from "@/lib/apiGuard";
import { requireCurseForgeApiKey } from "@/lib/curseforgeApiKey";
import { handleCurseForgeDiscover } from "./handleDiscoverGet";

const querySchema = z.object({
  loader: z.string().trim().max(100).optional().default("any"),
  page: z.coerce.number().int().min(1).max(500).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(50).optional().default(15),
  projectType: z.string().trim().max(50).optional().default("mod"),
  q: z.string().trim().max(100).optional().default(""),
  gameVersions: z.string().trim().optional(),
  gameVersion: z.string().trim().optional().default(""),
  categories: z.string().trim().optional(),
  category: z.string().trim().optional().default(""),
  sort: z.string().trim().max(30).optional().default("newest"),
  minDownloads: z.coerce.number().int().min(0).optional().default(0),
  maxDaysSinceUpdate: z.coerce.number().int().min(0).optional().default(0),
});

export const GET = withApiGuard(
  {
    rateLimit: { windowMs: 60 * 1000, maxRequests: 60 },
    querySchema,
  },
  async ({ query }) => {
    const apiKey = requireCurseForgeApiKey();
    if (!apiKey) {
      return NextResponse.json(
        { error: "CURSEFORGE_API_KEY no está configurada en las variables de entorno de Vercel / .env.local" },
        { status: 503 },
      );
    }

    try {
      const payload = await handleCurseForgeDiscover(query, apiKey);
      return NextResponse.json(payload);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "CurseForge API Error";
      return NextResponse.json({ error: message }, { status: 502 });
    }
  },
);