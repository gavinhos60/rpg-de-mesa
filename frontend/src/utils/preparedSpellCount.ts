import { getSpell } from "../data/dnd/spells";

/** Contagem alinhada à UI (`prepared.length / limite`): magias de círculo ≥ 1. */
export function countLeveledPrepared(spellIds: string[]): number {
  return spellIds.filter((id) => (getSpell(id)?.level ?? 0) > 0).length;
}