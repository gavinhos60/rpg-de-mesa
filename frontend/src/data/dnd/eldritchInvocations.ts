import type { CharacterFormData } from "../../types/character";

export const WARLOCK_INVOCATIONS_KEY = "warlock:eldritch-invocations";
export const WARLOCK_PACT_BOON_KEY = "warlock:pact-boon";

export interface EldritchInvocation {
  id: string;
  name: string;
  minLevel: number;
  description: string;
  /** Truque que o bruxo precisa conhecer. */
  requiresCantrip?: string;
  /** Dádiva de pacto necessária. */
  requiresPactBoon?: PactBoonId;
  /** Exige magia Bruxaria ou outra fonte de maldição de bruxo (ex.: Lâmina Maldita). */
  requiresCurseSource?: boolean;
}

export type PactBoonId = "pact-of-the-chain" | "pact-of-the-blade" | "pact-of-the-tome";

export interface PactBoon {
  id: PactBoonId;
  name: string;
  description: string;
}

/** Número de invocações conhecidas por nível de bruxo (PHB). */
const INVOCATION_LIMIT_BY_LEVEL: readonly { minLevel: number; count: number }[] = [
  { minLevel: 18, count: 8 },
  { minLevel: 15, count: 7 },
  { minLevel: 12, count: 6 },
  { minLevel: 9, count: 5 },
  { minLevel: 7, count: 4 },
  { minLevel: 5, count: 3 },
  { minLevel: 2, count: 2 },
];

export const PACT_BOONS: PactBoon[] = [
  {
    id: "pact-of-the-chain",
    name: "Pacto da Corrente",
    description:
      "Você aprende o truque Encontrar Familiar e pode conjurá-lo como ritual. Seu familiar é mais resistente e você pode usar sua ação para permitir que ele ataque.",
  },
  {
    id: "pact-of-the-blade",
    name: "Pacto da Lâmina",
    description:
      "Com uma ação, você pode criar uma arma de pacto em sua mão ou invocar uma arma vinculada. A arma usa Carisma para ataques e dano.",
  },
  {
    id: "pact-of-the-tome",
    name: "Pacto do Tomo",
    description:
      "Seu livro sombrio contém três truques à escolha de qualquer classe conjuradora. Eles não contam para o limite de truques do bruxo.",
  },
];

