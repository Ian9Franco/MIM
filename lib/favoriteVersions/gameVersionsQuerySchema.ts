import { z } from "zod";

const MAX_IDS = 200;
export const MODRINTH_PROJECT_ID = /^[A-Za-z0-9](?:[A-Za-z0-9_-]{0,62}[A-Za-z0-9])?$/;
export const CURSEFORGE_NUMERIC_ID = /^\d{1,10}$/;

export function isAllowedModrinthProjectId(id: string): boolean {
  return MODRINTH_PROJECT_ID.test(id);
}

export function isAllowedCurseForgeProjectId(id: string): boolean {
  return CURSEFORGE_NUMERIC_ID.test(id);
}

function splitIdList(raw: string | undefined, validate: (id: string) => boolean): string[] {
  return Array.from(
    new Set((raw ?? "").split(",").map((id) => id.trim()).filter((id) => id.length > 0 && validate(id))),
  ).slice(0, MAX_IDS);
}

export const favoriteGameVersionsQuerySchema = z.object({
  modrinth: z
    .string()
    .optional()
    .transform((value) => splitIdList(value, isAllowedModrinthProjectId)),
  curseforge: z
    .string()
    .optional()
    .transform((value) => splitIdList(value, isAllowedCurseForgeProjectId)),
});

const idArray = (validate: (id: string) => boolean) =>
  z
    .array(z.string().trim().min(1))
    .max(MAX_IDS)
    .transform((ids) => Array.from(new Set(ids.filter(validate))));

/** Cuerpo POST: ids ya validados (sin concatenar query strings en el cliente). */
export const favoriteGameVersionsBodySchema = z.object({
  modrinth: idArray(isAllowedModrinthProjectId).default([]),
  curseforge: idArray(isAllowedCurseForgeProjectId).default([]),
});