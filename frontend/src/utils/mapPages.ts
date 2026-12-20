import type { BoardState, PlayerMapView, PreparedMap } from "../types/game";

/**
 * Mapas no estilo Roll20: a imagem fica na biblioteca (banco / memória).
 * A mesa ao vivo só cita o id da página. A imagem sobe uma vez, num evento separado.
 */

function pageId(): string {
  return `page-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function ensureUrl(prepared: PreparedMap[], url: string | undefined, board: BoardState, name: string) {
  const image = url?.trim() ?? "";
  if (!image) return;
  if (prepared.some((entry) => entry.mapUrl === image)) return;
  prepared.push({
    id: pageId(),
    name,
    mapUrl: image,
    mapWidth: board.mapWidth,
    mapHeight: board.mapHeight,
    gridSize: board.gridSize,
    mapPixelWidth: board.mapPixelWidth,
    mapPixelHeight: board.mapPixelHeight,
    metersPerSquare: board.metersPerSquare,
    gridType: board.gridType,
  });
}

/** Garante que cada imagem em uso tenha um id de página estável. */
export function registerMapPages(board: BoardState): BoardState {
  const prepared = [...(board.preparedMaps ?? [])];
  ensureUrl(prepared, board.mapUrl, board, "Mapa ativo");
  ensureUrl(prepared, board.playerMapView?.mapUrl, board, "Mapa congelado");
  for (const view of Object.values(board.playerViewsByUserId ?? {})) {
    ensureUrl(prepared, view.mapUrl, board, "Mapa do jogador");
  }

  const idFor = (url: string | undefined) =>
    prepared.find((entry) => entry.mapUrl === (url ?? ""))?.id;

  const stamp = (view: PlayerMapView): PlayerMapView => ({
    ...view,
    preparedMapId: idFor(view.mapUrl) ?? view.preparedMapId,
  });

  return {
    ...board,
    preparedMaps: prepared,
    playerMapView: board.playerMapView
      ? stamp(board.playerMapView)
      : board.playerMapView,
    playerViewsByUserId: board.playerViewsByUserId
      ? Object.fromEntries(
          Object.entries(board.playerViewsByUserId).map(([key, view]) => [
            key,
            stamp(view),
          ])
        )
      : board.playerViewsByUserId,
  };
}

/** Páginas cuja imagem ainda não está na última cópia confirmada pelo servidor. */
export function pagesToUpload(
  baseline: BoardState,
  current: BoardState
): PreparedMap[] {
  const known = new Map(
    (baseline.preparedMaps ?? []).map((entry) => [entry.id, entry.mapUrl || ""])
  );
  return (current.preparedMaps ?? []).filter((entry) => {
    if (!entry.id || !entry.mapUrl) return false;
    if (entry.mapUrl.length > 8_000_000) {
      console.error("[mesa] página grande demais para enviar de uma vez", {
        id: entry.id,
        name: entry.name,
        kb: Math.round(entry.mapUrl.length / 1024),
      });
      return false;
    }
    return known.get(entry.id) !== entry.mapUrl;
  });
}

function viewWithoutImage(view: PlayerMapView): PlayerMapView {
  return { ...view, mapUrl: "" };
}

/** Estado ao vivo sem nenhuma imagem de mapa. */
export function liveBoardWire(baseline: BoardState, current: BoardState): BoardState {
  const active = (current.preparedMaps ?? []).find(
    (entry) => entry.mapUrl !== "" && entry.mapUrl === (current.mapUrl || "")
  );
  const currentIds = new Set((current.preparedMaps ?? []).map((entry) => entry.id));
  const removeIds = (baseline.preparedMaps ?? [])
    .map((entry) => entry.id)
    .filter((id) => !currentIds.has(id));

  const pageIdFor = (url: string | undefined) =>
    (current.preparedMaps ?? []).find((entry) => entry.mapUrl && entry.mapUrl === url)?.id;

  const baselineTokens = new Map(baseline.tokens.map((token) => [token.id, token]));
  const tokens = current.tokens.map((token) => {
    const prev = baselineTokens.get(token.id);
    const scenePageId = pageIdFor(token.sceneMapUrl) ?? token.scenePageId;
    const sceneIsImage =
      Boolean(token.sceneMapUrl && token.sceneMapUrl.length > 2048) ||
      Boolean(scenePageId);
    let next = token;
    if (prev && prev.imageUrl && prev.imageUrl === token.imageUrl) {
      const { imageUrl: _same, ...rest } = token;
      next = rest;
    }
    if (!sceneIsImage) return next;
    return {
      ...next,
      sceneMapUrl: "",
      scenePageId,
    };
  });

  return {
    mapUrl: "",
    mapWidth: current.mapWidth,
    mapHeight: current.mapHeight,
    mapPixelWidth: current.mapPixelWidth,
    mapPixelHeight: current.mapPixelHeight,
    gridSize: current.gridSize,
    gridType: current.gridType,
    metersPerSquare: current.metersPerSquare,
    feetPerSquare: current.feetPerSquare,
    tokens,
    drawings: current.drawings,
    rulers: current.rulers,
    effects: current.effects,
    fogEnabled: current.fogEnabled,
    visionRadiusSquares: current.visionRadiusSquares,
    visionByUserId: current.visionByUserId,
    fogExemptUserIds: current.fogExemptUserIds,
    activePreparedMapId: active?.id,
    preparedMapsRemoveIds: removeIds.length > 0 ? removeIds : undefined,
    playerMapView:
      current.playerMapView === undefined
        ? undefined
        : current.playerMapView
          ? viewWithoutImage(current.playerMapView)
          : null,
    playerViewsByUserId: current.playerViewsByUserId
      ? Object.fromEntries(
          Object.entries(current.playerViewsByUserId).map(([key, view]) => [
            key,
            viewWithoutImage(view),
          ])
        )
      : current.playerViewsByUserId,
  };
}

export function payloadSizeReport(value: unknown): {
  totalKb: number;
  biggest: Array<{ path: string; kb: number }>;
} {
  const hits: Array<{ path: string; kb: number }> = [];
  const walk = (node: unknown, path: string) => {
    if (typeof node === "string") {
      if (node.length > 512) {
        hits.push({ path: path || "(root)", kb: Math.round(node.length / 1024) });
      }
      return;
    }
    if (Array.isArray(node)) {
      node.forEach((item, index) => walk(item, `${path}[${index}]`));
      return;
    }
    if (node && typeof node === "object") {
      for (const [key, child] of Object.entries(node)) {
        walk(child, path ? `${path}.${key}` : key);
      }
    }
  };
  walk(value, "");
  hits.sort((a, b) => b.kb - a.kb);
  let total = 0;
  try {
    total = JSON.stringify(value).length;
  } catch {
    total = 0;
  }
  return { totalKb: Math.round(total / 1024), biggest: hits.slice(0, 8) };
}