/** Invocações Místicas (PHB + opções usuais de XGE). */
export const ELDRITCH_INVOCATIONS: EldritchInvocation[] = [
  {
    id: "agonizing-blast",
    name: "Explosão Agonizante",
    minLevel: 2,
    requiresCantrip: "eldritch-blast",
    description: "Adicione seu modificador de Carisma ao dano de Explosão Mística.",
  },
  {
    id: "armor-of-shadows",
    name: "Armadura das Sombras",
    minLevel: 2,
    description: "Você pode conjurar Armadura de Mago sobre si mesmo, à vontade, sem gastar um espaço de magia.",
  },
  {
    id: "aspect-of-the-moon",
    name: "Aspecto da Lua",
    minLevel: 2,
    requiresPactBoon: "pact-of-the-tome",
    description:
      "Você não precisa dormir e não pode ser forçado a dormir. Um descanso longo exige 8 horas de atividade leve (ler o Livro das Sombras, manter vigília).",
  },
  {
    id: "ascendant-step",
    name: "Passo Ascendente",
    minLevel: 9,
    description: "Você pode conjurar Levitação sobre si mesmo, à vontade, sem gastar um espaço de magia.",
  },
  {
    id: "beast-speech",
    name: "Fala das Feras",
    minLevel: 2,
    description: "Você pode se comunicar telepaticamente com bestas a até 9 m, enquanto ambos puderem se ver.",
  },
  {
    id: "beguiling-influence",
    name: "Influência Sedutora",
    minLevel: 2,
    description: "Você ganha proficiência em Enganação e Persuasão.",
  },
  {
    id: "bewitching-whispers",
    name: "Sussurros Enfeitiçantes",
    minLevel: 7,
    description: "Você pode conjurar Compulsão uma vez por descanso longo sem gastar um espaço de magia.",
  },
  {
    id: "book-of-ancient-secrets",
    name: "Livro dos Segredos Antigos",
    minLevel: 2,
    requiresPactBoon: "pact-of-the-tome",
    description:
      "Escolha dois truques e dois rituais de 1º nível de qualquer lista. Seu tomo os contém e você pode conjurar os rituais como ritual.",
  },
  {
    id: "chains-of-carceri",
    name: "Correntes de Carceri",
    minLevel: 15,
    description: "Você pode conjurar Imobilizar Pessoa uma vez por descanso longo sem gastar um espaço de magia.",
  },
  {
    id: "cloak-of-flies",
    name: "Manto de Moscas",
    minLevel: 5,
    description:
      "Como ação bônus, aura de moscas a 1,5 m: vantagem em Intimidação, desvantagem em outros testes de Carisma; criaturas que iniciam o turno na aura sofrem veneno igual ao seu Carisma (mín. 0). Uma vez por descanso curto ou longo.",
  },
  {
    id: "devils-sight",
    name: "Visão do Diabo",
    minLevel: 2,
    description: "Você enxerga normalmente na escuridão, mágica ou comum, a até 36 m.",
  },
  {
    id: "dreadful-word",
    name: "Palavra Horripilante",
    minLevel: 7,
    description: "Você pode conjurar Confusão uma vez por descanso longo sem gastar um espaço de magia.",
  },
  {
    id: "eldritch-sight",
    name: "Visão Mística",
    minLevel: 2,
    description: "Você pode conjurar Detectar Magia à vontade, sem gastar um espaço de magia.",
  },
  {
    id: "eldritch-spear",
    name: "Lança Mística",
    minLevel: 2,
    requiresCantrip: "eldritch-blast",
    description: "Quando você conjura Explosão Mística, o alcance aumenta para 90 m.",
  },
  {
    id: "eldritch-smite",
    name: "Destruição Mística",
    minLevel: 5,
    requiresPactBoon: "pact-of-the-blade",
    description:
      "Uma vez por turno, ao acertar com arma de pacto, gaste um espaço de Magia de Pacto para causar 1d8 de dano de energia extra (+1d8 por círculo do espaço) e pode derrubar alvos Enormes ou menores.",
  },
  {
    id: "eyes-of-the-rune-keeper",
    name: "Olhos do Guardião das Runas",
    minLevel: 2,
    description: "Você pode ler todas as escritas.",
  },
  {
    id: "fiendish-vigor",
    name: "Vigor Infernal",
    minLevel: 2,
    description: "Você pode conjurar Falsa Vida sobre si mesmo, à vontade, sem gastar um espaço de magia.",
  },
  {
    id: "escape-artist",
    name: "Fuga do Escapista",
    minLevel: 7,
    description:
      "Pode conjurar Movimentação Livre sobre si uma vez sem gastar espaço de magia por descanso longo.",
  },
  {
    id: "ghostly-gaze",
    name: "Olhar Fantasmagórico",
    minLevel: 7,
    description:
      "Com uma ação, veja através de objetos sólidos a até 9 m por 1 minuto (concentração), percebendo formas fantasmagóricas. Uma vez por descanso curto ou longo.",
  },
  {
    id: "gaze-of-two-minds",
    name: "Olhar de Duas Mentes",
    minLevel: 2,
    description:
      "Com uma ação, toque uma criatura amigável e perceba pelos sentidos dela até o fim do seu próximo turno.",
  },
  {
    id: "gift-of-the-ever-living-ones",
    name: "Presente dos Sempre-Vivos",
    minLevel: 2,
    requiresPactBoon: "pact-of-the-chain",
    description:
      "Sempre que recuperar PV com o familiar a até 30 m, trate os dados de cura como se tivessem rolado o valor máximo.",
  },
  {
    id: "gift-of-the-depths",
    name: "Dádiva das Profundezas",
    minLevel: 5,
    description:
      "Você respira debaixo d'água e ganha deslocamento de natação igual ao de caminhada. Pode conjurar Respirar na Água uma vez sem espaço de magia por descanso longo.",
  },
  {
    id: "grasp-of-hadar",
    name: "Aperto de Hadar",
    minLevel: 2,
    requiresCantrip: "eldritch-blast",
    description:
      "Uma vez por turno, ao acertar com Rajada Mística, puxe o alvo 3 m em linha reta em sua direção.",
  },
  {
    id: "improved-pact-weapon",
    name: "Arma de Pacto Aprimorada",
    minLevel: 2,
    requiresPactBoon: "pact-of-the-blade",
    description:
      "Sua arma de pacto serve como foco de magia, ganha +1 em ataque e dano (se ainda não for mágica com bônus) e pode ser arco curto, arco longo, besta leve ou besta pesada.",
  },
  {
    id: "lance-of-lethargy",
    name: "Lança da Letargia",
    minLevel: 2,
    requiresCantrip: "eldritch-blast",
    description:
      "Uma vez por turno, ao acertar com Rajada Mística, reduza o deslocamento do alvo em 3 m até o fim do seu próximo turno.",
  },
  {
    id: "lifedrinker",
    name: "Bebedor de Vida",
    minLevel: 12,
    requiresPactBoon: "pact-of-the-blade",
    description: "Sua arma de pacto causa +1d8 de dano necrótico, radiante ou de concussão (escolha ao ganhar).",
  },
  {
    id: "maddening-hex",
    name: "Maldição Enlouquecedora",
    minLevel: 5,
    requiresCurseSource: true,
    description:
      "Como ação bônus, cause dano psíquico ao alvo amaldiçoado (e criaturas a 1,5 m dele à sua escolha) igual ao seu modificador de Carisma (mín. 1), se puder vê-lo a até 9 m.",
  },
  {
    id: "mask-of-many-faces",
    name: "Máscara de Muitos Rostos",
    minLevel: 2,
    description: "Você pode conjurar Disfarçar-se sobre si mesmo, à vontade, sem gastar um espaço de magia.",
  },
  {
    id: "master-of-myriad-forms",
    name: "Mestre das Miríades de Formas",
    minLevel: 15,
    description: "Você pode conjurar Metamorfose sobre si mesmo, à vontade, sem gastar um espaço de magia.",
  },
  {
    id: "minions-of-chaos",
    name: "Lacaios do Caos",
    minLevel: 9,
    description: "Você pode conjurar Convocar Elemental uma vez por descanso longo sem gastar um espaço de magia.",
  },
  {
    id: "misty-visions",
    name: "Visões Nebulosas",
    minLevel: 2,
    description: "Você pode conjurar Ilusão Menor à vontade, sem gastar um espaço de magia.",
  },
  {
    id: "one-with-shadows",
    name: "Uno com as Sombras",
    minLevel: 15,
    description:
      "Quando estiver em área de penumbra ou escuridão, você pode conjurar Invisibilidade sobre si mesmo, à vontade.",
  },
  {
    id: "otherworldly-leap",
    name: "Salto de Outro Mundo",
    minLevel: 9,
    description: "Você pode conjurar Salto sobre si mesmo, à vontade, sem gastar um espaço de magia.",
  },
  {
    id: "relentless-hex",
    name: "Maldição Incansável",
    minLevel: 7,
    requiresCurseSource: true,
    description:
      "Como ação bônus, teleporte-se até 9 m para um espaço desocupado a até 1,5 m de um alvo amaldiçoado que você possa ver.",
  },
  {
    id: "repelling-blast",
    name: "Explosão Repulsiva",
    minLevel: 2,
    requiresCantrip: "eldritch-blast",
    description: "Quando você acerta com Explosão Mística, empurra o alvo 3 m para trás.",
  },
  {
    id: "sculptor-of-flesh",
    name: "Escultor de Carne",
    minLevel: 7,
    description: "Você pode conjurar Polimorfar uma vez por descanso longo sem gastar um espaço de magia.",
  },
  {
    id: "shroud-of-shadow",
    name: "Sudário das Sombras",
    minLevel: 15,
    description: "Você pode conjurar Invisibilidade sobre si mesmo à vontade, sem gastar um espaço de magia.",
  },
  {
    id: "sign-of-ill-omen",
    name: "Sinal do Mau Agouro",
    minLevel: 15,
    description: "Você pode conjurar Adivinhação uma vez por descanso longo sem gastar um espaço de magia.",
  },
  {
    id: "tomb-of-levistus",
    name: "Túmulo de Levistus",
    minLevel: 5,
    description:
      "Como reação ao sofrer dano, ganhe 10 PV temporários por nível de bruxo, fique incapacitado com deslocamento 0 e vulnerável a fogo até o fim do seu próximo turno. Uma vez por descanso curto ou longo.",
  },
  {
    id: "thief-of-five-fates",
    name: "Ladrão dos Cinco Destinos",
    minLevel: 2,
    description: "Você pode conjurar Amarrar uma vez por descanso longo sem gastar um espaço de magia.",
  },
  {
    id: "thirsting-blade",
    name: "Lâmina Sedenta",
    minLevel: 5,
    requiresPactBoon: "pact-of-the-blade",
    description: "Você pode atacar duas vezes, em vez de uma, quando usar a ação Atacar com sua arma de pacto.",
  },
  {
    id: "visions-of-distant-realms",
    name: "Visões de Reinos Distantes",
    minLevel: 15,
    description: "Você pode conjurar Olho Arcano à vontade, sem gastar um espaço de magia.",
  },
  {
    id: "voice-of-the-chain-master",
    name: "Voz do Mestre da Corrente",
    minLevel: 2,
    requiresPactBoon: "pact-of-the-chain",
    description:
      "Você pode se comunicar telepaticamente com seu familiar e perceber pelos sentidos dele a qualquer distância.",
  },
  {
    id: "whispers-of-the-grave",
    name: "Sussurros da Sepultura",
    minLevel: 9,
    description: "Você pode conjurar Falar com os Mortos à vontade, sem gastar um espaço de magia.",
  },
  {
    id: "witch-sight",
    name: "Visão de Bruxa",
    minLevel: 15,
    description: "Você pode ver a verdadeira forma de metamorfos e ilusões a até 9 m.",
  },
];

