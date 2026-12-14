import type {
  Ability,
  CharacterClassSelection,
  CharacterFormData,
} from "../types/character";
import { DND_CLASSES } from "../data/dnd/classes";
import {
  emptyResourcesState,
  normalizeResourcesState,
} from "./characterResources";
import { stampComputedAbilityScores } from "./computedAbilityScores";

const DEFAULT_ABILITIES: Record<Ability, number> = {
  strength: 10,
  dexterity: 10,
  constitution: 10,
  intelligence: 10,
  wisdom: 10,
  charisma: 10,
};

/** Reconstrói `classes` quando o JSON da ficha perdeu o array (fichas antigas). */
export function inferClassesFromSummary(
  className: string,
  totalLevel: number
): CharacterClassSelection[] {
  const raw = className?.trim();
  if (!raw || totalLevel < 1) return [];

  const parts = raw.split("/").map((part) => part.trim()).filter(Boolean);
  if (parts.length === 0) return [];

  if (parts.length === 1) {
    const match = /^(.+?)(?:\s*\((.+)\))?\s*$/.exec(parts[0]);
    const baseName = (match?.[1] ?? parts[0]).trim();
    const subclassName = match?.[2]?.trim();
    const cls = DND_CLASSES.find((item) => item.name === baseName);
    if (!cls) return [];
    const subclass =
      subclassName != null && subclassName !== ""
        ? cls.subclasses.find((item) => item.name === subclassName)
        : undefined;
    return [
      {
        classId: cls.id,
        subclassId: subclass?.id ?? "",
        level: totalLevel,
      },
    ];
  }

  const perClass = Math.max(1, Math.floor(totalLevel / parts.length));
  let remainder = totalLevel - perClass * parts.length;
  const out: CharacterClassSelection[] = [];

  for (const part of parts) {
    const match = /^(.+?)(?:\s*\((.+)\))?\s*$/.exec(part);
    const baseName = (match?.[1] ?? part).trim();
    const subclassName = match?.[2]?.trim();
    const cls = DND_CLASSES.find((item) => item.name === baseName);
    if (!cls) continue;
    const subclass =
      subclassName != null && subclassName !== ""
        ? cls.subclasses.find((item) => item.name === subclassName)
        : undefined;
    const level = perClass + (remainder > 0 ? 1 : 0);
    if (remainder > 0) remainder -= 1;
    out.push({
      classId: cls.id,
      subclassId: subclass?.id ?? "",
      level,
    });
  }

  return out;
}

export function normalizeCharacterFormData(
  raw: CharacterFormData | null | undefined,
  hints?: { className?: string; level?: number }
): CharacterFormData | null {
  if (!raw || typeof raw !== "object") return null;

  let classes = Array.isArray(raw.classes) ? raw.classes : [];
  if (
    classes.length === 0 &&
    hints?.className &&
    typeof hints.level === "number" &&
    hints.level > 0
  ) {
    classes = inferClassesFromSummary(hints.className, hints.level);
  }

  const baseAbilities = {
    ...DEFAULT_ABILITIES,
    ...(raw.abilities && typeof raw.abilities === "object"
      ? raw.abilities
      : {}),
  };

  const normalized: CharacterFormData = {
    ...raw,
    name: typeof raw.name === "string" ? raw.name : "",
    classes,
    abilities: baseAbilities,
    asiSelections:
      raw.asiSelections && typeof raw.asiSelections === "object"
        ? raw.asiSelections
        : {},
    featureChoices:
      raw.featureChoices && typeof raw.featureChoices === "object"
        ? raw.featureChoices
        : {},
    talentChoices:
      raw.talentChoices && typeof raw.talentChoices === "object"
        ? raw.talentChoices
        : {},
    raceChoices:
      raw.raceChoices && typeof raw.raceChoices === "object"
        ? raw.raceChoices
        : {},
    backgroundChoices:
      raw.backgroundChoices && typeof raw.backgroundChoices === "object"
        ? raw.backgroundChoices
        : { skills: [], tools: [], languages: [] },
    skills:
      raw.skills && typeof raw.skills === "object" ? raw.skills : ({} as CharacterFormData["skills"]),
    spells:
      raw.spells && typeof raw.spells === "object"
        ? raw.spells
        : {
            byClass: {},
            byFeat: {},
            talent: { cantrips: [], spells: [] },
          },
    resources: raw.resources
      ? normalizeResourcesState(raw.resources)
      : emptyResourcesState(),
    portraitGallery: normalizePortraitGallery(raw.portraitGallery),
  };
  return stampComputedAbilityScores(normalized);
}

export function normalizePortraitGallery(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    .slice(0, 2);
}