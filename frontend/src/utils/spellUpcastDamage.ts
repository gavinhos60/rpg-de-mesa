export type ParsedDie = { count: number; sides: number; mod: number };

const PT_NUMBER_WORDS: Record<string, number> = {
  um: 1,
  uma: 1,
  dois: 2,
  duas: 2,
  três: 3,
  tres: 3,
  quatro: 4,
  cinco: 5,
  seis: 6,
  sete: 7,
  oito: 8,
  nove: 9,
  dez: 10,
};

function wordToCount(raw: string): number {
  const key = raw.trim().toLowerCase();
  if (PT_NUMBER_WORDS[key] != null) return PT_NUMBER_WORDS[key];
  const n = Number(key);
  return Number.isFinite(n) && n > 0 ? n : 1;
}

function extractDiceNotations(text: string): string[] {
  return String(text).match(/\d*d\d+(?:[+-]\d+)?/gi) ?? [];
}

export function parseDieNotation(notation: string): ParsedDie | null {
  const m = notation.trim().match(/^(\d*)d(\d+)([+-]\d+)?$/i);
  if (!m) return null;
  const count = m[1] ? Number(m[1]) : 1;
  const sides = Number(m[2]);
  const mod = m[3] ? Number(m[3]) : 0;
  if (!Number.isFinite(count) || !Number.isFinite(sides) || count < 1) {
    return null;
  }
  return { count, sides, mod };
}

/** Nível citado em «acima do Nº»; senão o círculo mínimo da magia. */
export function referenceSlotFromHigherLevels(
  higherLevels: string,
  spellLevel: number
): number {
  const m = higherLevels.match(/acima\s+do\s+(\d+)\s*[ºo°]/i);
  if (m && Number.isFinite(Number(m[1]))) return Number(m[1]);
  return spellLevel;
}

export type UpcastIncrement =
  | { mode: "add"; die: ParsedDie; divisor: number; capDie?: ParsedDie }
  | { mode: "rollExtra"; die: ParsedDie; divisor: number };

/** Projéteis na descrição: «três dardos», «três raios». */
export function parseProjectileCount(spellText: string): number | null {
  const text = spellText.trim();
  const patterns = [
    /(?:você\s+)?cria\s+(um|uma|dois|duas|três|tres|quatro|cinco|seis|sete|oito|\d+)\s+(?:dardos?|raios?|feixes?)/i,
    /\b(um|uma|dois|duas|três|tres|quatro|cinco|seis|sete|oito|\d+)\s+(?:dardos?|raios?|feixes?)\b/i,
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) return wordToCount(match[1]);
  }
  return null;
}

/** Dano por projétil: «Cada dardo … 1d4 + 1» ou «três raios … sofre 2d6». */
export function parsePerProjectileDamage(spellText: string): {
  dieCount: number;
  sides: number;
  flatPer: number;
} | null {
  const text = spellText.trim();

  const each = text.match(
    /cada\s+(?:dardo|raio|feixe|míssil)[^.]{0,200}?(\d+)\s*d\s*(\d+)\s*([+-]\s*(\d+))?/i
  );
  if (each) {
    return {
      dieCount: Number(each[1]) || 1,
      sides: Number(each[2]),
      flatPer: each[4]
        ? Number(each[4])
        : each[3]
          ? Number(each[3].replace(/\s/g, ""))
          : 0,
    };
  }

  const eachTight = text.match(
    /cada\s+(?:dardo|raio|feixe)[^.]{0,200}?(\d+)d(\d+)([+-]\d+)?/i
  );
  if (eachTight) {
    const die = parseDieNotation(eachTight[0].match(/\d+d\d+(?:\+\d+)?/i)?.[0] ?? "");
    if (die) {
      return { dieCount: die.count, sides: die.sides, flatPer: die.mod };
    }
  }

  if (parseProjectileCount(text) != null) {
    const hit = text.match(/sofre\s+(\d+)\s*d\s*(\d+)|sofre\s+(\d+)d(\d+)/i);
    if (hit) {
      const dieCount = Number(hit[1] || hit[3]) || 1;
      const sides = Number(hit[2] || hit[4]);
      if (sides > 0) return { dieCount, sides, flatPer: 0 };
    }
  }

  return null;
}