export function getEldritchInvocationLimit(warlockLevel: number): number {
  for (const entry of INVOCATION_LIMIT_BY_LEVEL) {
    if (warlockLevel >= entry.minLevel) {
      return entry.count;
    }
  }
  return 0;
}

export function getSelectedEldritchInvocations(
  featureChoices: Record<string, string[]> | undefined
): string[] {
  return (featureChoices?.[WARLOCK_INVOCATIONS_KEY] ?? []).filter(Boolean);
}

export function hasImprovedPactWeapon(
  featureChoices: Record<string, string[]> | undefined
): boolean {
  return getSelectedEldritchInvocations(featureChoices).includes("improved-pact-weapon");
}

export function warlockHasCurseSource(data: CharacterFormData): boolean {
  const subclassId =
    data.classes.find((item) => item.classId === "warlock")?.subclassId ?? null;
  if (subclassId === "hexblade") return true;
  const known = [
    ...(data.spells.byClass.warlock?.known ?? []),
    ...(data.spells.byClass.warlock?.cantrips ?? []),
  ];
  if (known.includes("hex")) return true;
  return getSelectedEldritchInvocations(data.featureChoices).includes(
    "sign-of-ill-omen"
  );
}

export function getPactBoon(
  featureChoices: Record<string, string[]> | undefined
): PactBoonId | null {
  const raw = featureChoices?.[WARLOCK_PACT_BOON_KEY]?.[0];
  if (raw === "pact-of-the-chain" || raw === "pact-of-the-blade" || raw === "pact-of-the-tome") {
    return raw;
  }
  return null;
}

