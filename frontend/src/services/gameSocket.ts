import { io, type Socket } from "socket.io-client";
import type {
  BoardState,
  CampaignCharacterLite,
  ChatMessage,
  CheckRequest,
  CombatState,
  InitiativeRequest,
  SessionRuntimeState,
} from "../types/game";
import { api } from "./api";
import {
  mesaLog,
  mesaLogSlow,
  mesaWarn,
  summarizeBoardWire,
} from "../utils/gameDebug";
import type { PreparedMap } from "../types/game";

function socketBaseUrl(): string {
  const base = api.defaults.baseURL || "http://localhost:3000";
  return base.replace(/\/$/, "");
}

export type JoinSessionResult = {
  ok: boolean;
  error?: string;
  role?: "MASTER" | "PLAYER";
  campaignId?: number;
  campaignName?: string;
  roomCode?: string;
  characters?: CampaignCharacterLite[];
  members?: Array<{
    userId: number;
    role: "MASTER" | "PLAYER";
    name: string;
    email: string;
  }>;
  state?: SessionRuntimeState;
};

type Ack<T = unknown> = (response: T) => void;

export function attachGameSocketLogger(socket: Socket): void {
  socket.on("connect", () => {
    mesaLog("socket.connect", { socketId: socket.id });
  });
  socket.on("disconnect", (reason) => {
    mesaWarn("socket.disconnect", { reason });
  });
  socket.on("connect_error", (error: Error) => {
    mesaWarn("socket.connect_error", { message: error.message });
  });
  socket.io.on("reconnect", (attempt) => {
    mesaLog("socket.reconnect", { attempt });
  });
  socket.io.on("reconnect_attempt", (attempt) => {
    mesaLog("socket.reconnect_attempt", { attempt });
  });
  socket.io.on("reconnect_error", (error: Error) => {
    mesaWarn("socket.reconnect_error", { message: error.message });
  });
}

export function createGameSocket(): Socket {
  const token = localStorage.getItem("token");
  const socket = io(socketBaseUrl(), {
    autoConnect: false,
    auth: { token },
    transports: ["websocket", "polling"],
    perMessageDeflate: { threshold: 1024 },
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 800,
    reconnectionDelayMax: 5_000,
    timeout: 20_000,
  });
  attachGameSocketLogger(socket);
  return socket;
}

export function joinSession(
  socket: Socket,
  sessionId: number
): Promise<JoinSessionResult> {
  const started = performance.now();
  return new Promise((resolve) => {
    const timer = window.setTimeout(() => {
      mesaWarn("session.join.timeout", { sessionId, ms: 45_000 });
      resolve({ ok: false, error: "Tempo esgotado ao entrar na sala" });
    }, 45_000);
    socket.emit("session:join", { sessionId }, (response: JoinSessionResult) => {
      window.clearTimeout(timer);
      const result = response ?? { ok: false, error: "Sem resposta do servidor" };
      mesaLogSlow("session.join", performance.now() - started, {
        sessionId,
        ok: result.ok,
        error: result.error,
      });
      if (!result.ok) {
        mesaWarn("session.join.fail", { sessionId, error: result.error });
      }
      resolve(result);
    });
  });
}

export function emitMapPage(
  socket: Socket,
  sessionId: number,
  page: PreparedMap
): Promise<{ ok: boolean; error?: string }> {
  const kb = Math.round((page.mapUrl?.length ?? 0) / 1024);
  console.log("[mesa] map:page enviando 1 mapa", {
    id: page.id,
    name: page.name,
    kb,
  });
  return new Promise((resolve) => {
    const timer = window.setTimeout(() => {
      console.error("[mesa] map:page timeout", { id: page.id, kb });
      resolve({ ok: false, error: "Tempo esgotado ao salvar o mapa" });
    }, 60_000);
    socket.emit(
      "map:page",
      { sessionId, page },
      (response: { ok?: boolean; error?: string } | undefined) => {
        window.clearTimeout(timer);
        const result = response?.ok
          ? { ok: true as const }
          : { ok: false as const, error: response?.error || "Sem ack do servidor" };
        console.log("[mesa] map:page resposta", { id: page.id, ...result, kb });
        resolve(result);
      }
    );
  });
}

