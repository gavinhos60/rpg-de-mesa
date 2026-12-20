import { randomBytes } from "crypto";
import { prisma } from "../lib/prisma";
import {
  emptyBoardState,
  normalizeBoardState,
  type SessionRuntimeState,
} from "../lib/gameTypes";
import type { Prisma } from "../generated/prisma/client";

function roomCode(): string {
  return randomBytes(3).toString("hex").toUpperCase();
}

async function ensureCampaignMember(userId: number, campaignId: number) {
  const member = await prisma.campaignMember.findUnique({
    where: {
      userId_campaignId: {
        userId,
        campaignId,
      },
    },
  });

  if (!member) {
    throw new Error("NOT_CAMPAIGN_MEMBER");
  }

  return member;
}

async function ensureMaster(userId: number, campaignId: number) {
  const member = await ensureCampaignMember(userId, campaignId);
  if (member.role !== "MASTER") {
    throw new Error("MASTER_REQUIRED");
  }
  return member;
}

export function parseSessionState(raw: unknown): SessionRuntimeState {
  if (!raw || typeof raw !== "object") {
    return { board: emptyBoardState(), chat: [] };
  }

  const data = raw as Partial<SessionRuntimeState>;
  const mergedBoard = {
    ...emptyBoardState(),
    ...(data.board ?? {}),
    tokens: data.board?.tokens ?? [],
    drawings: data.board?.drawings ?? [],
    rulers: (data.board?.rulers ?? []).map((ruler) => {
      const legacy = ruler as { meters?: number; feet?: number };
      return {
        ...ruler,
        meters:
          typeof legacy.meters === "number"
            ? legacy.meters
            : typeof legacy.feet === "number"
              ? Math.round(legacy.feet * 0.3 * 10) / 10
              : 0,
      };
    }),
    effects: data.board?.effects ?? [],
  };

  if (
    (mergedBoard.metersPerSquare == null ||
      Number.isNaN(mergedBoard.metersPerSquare)) &&
    typeof mergedBoard.feetPerSquare === "number"
  ) {
    mergedBoard.metersPerSquare =
      Math.round(mergedBoard.feetPerSquare * 0.3 * 100) / 100;
  }

  if (!mergedBoard.metersPerSquare) {
    mergedBoard.metersPerSquare = 1.5;
  }

  return {
    board: normalizeBoardState(mergedBoard),
    chat: Array.isArray(data.chat)
      ? data.chat.map((message) => ({
          ...message,
          secret: Boolean(
            message && typeof message === "object" && "secret" in message
              ? (message as { secret?: boolean }).secret
              : false
          )
            ? true
            : undefined,
        }))
      : [],
    combat:
      data.combat &&
      typeof data.combat === "object" &&
      Array.isArray(data.combat.order)
        ? {
            active: Boolean(data.combat.active),
            collecting: Boolean(data.combat.collecting),
            round:
              typeof data.combat.round === "number" && data.combat.round > 0
                ? Math.floor(data.combat.round)
                : 1,
            currentIndex:
              typeof data.combat.currentIndex === "number" &&
              data.combat.currentIndex >= 0
                ? Math.floor(data.combat.currentIndex)
                : 0,
            order: data.combat.order
              .filter(
                (entry) =>
                  entry &&
                  typeof entry === "object" &&
                  typeof entry.id === "string" &&
                  typeof entry.name === "string"
              )
              .map((entry) => ({
                id: entry.id,
                name: entry.name,
                initiative:
                  typeof entry.initiative === "number" ? entry.initiative : 0,
                natural:
                  typeof entry.natural === "number" ? entry.natural : undefined,
                kind:
                  entry.kind === "monster" || entry.kind === "other"
                    ? entry.kind
                    : "character",
                characterId:
                  typeof entry.characterId === "number"
                    ? entry.characterId
                    : null,
                tokenId:
                  typeof entry.tokenId === "string" ? entry.tokenId : null,
                userId:
                  typeof entry.userId === "number" ? entry.userId : null,
                secret: Boolean(entry.secret) || undefined,
              })),
          }
        : null,
  };
}

