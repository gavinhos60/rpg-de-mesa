import type {
    Ability,
    CharacterFormData,
    RaceAbilityScoreChoices as RaceAbilityScoreChoicesConfig,
} from "../../types/character";
import {
    getRaceAbilityChoicePattern,
    getResolvedAbilityChoicePickCount,
    raceAbilityChoicesAreFlex,
} from "../../data/dnd/raceResolution";

const ABILITY_NAMES: Record<Ability, string> = {
    strength: "Força",
    dexterity: "Destreza",
    constitution: "Constituição",
    intelligence: "Inteligência",
    wisdom: "Sabedoria",
    charisma: "Carisma",
};

const cinzel = { fontFamily: "'Cinzel', serif" } as const;
const nested = {
    backgroundColor: "var(--color-parchment)",
    borderColor: "var(--color-border)",
} as const;

interface RaceAbilityScoreChoicesProps {
    data: CharacterFormData;
    resolvedAbilityChoices: RaceAbilityScoreChoicesConfig;
    onChange: (data: CharacterFormData) => void;
    /** Texto curto no rodapé (exemplo). */
    example?: string;
}

export function RaceAbilityScoreChoices({
    data,
    resolvedAbilityChoices,
    onChange,
    example,
}: RaceAbilityScoreChoicesProps) {
    const raceChoices = data.raceChoices ?? {};
    const selectedRaceAbilities = raceChoices.abilityScoreIncrease ?? [];
    const isFlex = raceAbilityChoicesAreFlex(resolvedAbilityChoices);
    const pattern = getRaceAbilityChoicePattern(data);
    const pickCount = getResolvedAbilityChoicePickCount(
        resolvedAbilityChoices,
        pattern
    );

    function updateRaceChoices(patch: Record<string, string[]>) {
        onChange({
            ...data,
            raceChoices: { ...raceChoices, ...patch },
        });
    }

    function updatePattern(next: "two-plus-one" | "three-plus-one") {
        updateRaceChoices({
            abilityScoreIncreasePattern: [next],
            abilityScoreIncrease: [],
        });
    }

    function updateRaceAbilityChoice(index: number, ability: string) {
        const choices = [...(raceChoices.abilityScoreIncrease ?? [])];
        choices[index] = ability;
        updateRaceChoices({ abilityScoreIncrease: choices });
    }

    function bonusLabelForIndex(index: number): string {
        if (isFlex && pattern === "two-plus-one") {
            return index === 0 ? "+2" : "+1";
        }
        if (isFlex && pattern === "three-plus-one") {
            return "+1";
        }
        return `+${resolvedAbilityChoices.amount}`;
    }

    return (
        <div className="space-y-4">
            {isFlex && (
                <div>
                    <p className="mb-3 text-sm text-[var(--color-ink-muted)]">
                        Aumente um atributo em 2 e outro em 1, ou três atributos
                        diferentes em 1 cada (máximo 20 após os bônus).
                    </p>
                    <div className="flex flex-wrap gap-3">
                        <button
                            type="button"
                            className={`border px-4 py-2 text-sm transition-colors ${
                                pattern === "two-plus-one"
                                    ? "border-[var(--color-crimson)] text-[var(--color-crimson)]"
                                    : "border-[var(--color-border)] text-[var(--color-ink-muted)]"
                            }`}
                            style={nested}
                            onClick={() => updatePattern("two-plus-one")}
                        >
                            +2 e +1
                        </button>
                        <button
                            type="button"
                            className={`border px-4 py-2 text-sm transition-colors ${
                                pattern === "three-plus-one"
                                    ? "border-[var(--color-crimson)] text-[var(--color-crimson)]"
                                    : "border-[var(--color-border)] text-[var(--color-ink-muted)]"
                            }`}
                            style={nested}
                            onClick={() => updatePattern("three-plus-one")}
                        >
                            +1 em três atributos
                        </button>
                    </div>
                </div>
            )}

            {pickCount > 0 && (
                <div className="grid gap-4 md:grid-cols-2">
                    {Array.from({ length: pickCount }).map((_, index) => {
                        const currentValue = selectedRaceAbilities[index] ?? "";
                        const bonusLabel = bonusLabelForIndex(index);

                        return (
                            <div key={index}>
                                <label
                                    className="mb-2 block text-sm text-[var(--color-ink-muted)]"
                                    style={cinzel}
                                >
                                    {isFlex && pattern === "two-plus-one"
                                        ? index === 0
                                            ? "Atributo +2"
                                            : "Atributo +1"
                                        : `Escolha ${index + 1}`}{" "}
                                    ({bonusLabel})
                                </label>

                                <select
                                    value={currentValue}
                                    onChange={(event) =>
                                        updateRaceAbilityChoice(
                                            index,
                                            event.target.value
                                        )
                                    }
                                    className="w-full border px-4 py-3 text-[var(--color-ink)] outline-none transition-colors focus:border-[var(--color-crimson)]"
                                    style={nested}
                                >
                                    <option value="">Selecione um atributo</option>

                                    {resolvedAbilityChoices.abilities.map(
                                        (ability) => {
                                            const alreadySelected =
                                                selectedRaceAbilities.some(
                                                    (selected, selectedIndex) =>
                                                        selected === ability &&
                                                        selectedIndex !== index
                                                );

                                            return (
                                                <option
                                                    key={ability}
                                                    value={ability}
                                                    disabled={alreadySelected}
                                                >
                                                    {ABILITY_NAMES[ability]}
                                                </option>
                                            );
                                        }
                                    )}
                                </select>
                            </div>
                        );
                    })}
                </div>
            )}

            {example && (
                <div
                    className="border p-3 text-sm text-[var(--color-ink-muted)]"
                    style={nested}
                >
                    <span className="text-[var(--color-ink)]" style={cinzel}>
                        Exemplo:
                    </span>{" "}
                    {example}
                </div>
            )}
        </div>
    );
}