export function emitBoardUpdate(
  socket: Socket,
  sessionId: number,
  board: BoardState
): Promise<{ ok: boolean; error?: string }> {
  const started = performance.now();
  const wire = summarizeBoardWire(board);
  mesaLog("board.update.send", { sessionId, ...wire });
  return new Promise((resolve) => {
    const timer = window.setTimeout(() => {
      mesaWarn("board.update.timeout", {
        sessionId,
        ms: 30_000,
        ...wire,
      });
      resolve({ ok: false, error: "Tempo esgotado (board:update)" });
    }, 30_000);
    socket.emit(
      "board:update",
      { sessionId, board },
      (response: { ok: boolean; error?: string }) => {
        window.clearTimeout(timer);
        const result = response ?? { ok: false, error: "Sem ack do servidor" };
        mesaLogSlow("board.update.ack", performance.now() - started, {
          sessionId,
          ok: result.ok,
          error: result.error,
          ...wire,
        });
        if (!result.ok) {
          mesaWarn("board.update.fail", {
            sessionId,
            error: result.error,
            ...wire,
          });
        }
        resolve(result);
      }
    );
  });
}

export function emitTokenMove(
  socket: Socket,
  sessionId: number,
  tokenId: string,
  x: number,
  y: number,
  options?: { commit?: boolean }
): Promise<{ ok: boolean; error?: string }> {
  return new Promise((resolve) => {
    socket.emit(
      "token:move",
      {
        sessionId,
        tokenId,
        x,
        y,
        commit: options?.commit !== false,
      },
      (response: { ok: boolean; error?: string }) => resolve(response)
    );
  });
}

export function emitTokenRemove(
  socket: Socket,
  sessionId: number,
  tokenIds: string[]
): Promise<{ ok: boolean; error?: string }> {
  return new Promise((resolve) => {
    socket.emit(
      "token:remove",
      { sessionId, tokenIds },
      (response: { ok: boolean; error?: string }) =>
        resolve(response ?? { ok: false, error: "Sem resposta" })
    );
  });
}

export function emitChatMessage(
  socket: Socket,
  sessionId: number,
  text: string,
  userName: string
): Promise<{ ok: boolean; error?: string; message?: ChatMessage }> {
  return new Promise((resolve) => {
    socket.emit(
      "chat:message",
      { sessionId, text, userName },
      ((response) => resolve(response as { ok: boolean; error?: string; message?: ChatMessage })) as Ack
    );
  });
}

export function emitSheetRoll(
  socket: Socket,
  sessionId: number,
  payload: {
    characterId: number;
    type: "skill" | "ability";
    key: string;
    userName: string;
    advantage?: boolean;
  }
): Promise<{ ok: boolean; error?: string; message?: ChatMessage }> {
  return new Promise((resolve) => {
    socket.emit(
      "chat:roll",
      { sessionId, ...payload },
      ((response) => resolve(response as { ok: boolean; error?: string; message?: ChatMessage })) as Ack
    );
  });
}

export function emitMonsterAction(
  socket: Socket,
  sessionId: number,
  payload: {
    monsterName: string;
    actionName: string;
    description?: string;
    attackBonus?: number | null;
    damage?: string | null;
    abilityModifier?: number | null;
    abilityLabel?: string | null;
    tokenId?: string | null;
    userName: string;
  }
): Promise<{ ok: boolean; error?: string; message?: ChatMessage }> {
  return new Promise((resolve) => {
    socket.emit(
      "chat:monster-action",
      { sessionId, ...payload },
      ((response) =>
        resolve(response as { ok: boolean; error?: string; message?: ChatMessage })) as Ack
    );
  });
}