/** Mais dardos/raios/feixes por círculo (Mísseis Mágicos, Raio Ardente, etc.). */
export function parseProjectileUpcast(
  higherLevels: string
): { extraPerStep: number } | null {
  const text = higherLevels.trim();
  if (!text || !/adicional/i.test(text)) return null;

  if (!/dardo|raios?|feixes?|míssil/i.test(text)) return null;

  if (
    /(?:afeta|pode afetar)\s+(?:uma\s+)?(?:criatura|fera|humanoide)/i.test(
      text
    ) &&
    !/dardo|raios?|feixe/i.test(text)
  ) {
    return null;
  }

  let extraPerStep = 1;
  const multi = text.match(
    /\b(dois|duas|três|tres|quatro|\d+)\s+(?:dardos?|raios?|feixes?|objetos?)\s+adicionais/i
  );
  if (multi) extraPerStep = wordToCount(multi[1]);

  return { extraPerStep };
}

function scaleProjectileDamage(
  spellLevel: number,
  slotLevel: number,
  higherLevels: string,
  spellText: string
): string | null {
  const projRule = parseProjectileUpcast(higherLevels);
  const baseProj = parseProjectileCount(spellText);
  const perHit = parsePerProjectileDamage(spellText);
  if (!projRule || baseProj == null || !perHit) return null;

  const ref = referenceSlotFromHigherLevels(higherLevels, spellLevel);
  let steps = Math.max(0, slotLevel - ref);
  const divisor = /cada\s+dois\s+n[ií]veis/i.test(higherLevels) ? 2 : 1;
  if (divisor > 1 && steps > 0) {
    steps = Math.floor(steps / divisor);
  }

  const totalProj = baseProj + projRule.extraPerStep * steps;
  const diceCount = perHit.dieCount * totalProj;
  let expr = `${diceCount}d${perHit.sides}`;
  const flat = perHit.flatPer * totalProj;
  if (flat !== 0) {
    expr += flat > 0 ? `+${flat}` : `${flat}`;
  }
  return combineDiceExpression(expr);
}

export function parseUpcastIncrement(
  higherLevels: string
): UpcastIncrement | null {
  const text = higherLevels.trim();
  if (!text) return null;

  const divisor = /cada\s+dois\s+n[ií]veis/i.test(text) ? 2 : 1;

  let capDie: ParsedDie | undefined;
  const capMatch = text.match(/máximo\s+(\d*d\d+)/i);
  if (capMatch) {
    capDie = parseDieNotation(capMatch[1]) ?? undefined;
  }

  const rollExtra = text.match(/role\s+(\d*d\d+)\s+adicionais/i);
  if (rollExtra) {
    const die = parseDieNotation(rollExtra[1]);
    return die ? { mode: "rollExtra", die, divisor } : null;
  }

  const patterns = [
    /ambos\s+os\s+danos\s+aumentam\s+em\s+(\d*d\d+)/i,
    /o\s+dano\s+(?:inicial|adicional|base)\s+aumenta\s+em\s+(\d*d\d+)/i,
    /danos?\s+(?:de\s+[^,]+?\s+)?aumentam\s+em\s+(\d*d\d+)/i,
    /dano\s+(?:de\s+[^,]+?\s+e\s+de\s+[^,]+?\s+)?aumenta\s+em\s+(\d*d\d+)/i,
    /aumenta(?:m)?\s+em\s+(\d*d\d+)/i,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (!match) continue;
    const die = parseDieNotation(match[1]);
    if (!die) continue;
    return { mode: "add", die, divisor, capDie };
  }

  return null;
}

/** Agrupa 8d6+2d6 → 10d6; preserva modificadores fixos no fim. */
export function combineDiceExpression(expression: string): string {
  const notations = extractDiceNotations(expression);
  if (!notations.length) return expression;

  const trailing = expression.replace(/\d*d\d+(?:[+-]\d+)?/gi, " ");
  let flat = 0;
  for (const bit of trailing.matchAll(/[+-]\d+/g)) {
    flat += Number(bit[0].replace(/\s/g, ""));
  }

  const bySides = new Map<number, number>();
  for (const chunk of notations) {
    const die = parseDieNotation(chunk);
    if (!die) continue;
    bySides.set(die.sides, (bySides.get(die.sides) ?? 0) + die.count);
    flat += die.mod;
  }

  if (bySides.size === 0) return expression;

  const diceParts = [...bySides.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([sides, count]) => `${count}d${sides}`);

  const flatText =
    flat > 0 ? `+${flat}` : flat < 0 ? `${flat}` : "";

  if (diceParts.length === 1) return `${diceParts[0]}${flatText}`;
  return `${diceParts.join("+")}${flatText}`;
}

