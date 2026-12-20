export function isSocketDebug(): boolean {
  const v = process.env.DEBUG_GAME_SOCKET;
  return v === "1" || v === "true" || v === "yes";
}

export function logSocket(
  event: string,
  detail?: Record<string, unknown>
): void {
  if (!isSocketDebug()) return;
  console.log(`[socket] ${event}`, detail ?? "");
}

export function warnSocket(
  event: string,
  detail?: Record<string, unknown>
): void {
  console.warn(`[socket] ${event}`, detail ?? "");
}

export function boardPayloadMeta(board: {
  mapUrl?: string;
  preparedMaps?: Array<{ mapUrl?: string }>;
  tokens?: unknown[];
}): Record<string, number> {
  const mapChars = board.mapUrl?.length ?? 0;
  let preparedChars = 0;
  for (const entry of board.preparedMaps ?? []) {
    preparedChars += entry.mapUrl?.length ?? 0;
  }
  return {
    tokenCount: board.tokens?.length ?? 0,
    mapKb: Math.round(mapChars / 1024),
    preparedMapsKb: Math.round(preparedChars / 1024),
  };
}