export function emitCharacterAction(
  socket: Socket,
  sessionId: number,
  payload: {
    characterId: number;
    characterName?: string;
    actionName: string;
    description?: string;
    attackBonus?: number | null;
    damage?: string | null;
    saveDc?: number | null;
    saveLabel?: string | null;
    userName: string;
    advantage?: boolean;
  }
): Promise<{ ok: boolean; error?: string; message?: ChatMessage }> {
  return new Promise((resolve) => {
    socket.emit(
      "chat:character-action",
      { sessionId, ...payload },
      ((response) =>
        resolve(response as { ok: boolean; error?: string; message?: ChatMessage })) as Ack
    );
  });
}

export function emitCheckRequest(
  socket: Socket,
  sessionId: number,
  payload: {
    type: "skill" | "ability";
    key: string;
    targetCharacterId?: number | null;
    userName: string;
  }
): Promise<{ ok: boolean; error?: string; request?: CheckRequest }> {
  return new Promise((resolve) => {
    socket.emit(
      "check:request",
      { sessionId, ...payload },
      ((response) =>
        resolve(response as { ok: boolean; error?: string; request?: CheckRequest })) as Ack
    );
  });
}

export function emitInitiativeRequest(
  socket: Socket,
  sessionId: number,
  payload: {
    targetCharacterId?: number | null;
    userName: string;
  }
): Promise<{
  ok: boolean;
  error?: string;
  request?: InitiativeRequest;
  combat?: CombatState;
}> {
  return new Promise((resolve) => {
    socket.emit(
      "initiative:request",
      { sessionId, ...payload },
      ((response) =>
        resolve(
          response as {
            ok: boolean;
            error?: string;
            request?: InitiativeRequest;
            combat?: CombatState;
          }
        )) as Ack
    );
  });
}

export function emitInitiativeRoll(
  socket: Socket,
  sessionId: number,
  payload: {
    characterId: number;
    userName: string;
    advantage?: boolean;
  }
): Promise<{
  ok: boolean;
  error?: string;
  message?: ChatMessage;
  combat?: CombatState;
}> {
  return new Promise((resolve) => {
    socket.emit(
      "initiative:roll",
      { sessionId, ...payload },
      ((response) =>
        resolve(
          response as {
            ok: boolean;
            error?: string;
            message?: ChatMessage;
            combat?: CombatState;
          }
        )) as Ack
    );
  });
}

export function emitCombatAdd(
  socket: Socket,
  sessionId: number,
  payload: {
    name: string;
    initiative: number;
    kind?: "monster" | "other";
    tokenId?: string | null;
    userName: string;
  }
): Promise<{ ok: boolean; error?: string; combat?: CombatState }> {
  return new Promise((resolve) => {
    socket.emit(
      "combat:add",
      { sessionId, ...payload },
      ((response) =>
        resolve(response as { ok: boolean; error?: string; combat?: CombatState })) as Ack
    );
  });
}

export function emitCombatRollNpcs(
  socket: Socket,
  sessionId: number,
  payload: {
    entries: Array<{
      tokenId: string;
      name: string;
      dexterity?: number;
    }>;
    userName: string;
  }
): Promise<{ ok: boolean; error?: string; combat?: CombatState }> {
  return new Promise((resolve) => {
    socket.emit(
      "combat:roll-npcs",
      { sessionId, ...payload },
      ((response) =>
        resolve(response as { ok: boolean; error?: string; combat?: CombatState })) as Ack
    );
  });
}

export function emitCombatStart(
  socket: Socket,
  sessionId: number,
  userName: string
): Promise<{ ok: boolean; error?: string; combat?: CombatState }> {
  return new Promise((resolve) => {
    socket.emit(
      "combat:start",
      { sessionId, userName },
      ((response) =>
        resolve(response as { ok: boolean; error?: string; combat?: CombatState })) as Ack
    );
  });
}

export function emitCombatNext(
  socket: Socket,
  sessionId: number,
  userName: string
): Promise<{ ok: boolean; error?: string; combat?: CombatState }> {
  return new Promise((resolve) => {
    socket.emit(
      "combat:next",
      { sessionId, userName },
      ((response) =>
        resolve(response as { ok: boolean; error?: string; combat?: CombatState })) as Ack
    );
  });
}

