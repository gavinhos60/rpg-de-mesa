import type { BoardState } from "../types/game";
import { estimateBoardPayloadBytes } from "../types/game";

const STORAGE_KEY = "sua-mesa-debug";

export function isMesaDebugVerbose(): boolean {
  if (import.meta.env.DEV) return true;
  try {
    if (localStorage.getItem(STORAGE_KEY) === "1") return true;
    if (sessionStorage.getItem(STORAGE_KEY) === "1") return true;
    if (typeof window !== "undefined") {
      return new URLSearchParams(window.location.search).has("mesa-debug");
    }
  } catch {
    /* ignore */
  }
  return false;
}

export type BoardWireSummary = {
  approxKb: number;
  tokens: number;
  mapInPayload: boolean;
  mapKb: number;
  preparedCount: number;
  preparedMapsKb: number;
  frozenPlayerViews: number;
};

export function summarizeBoardWire(board: BoardState): BoardWireSummary {
  const mapLen = board.mapUrl?.length ?? 0;
  let preparedLen = 0;
  for (const entry of board.preparedMaps ?? []) {
    preparedLen += entry.mapUrl?.length ?? 0;
  }
  return {
    approxKb: Math.round(estimateBoardPayloadBytes(board) / 1024),
    tokens: board.tokens?.length ?? 0,
    mapInPayload: board.mapUrl != null && board.mapUrl !== "",
    mapKb: Math.round(mapLen / 1024),
    preparedCount: board.preparedMaps?.length ?? 0,
    preparedMapsKb: Math.round(preparedLen / 1024),
    frozenPlayerViews: Object.keys(board.playerViewsByUserId ?? {}).length,
  };
}

export function mesaLog(
  event: string,
  detail?: Record<string, unknown>
): void {
  if (!isMesaDebugVerbose()) return;
  const ms = Math.round(performance.now());
  console.log(
    `%c[mesa ${ms}ms] ${event}`,
    "color:#7A2530;font-weight:600",
    detail ?? ""
  );
}

export function mesaWarn(
  event: string,
  detail?: Record<string, unknown> | unknown
): void {
  console.warn(`[mesa] ${event}`, detail ?? "");
}

export function mesaLogSlow(
  event: string,
  durationMs: number,
  detail?: Record<string, unknown>,
  thresholdMs = 2_500
): void {
  const payload = { durationMs: Math.round(durationMs), ...detail };
  if (durationMs >= thresholdMs) {
    mesaWarn(`${event} (lento)`, payload);
    return;
  }
  mesaLog(event, payload);
}

export function enableMesaDebug(persistToLocalStorage = true): void {
  try {
    if (persistToLocalStorage) {
      localStorage.setItem(STORAGE_KEY, "1");
    } else {
      sessionStorage.setItem(STORAGE_KEY, "1");
    }
    console.info(
      "[mesa] Logs detalhados ligados. Recarregue a sala (F5). Rede → WS → Messages mostra frames Socket.IO."
    );
  } catch {
    /* ignore */
  }
}

export function disableMesaDebug(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
    sessionStorage.removeItem(STORAGE_KEY);
    console.info("[mesa] Logs detalhados desligados.");
  } catch {
    /* ignore */
  }
}

declare global {
  interface Window {
    __SUA_MESA_DEBUG__?: {
      on: (persist?: boolean) => void;
      off: () => void;
      verbose: () => boolean;
    };
  }
}

if (typeof window !== "undefined") {
  window.__SUA_MESA_DEBUG__ = {
    on: enableMesaDebug,
    off: disableMesaDebug,
    verbose: isMesaDebugVerbose,
  };
}