export function getEldritchInvocation(id: string): EldritchInvocation | undefined {
  return ELDRITCH_INVOCATIONS.find((item) => item.id === id);
}

export function getWarlockCantrips(data: CharacterFormData): string[] {
  return data.spells.byClass.warlock?.cantrips ?? [];
}

export function canTakeEldritchInvocation(
  invocation: EldritchInvocation,
  warlockLevel: number,
  selectedIds: string[],
  pactBoon: PactBoonId | null,
  cantrips: string[],
  hasCurseSource = true
): boolean {
  if (warlockLevel < invocation.minLevel) return false;
  if (selectedIds.includes(invocation.id)) return true;
  if (invocation.requiresPactBoon && pactBoon !== invocation.requiresPactBoon) {
    return false;
  }
  if (invocation.requiresCantrip && !cantrips.includes(invocation.requiresCantrip)) {
    return false;
  }
  if (invocation.requiresCurseSource && !hasCurseSource) {
    return false;
  }
  return true;
}

export function getAvailableEldritchInvocations(
  warlockLevel: number,
  selectedIds: string[],
  pactBoon: PactBoonId | null,
  cantrips: string[],
  hasCurseSource = true
): EldritchInvocation[] {
  return ELDRITCH_INVOCATIONS.filter((invocation) =>
    canTakeEldritchInvocation(
      invocation,
      warlockLevel,
      selectedIds,
      pactBoon,
      cantrips,
      hasCurseSource
    )
  );
}

export function getWarlockChoicesIssues(
  data: CharacterFormData,
  warlockLevel: number
): string[] {
  const issues: string[] = [];
  const pactBoon = getPactBoon(data.featureChoices);
  const selected = getSelectedEldritchInvocations(data.featureChoices);
  const cantrips = getWarlockCantrips(data);
  const limit = getEldritchInvocationLimit(warlockLevel);

  if (warlockLevel >= 3 && !pactBoon) {
    issues.push("Escolha a Dádiva de Pacto do bruxo.");
  }

  if (warlockLevel >= 2 && selected.length < limit) {
    issues.push(
      `Escolha ${limit} Invocação${limit === 1 ? "" : "ões"} Mística${limit === 1 ? "" : "s"}.`
    );
  }

  selected.forEach((id) => {
    const invocation = getEldritchInvocation(id);
    if (!invocation) {
      issues.push("Remova uma invocação mística inválida.");
      return;
    }
    if (
      !canTakeEldritchInvocation(
        invocation,
        warlockLevel,
        selected,
        pactBoon,
        cantrips,
        warlockHasCurseSource(data)
      )
    ) {
      issues.push(`A invocação "${invocation.name}" não cumpre os pré-requisitos.`);
    }
  });

  return issues;
}
