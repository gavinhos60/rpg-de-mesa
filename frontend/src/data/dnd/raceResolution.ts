import type {
    Ability,
    CharacterFormData,
    CharacterRace,
    CharacterSubrace,
    RaceAbilityScoreChoices,
    RaceTrait,
    Skill,
} from "../../types/character";
import { getDraconicAncestryById } from "./draconicAncestry";
import { DND_RACES } from "./races";

export function getRaceById(raceId: string): CharacterRace | undefined {
    return DND_RACES.find((race) => race.id === raceId);
}

export function getSubrace(
    race: CharacterRace | undefined,
    subraceId: string
): CharacterSubrace | undefined {
    if (!race?.subraces?.length || !subraceId) return undefined;
    return race.subraces.find((subrace) => subrace.id === subraceId);
}

export function getSelectedSubrace(
    data: Pick<CharacterFormData, "raceId" | "subraceId">
): CharacterSubrace | undefined {
    return getSubrace(getRaceById(data.raceId), data.subraceId);
}

function mergeAbilityIncreases(
    ...sources: Array<Partial<Record<Ability, number>> | undefined>
): Partial<Record<Ability, number>> {
    const merged: Partial<Record<Ability, number>> = {};

    for (const source of sources) {
        if (!source) continue;
        for (const [ability, bonus] of Object.entries(source)) {
            if (!bonus) continue;
            const key = ability as Ability;
            merged[key] = (merged[key] ?? 0) + bonus;
        }
    }

    return merged;
}

export function raceAbilityChoicesAreFlex(
    choices: RaceAbilityScoreChoices | undefined
): boolean {
    return choices?.flex === "two-plus-one-or-three";
}

export function getRaceAbilityChoicePattern(
    data: Pick<CharacterFormData, "raceChoices">
): "two-plus-one" | "three-plus-one" | undefined {
    const raw = data.raceChoices?.abilityScoreIncreasePattern?.[0];
    if (raw === "two-plus-one" || raw === "three-plus-one") {
        return raw;
    }
    return undefined;
}

/** Quantidade de atributos que o jogador deve escolher (padrão raciais flexíveis). */
export function getResolvedAbilityChoicePickCount(
    choices: RaceAbilityScoreChoices | undefined,
    pattern: "two-plus-one" | "three-plus-one" | undefined
): number {
    if (!choices) return 0;
    if (raceAbilityChoicesAreFlex(choices)) {
        if (pattern === "three-plus-one") return 3;
        if (pattern === "two-plus-one") return 2;
        return 0;
    }
    return choices.count;
}

/** Bônus de um atributo vindos das escolhas raciais (uniforme ou flexível). */
export function getRaceAbilityChoiceBonusForAbility(
    ability: Ability,
    data: Pick<CharacterFormData, "raceId" | "subraceId" | "raceChoices">
): number {
    const abilityScoreChoices = getResolvedAbilityScoreChoices(data);
    if (!abilityScoreChoices) return 0;

    const picked = data.raceChoices?.abilityScoreIncrease ?? [];

    if (raceAbilityChoicesAreFlex(abilityScoreChoices)) {
        const pattern = getRaceAbilityChoicePattern(data);
        if (pattern === "two-plus-one") {
            if (picked[0] === ability) return 2;
            if (picked[1] === ability) return 1;
            return 0;
        }
        if (pattern === "three-plus-one") {
            return picked.slice(0, 3).includes(ability) ? 1 : 0;
        }
        return 0;
    }

    if (
        picked.includes(ability) &&
        abilityScoreChoices.abilities.includes(ability)
    ) {
        return abilityScoreChoices.amount;
    }
    return 0;
}

export function applyRaceAbilityChoiceBonuses(
    bonuses: Record<Ability, number>,
    data: Pick<CharacterFormData, "raceId" | "subraceId" | "raceChoices">
): void {
    const abilityScoreChoices = getResolvedAbilityScoreChoices(data);
    if (!abilityScoreChoices) return;

    for (const ability of Object.keys(bonuses) as Ability[]) {
        bonuses[ability] += getRaceAbilityChoiceBonusForAbility(ability, data);
    }
}

/** Bônus raciais fixos (raça base + subraça). */
export function getResolvedAbilityScoreIncrease(
    data: Pick<CharacterFormData, "raceId" | "subraceId">
): Partial<Record<Ability, number>> {
    const race = getRaceById(data.raceId);
    const subrace = getSubrace(race, data.subraceId);
    const subraceChoices = subrace?.abilityScoreChoices;
    const skipRaceFixed = raceAbilityChoicesAreFlex(subraceChoices);
    return mergeAbilityIncreases(
        skipRaceFixed ? undefined : race?.abilityScoreIncrease,
        subrace?.abilityScoreIncrease
    );
}

/** Escolhas de atributo: preferência da subraça, senão da raça. */
export function getResolvedAbilityScoreChoices(
    data: Pick<CharacterFormData, "raceId" | "subraceId">
): CharacterRace["abilityScoreChoices"] | undefined {
    const race = getRaceById(data.raceId);
    const subrace = getSubrace(race, data.subraceId);
    return subrace?.abilityScoreChoices ?? race?.abilityScoreChoices;
}

export function getResolvedRaceTraits(
    data: Pick<CharacterFormData, "raceId" | "subraceId">
): RaceTrait[] {
    const race = getRaceById(data.raceId);
    const subrace = getSubrace(race, data.subraceId);
    return [...(race?.traits ?? []), ...(subrace?.traits ?? [])];
}

export function getResolvedSkillProficiencies(
    data: Pick<CharacterFormData, "raceId" | "subraceId">
): Skill[] {
    const race = getRaceById(data.raceId);
    const subrace = getSubrace(race, data.subraceId);
    return [
        ...(race?.skillProficiencies ?? []),
        ...(subrace?.skillProficiencies ?? []),
    ];
}

export function getResolvedSkillChoices(
    data: Pick<CharacterFormData, "raceId" | "subraceId">
): CharacterRace["skillChoices"] | undefined {
    const race = getRaceById(data.raceId);
    const subrace = getSubrace(race, data.subraceId);
    return subrace?.skillChoices ?? race?.skillChoices;
}

export function getRaceDisplayName(
    data: Pick<CharacterFormData, "raceId" | "subraceId">
): string {
    const race = getRaceById(data.raceId);
    if (!race) return "";
    const subrace = getSubrace(race, data.subraceId);
    if (!subrace) return race.name;
    return `${race.name} (${subrace.name})`;
}

/** Ancestralidade dracônica do draconato (subraceId) ou undefined. */
export function getDragonbornAncestry(
    data: Pick<CharacterFormData, "raceId" | "subraceId">
) {
    if (data.raceId !== "dragonborn" || !data.subraceId) return undefined;
    return getDraconicAncestryById(data.subraceId);
}

/** Deslocamento em pés: subraça sobrescreve a raça base. */
export function getResolvedSpeed(
    data: Pick<CharacterFormData, "raceId" | "subraceId">,
    fallback = 30
): number {
    const race = getRaceById(data.raceId);
    const subrace = getSubrace(race, data.subraceId);
    return subrace?.speed ?? race?.speed ?? fallback;
}
