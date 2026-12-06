import type { Ability, CharacterFormData } from "../types/character";
import { getEffectiveAbilities } from "./statBreakdown";

const ABILITIES: Ability[] = [
  "strength",
  "dexterity",
  "constitution",
  "intelligence",
  "wisdom",
  "charisma",
];

/** Mesmo cálculo da ficha (raça + ASI + itens) — o backend usa isso nas rolagens. */
export function stampComputedAbilityScores(
  data: CharacterFormData
): CharacterFormData {
  const effective = getEffectiveAbilities(data);
  const computedAbilityScores = Object.fromEntries(
    ABILITIES.map((ability) => [ability, effective[ability]])
  ) as Record<Ability, number>;
  return { ...data, computedAbilityScores };
}