export function emitCombatReorder(
  socket: Socket,
  sessionId: number,
  orderIds: string[],
  userName: string
): Promise<{ ok: boolean; error?: string; combat?: CombatState }> {
  return new Promise((resolve) => {
    socket.emit(
      "combat:reorder",
      { sessionId, orderIds, userName },
      ((response) =>
        resolve(response as { ok: boolean; error?: string; combat?: CombatState })) as Ack
    );
  });
}

export function emitCombatEnd(
  socket: Socket,
  sessionId: number,
  userName: string
): Promise<{ ok: boolean; error?: string }> {
  return new Promise((resolve) => {
    socket.emit(
      "combat:end",
      { sessionId, userName },
      ((response) => resolve(response as { ok: boolean; error?: string })) as Ack
    );
  });
}

export function emitRuler(
  socket: Socket,
  sessionId: number,
  from: { x: number; y: number },
  to: { x: number; y: number },
  options?: {
    sticky?: boolean;
    live?: boolean;
    byUserName?: string;
    shape?: "line" | "square" | "circle" | "cone" | "beam";
    color?: string;
  }
): Promise<{ ok: boolean; error?: string }> {
  return new Promise((resolve) => {
    socket.emit(
      "ruler:set",
      {
        sessionId,
        from,
        to,
        sticky: Boolean(options?.sticky),
        live: Boolean(options?.live),
        byUserName: options?.byUserName,
        shape: options?.shape ?? "line",
        color: options?.color,
      },
      (response: { ok: boolean; error?: string }) => resolve(response)
    );
  });
}

export function emitRulerClear(
  socket: Socket,
  sessionId: number,
  options?: { clearAll?: boolean }
): Promise<{ ok: boolean; error?: string }> {
  return new Promise((resolve) => {
    socket.emit(
      "ruler:set",
      {
        sessionId,
        clear: !options?.clearAll,
        clearAll: Boolean(options?.clearAll),
      },
      (response: { ok: boolean; error?: string }) => resolve(response)
    );
  });
}

export function emitEffectPing(
  socket: Socket,
  sessionId: number,
  payload: {
    sticky: boolean;
    x: number;
    y: number;
    toX?: number;
    toY?: number;
    radius: number;
    color: string;
    label?: string;
    fxKind: "breathe" | "beam" | "rocket" | "burn" | "glow";
    fxElement:
      | "fire"
      | "charm"
      | "acid"
      | "death"
      | "holy"
      | "blood"
      | "frost"
      | "slime"
      | "smoke"
      | "water"
      | "magic";
    byUserName?: string;
    secret?: boolean;
    expiresAt?: number;
  }
): Promise<{ ok: boolean; error?: string; effect?: import("../types/game").BoardEffect }> {
  return new Promise((resolve) => {
    socket.emit(
      "effect:ping",
      { sessionId, ...payload },
      (response: {
        ok: boolean;
        error?: string;
        effect?: import("../types/game").BoardEffect;
      }) => resolve(response ?? { ok: false, error: "Sem resposta" })
    );
  });
}

/** Avisa a sala que a ficha/recursos de um personagem mudaram. */
export function emitPortraitShow(
  socket: Socket,
  sessionId: number,
  payload: { imageUrl: string; title?: string }
): Promise<{ ok: boolean; error?: string }> {
  return new Promise((resolve) => {
    socket.emit(
      "portrait:show",
      { sessionId, ...payload },
      (response: { ok: boolean; error?: string }) =>
        resolve(response ?? { ok: false })
    );
  });
}

export function emitCharacterUpdated(
  socket: Socket,
  sessionId: number,
  character: CampaignCharacterLite
): Promise<{ ok: boolean; error?: string }> {
  return new Promise((resolve) => {
    socket.emit(
      "character:updated",
      { sessionId, character },
      (response: { ok: boolean; error?: string }) =>
        resolve(response ?? { ok: true })
    );
  });
}
