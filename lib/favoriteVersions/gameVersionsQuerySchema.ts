import { z } from "zod";

const MAX_IDS = 200;
const MODRINTH_PROJECT_ID = /^[A-Za-z0-9](?:[A-Za-z0-9_-]{0,62}[A-Za-z0-9])?$/;
const CURSEFORGE_NUMERIC_ID = /^\d{1,10}$/;

function splitIdList(raw: string | undefined, validate: (id: string) => boolean): string[] {
  return Array.from(
    new Set((raw ?? "").split(",").map((id) => id.trim()).filter((id) => id.length > 0 && validate(id))),
  ).slice(0, MAX_IDS);
}

export const favoriteGameVersionsQuerySchema = z.object({
  modrinth: z
    .string()
    .optional()
    .transform((value) => splitIdList(value, (id) => MODRINTH_PROJECT_ID.test(id))),
  curseforge: z
    .string()
    .optional()
    .transform((value) => splitIdList(value, (id) => CURSEFORGE_NUMERIC_ID.test(id))),
});