function applyCap(
  expression: string,
  capDie: ParsedDie | undefined
): string {
  if (!capDie) return expression;
  const notations = extractDiceNotations(expression);
  if (!notations.length) return expression;

  const bySides = new Map<number, number>();
  let flat = 0;
  const trailing = expression.replace(/\d*d\d+(?:[+-]\d+)?/gi, " ");
  for (const bit of trailing.matchAll(/[+-]\d+/g)) {
    flat += Number(bit[0].replace(/\s/g, ""));
  }
  for (const chunk of notations) {
    const die = parseDieNotation(chunk);
    if (!die) continue;
    let count = die.count;
    if (die.sides === capDie.sides) {
      count = Math.min(count, capDie.count);
    }
    bySides.set(die.sides, (bySides.get(die.sides) ?? 0) + count);
    flat += die.mod;
  }
  const diceParts = [...bySides.entries()].map(([s, c]) => `${c}d${s}`);
  const flatText =
    flat > 0 ? `+${flat}` : flat < 0 ? `${flat}` : "";
  return diceParts.length === 1
    ? `${diceParts[0]}${flatText}`
    : `${diceParts.join("+")}${flatText}`;
}

function addIncrementToBase(
  baseDamage: string,
  steps: number,
  increment: ParsedDie,
  applyToAllDice: boolean
): string {
  if (steps <= 0) return baseDamage;

  const extraCount = increment.count * steps;
  if (extraCount <= 0) return baseDamage;

  const baseTerms = extractDiceNotations(baseDamage);
  if (!baseTerms.length) {
    return combineDiceExpression(`${baseDamage}+${extraCount}d${increment.sides}`);
  }

  if (applyToAllDice) {
    const suffix = baseTerms
      .map(() => `+${extraCount}d${increment.sides}`)
      .join("");
    return combineDiceExpression(`${baseDamage}${suffix}`);
  }

  const primary = parseDieNotation(baseTerms[0]);
  if (
    primary &&
    primary.sides === increment.sides &&
    baseTerms.length === 1
  ) {
    return combineDiceExpression(
      `${primary.count + extraCount}d${primary.sides}`
    );
  }

  return combineDiceExpression(
    `${baseDamage}+${extraCount}d${increment.sides}`
  );
}

export function scaleSpellDamageForSlot(
  baseDamage: string | null,
  spellLevel: number,
  slotLevel: number,
  higherLevels?: string,
  spellText?: string
): string | null {
  if (spellLevel < 1) return baseDamage;

  const hl = higherLevels?.trim();
  if (hl && spellText?.trim()) {
    const projectileDamage = scaleProjectileDamage(
      spellLevel,
      slotLevel,
      hl,
      spellText
    );
    if (projectileDamage) return projectileDamage;
  }

  if (!baseDamage?.trim() || !hl) {
    return baseDamage;
  }

  const ref = referenceSlotFromHigherLevels(hl, spellLevel);
  if (slotLevel <= ref) return baseDamage;

  let steps = slotLevel - ref;
  const rule = parseUpcastIncrement(hl);
  if (!rule || steps <= 0) return baseDamage;

  if (rule.divisor > 1) {
    steps = Math.floor(steps / rule.divisor);
  }
  if (steps <= 0) return baseDamage;

  let scaled: string;
  if (rule.mode === "rollExtra") {
    const extra = rule.die.count * steps;
    scaled = combineDiceExpression(
      `${baseDamage}+${extra}d${rule.die.sides}`
    );
  } else {
    const ambos = /ambos\s+os\s+danos/i.test(hl);
    scaled = addIncrementToBase(
      baseDamage,
      steps,
      rule.die,
      ambos && extractDiceNotations(baseDamage).length > 1
    );
  }

  return applyCap(scaled, rule.mode === "add" ? rule.capDie : undefined);
}