export async function startGameSession(
  campaignId: number,
  authenticatedUserId: number
) {
  await ensureMaster(authenticatedUserId, campaignId);

  await prisma.gameSession.updateMany({
    where: {
      campaignId,
      status: "ACTIVE",
    },
    data: {
      status: "CLOSED",
    },
  });

  const initialState: SessionRuntimeState = {
    board: emptyBoardState(),
    chat: [],
  };

  const characters = await prisma.character.findMany({
    where: { campaignId },
    select: {
      id: true,
      name: true,
      playerId: true,
      avatar: true,
      sheet: true,
    },
  });

  const palette = [
    "#7A2530",
    "#3F5B34",
    "#2F4F7A",
    "#8A5A1E",
    "#5C4A1E",
    "#6B3FA0",
  ];

  function hitPointsFromSheet(sheet: unknown): { hpMax: number; hpCurrent: number } {
    const data =
      sheet && typeof sheet === "object"
        ? (sheet as { hitPoints?: unknown })
        : null;
    const raw = data?.hitPoints;
    const hp =
      typeof raw === "number" && Number.isFinite(raw) && raw > 0
        ? Math.round(raw)
        : 10;
    return { hpMax: hp, hpCurrent: hp };
  }

  initialState.board.tokens = characters.map((character, index) => {
    const { hpMax, hpCurrent } = hitPointsFromSheet(character.sheet);
    return {
      id: `pc-${character.id}`,
      kind: "pc" as const,
      name: character.name,
      characterId: character.id,
      ownerUserId: character.playerId,
      x: 50 + (index % 6) * 50,
      y: 50 + Math.floor(index / 6) * 50,
      color: palette[index % palette.length],
      sizeCategory: "Medium" as const,
      gridSpan: 1,
      size: 50,
      imageUrl: character.avatar || undefined,
      hpMax,
      hpCurrent,
      customValue: "",
    };
  });

  return prisma.gameSession.create({
    data: {
      campaignId,
      startedById: authenticatedUserId,
      roomCode: roomCode(),
      status: "ACTIVE",
      state: initialState as unknown as Prisma.InputJsonValue,
    },
    include: {
      campaign: {
        select: { id: true, name: true },
      },
      startedBy: {
        select: { id: true, name: true, email: true },
      },
    },
  });
}

export async function getActiveGameSession(
  campaignId: number,
  authenticatedUserId: number
) {
  await ensureCampaignMember(authenticatedUserId, campaignId);

  return prisma.gameSession.findFirst({
    where: {
      campaignId,
      status: "ACTIVE",
    },
    include: {
      campaign: {
        select: { id: true, name: true },
      },
      startedBy: {
        select: { id: true, name: true, email: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function closeGameSession(
  campaignId: number,
  sessionId: number,
  authenticatedUserId: number
) {
  await ensureMaster(authenticatedUserId, campaignId);

  const session = await prisma.gameSession.findFirst({
    where: {
      id: sessionId,
      campaignId,
    },
  });

  if (!session) {
    throw new Error("SESSION_NOT_FOUND");
  }

  return prisma.gameSession.update({
    where: { id: sessionId },
    data: { status: "CLOSED" },
    include: {
      campaign: {
        select: { id: true, name: true },
      },
    },
  });
}

/** Só no `session:join` — pode incluir ficha; não usar a cada token/dado. */
export async function getSessionForSocketJoin(sessionId: number) {
  return prisma.gameSession.findUnique({
    where: { id: sessionId },
    include: {
      campaign: {
        include: {
          members: {
            include: {
              user: {
                select: { id: true, name: true, email: true },
              },
            },
          },
          characters: {
            select: {
              id: true,
              name: true,
              className: true,
              race: true,
              level: true,
              avatar: true,
              playerId: true,
              sheet: true,
              player: {
                select: { id: true, name: true, email: true },
              },
            },
          },
        },
      },
    },
  });
}

/** Auth + campanha leve em eventos de socket (sem `sheet` em personagens). */
export async function getSessionAuthForSocket(sessionId: number) {
  return prisma.gameSession.findUnique({
    where: { id: sessionId },
    select: {
      id: true,
      status: true,
      campaignId: true,
      roomCode: true,
      campaign: {
        select: {
          name: true,
          members: {
            include: {
              user: {
                select: { id: true, name: true, email: true },
              },
            },
          },
          characters: {
            select: {
              id: true,
              name: true,
              className: true,
              race: true,
              level: true,
              avatar: true,
              playerId: true,
              player: {
                select: { id: true, name: true, email: true },
              },
            },
          },
        },
      },
    },
  });
}

export async function getSessionStateColumn(sessionId: number) {
  return prisma.gameSession.findUnique({
    where: { id: sessionId },
    select: { state: true, status: true },
  });
}

/** @deprecated Use getSessionForSocketJoin ou getSessionAuthForSocket */
export async function getSessionForSocket(sessionId: number) {
  return getSessionForSocketJoin(sessionId);
}

export async function saveSessionState(
  sessionId: number,
  state: SessionRuntimeState
) {
  return prisma.gameSession.update({
    where: { id: sessionId },
    data: {
      state: state as unknown as Prisma.InputJsonValue,
    },
  });
}
