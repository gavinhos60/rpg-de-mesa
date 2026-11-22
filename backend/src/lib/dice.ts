export type DiceRollResult = {
  formula: string;
  rolls: number[];
  modifier: number;
  total: number;
  publicText: string;
  /** Face natural do d20 usada no resultado (vantagem = maior). */
  natural?: number;
};

/** Parses notations like 1d20, 2d6+3, /R 1D20-1, d20+5 */
export function parseDiceNotation(raw: string): {
  count: number;
  sides: number;
  modifier: number;
  formula: string;
} | null {
  const cleaned = raw
    .trim()
    .replace(/^\/r\s+/i, "")
    .replace(/\s+/g, "")
    .toLowerCase();

  const match = cleaned.match(/^(\d*)d(\d+)([+-]\d+)?$/i);
  if (!match) return null;

  const count = match[1] ? Number(match[1]) : 1;
  const sides = Number(match[2]);
  const modifier = match[3] ? Number(match[3]) : 0;

  if (
    !Number.isFinite(count) ||
    !Number.isFinite(sides) ||
    count < 1 ||
    count > 100 ||
    sides < 2 ||
    sides > 1000
  ) {
    return null;
  }

  const formula =
    `${count}d${sides}` +
    (modifier > 0 ? `+${modifier}` : modifier < 0 ? `${modifier}` : "");

  return { count, sides, modifier, formula };
}

export function rollDice(notation: string): DiceRollResult | null {
  const parsed = parseDiceNotation(notation);
  if (!parsed) return null;

  const rolls: number[] = [];
  for (let i = 0; i < parsed.count; i++) {
    rolls.push(1 + Math.floor(Math.random() * parsed.sides));
  }
  const sum = rolls.reduce((a, b) => a + b, 0);
  const total = sum + parsed.modifier;
  const modText =
    parsed.modifier > 0
      ? ` + ${parsed.modifier}`
      : parsed.modifier < 0
        ? ` - ${Math.abs(parsed.modifier)}`
        : "";
  const rollsText =
    rolls.length === 1 ? String(rolls[0]) : `[${rolls.join(", ")}]`;

  return {
    formula: parsed.formula,
    rolls,
    modifier: parsed.modifier,
    total,
    publicText: `${parsed.formula}: ${rollsText}${modText} = ${total}`,
  };
}

export function rollD20WithModifier(
  modifier: number,
  options?: { advantage?: boolean }
): DiceRollResult {
  const first = 1 + Math.floor(Math.random() * 20);
  const advantage = Boolean(options?.advantage);

  let rolls = [first];
  let picked = first;
  let formula = `1d20${modifier >= 0 ? `+${modifier}` : `${modifier}`}`;

  if (advantage) {
    const second = 1 + Math.floor(Math.random() * 20);
    rolls = [first, second];
    picked = Math.max(first, second);
    formula = `2d20kh1${modifier >= 0 ? `+${modifier}` : `${modifier}`}`;
  }

  const total = picked + modifier;
  const modText =
    modifier > 0
      ? ` + ${modifier}`
      : modifier < 0
        ? ` - ${Math.abs(modifier)}`
        : "";

  const publicText = advantage
    ? `vantagem [${rolls.join(", ")}] → ${picked}${modText} = ${total}`
    : `1d20: ${picked}${modText} = ${total}`;

  return {
    formula,
    rolls,
    modifier,
    total,
    publicText,
    natural: picked,
  };
}

function stripRollCommand(raw: string): string {
  return String(raw)
    .trim()
    .replace(/^\/(?:r|roll)\s+/i, "")
    .replace(/\s+/g, "");
}

/** Extrai notações «XdY» sem engolir o bônus flat seguinte (ex.: 3d6+6 → 3d6 e +6). */
function extractDiceTerms(cleaned: string): string[] {
  return [...cleaned.matchAll(/\d*d\d+/gi)].map((match) => match[0]);
}

function sumFlatModifiers(outsideDice: string): number {
  let flat = 0;
  for (const match of outsideDice.matchAll(/[+-]\d+/g)) {
    flat += Number(match[0].replace(/\s/g, ""));
  }
  return flat;
}

function rollChatDiceExpression(raw: string): {
  parts: DiceRollResult[];
  total: number;
  publicText: string;
} | null {
  const cleaned = stripRollCommand(raw);
  const diceTerms = extractDiceTerms(cleaned);
  if (!diceTerms.length) return null;

  const parts: DiceRollResult[] = [];
  let flat = 0;

  if (diceTerms.length === 1) {
    const rolled = rollDice(cleaned);
    if (!rolled) return null;
    parts.push(rolled);
  } else {
    const withoutDice = cleaned.replace(/\d*d\d+/gi, " ");
    flat = sumFlatModifiers(withoutDice);
    for (const term of diceTerms) {
      const rolled = rollDice(term);
      if (rolled) parts.push(rolled);
    }
    if (!parts.length) return null;
  }

  const diceTotal = parts.reduce((sum, part) => sum + part.total, 0);
  const total = diceTerms.length === 1 ? diceTotal : diceTotal + flat;
  const flatText =
    flat > 0 ? ` + ${flat}` : flat < 0 ? ` - ${Math.abs(flat)}` : "";
  const publicText =
    diceTerms.length === 1
      ? parts[0].publicText
      : `${parts.map((p) => p.publicText).join(" | ")}${flatText} → total ${total}`;

  return { parts, total, publicText };
}

/** Rola expressões compostas como "2d6+5 + 1d12 + 10" ou "/r 1d8+3d6+10". */
export function rollCompoundDice(raw: string): {
  parts: DiceRollResult[];
  total: number;
  publicText: string;
} | null {
  return rollChatDiceExpression(raw);
}

/** Atalho de chat: tenta notação simples ou composta. */
export function rollChatDice(raw: string): DiceRollResult | null {
  const compound = rollChatDiceExpression(raw);
  if (!compound) return rollDice(raw);
  const formula = stripRollCommand(raw);
  return {
    formula,
    rolls: compound.parts.flatMap((p) => p.rolls),
    modifier: compound.total - compound.parts.reduce((s, p) => s + p.total, 0),
    total: compound.total,
    publicText: compound.publicText,
  };
}

/** Acerto crítico: d20 natural 20 (em vantagem, o dado mantido). */
export function isCriticalHit(result: {
  natural?: number;
  rolls: number[];
  formula?: string;
}): boolean {
  if (typeof result.natural === "number") return result.natural === 20;
  if (!result.rolls.length) return false;
  if (result.rolls.length >= 2 || /kh1|2d20/i.test(result.formula || "")) {
    return Math.max(...result.rolls) === 20;
  }
  return result.rolls[0] === 20;
}

/** Dano em crítico: total × 2 (modificadores inclusos). */
export function applyCriticalDamage(damage: {
  parts: DiceRollResult[];
  total: number;
  publicText: string;
}): {
  parts: DiceRollResult[];
  total: number;
  publicText: string;
  formula: string;
  rolls: number[];
  modifier: number;
} {
  const total = damage.total * 2;
  return {
    parts: damage.parts,
    total,
    publicText: `${damage.publicText} → crítico ×2 = ${total}`,
    formula: damage.parts.map((p) => p.formula).join("+"),
    rolls: damage.parts.flatMap((p) => p.rolls),
    modifier: damage.parts.reduce((s, p) => s + p.modifier, 0),
  };
}
