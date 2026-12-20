import type {
  BoardState,
  MapLayoutSnapshot,
  PlayerMapView,
  PreparedMap,
} from "./gameTypes";

function layoutForActiveMap(
  layouts: Record<string, MapLayoutSnapshot> | undefined,
  mapUrl: string | undefined,
  layout: MapLayoutSnapshot
): Record<string, MapLayoutSnapshot> | undefined {
  if (!mapUrl) return layouts;
  return { ...(layouts ?? {}), [mapUrl]: layout };
}

export function mergePreparedMapsDelta(
  existing: PreparedMap[] | undefined,
  upsert: PreparedMap[] | undefined,
  removeIds: string[] | undefined
): PreparedMap[] | undefined {
  let list = [...(existing ?? [])];
  if (removeIds?.length) {
    const remove = new Set(removeIds);
    list = list.filter((entry) => !remove.has(entry.id));
  }
  for (const entry of upsert ?? []) {
    const index = list.findIndex((item) => item.id === entry.id);
    if (index >= 0) {
      const prev = list[index];
      list[index] = {
        ...prev,
        ...entry,
        mapUrl:
          entry.mapUrl != null && entry.mapUrl !== ""
            ? entry.mapUrl
            : prev.mapUrl,
      };
    } else if (entry.mapUrl) {
      list.push(entry);
    }
  }
  return list.length > 0 ? list : undefined;
}

function resolvePlayerViewsMapUrls(
  views: Record<string, PlayerMapView>,
  boardBefore: BoardState,
  pages: PreparedMap[] | undefined
): Record<string, PlayerMapView> {
  const prevViews = boardBefore.playerViewsByUserId ?? {};
  const fallbackFrozen =
    Object.values(prevViews).find((view) => view.mapUrl?.trim())?.mapUrl ||
    boardBefore.playerMapView?.mapUrl ||
    boardBefore.mapUrl ||
    "";
  const out: Record<string, PlayerMapView> = {};
  for (const [key, view] of Object.entries(views)) {
    const prior = prevViews[key];
    const fromPage = view.preparedMapId
      ? pages?.find((entry) => entry.id === view.preparedMapId)?.mapUrl
      : undefined;
    const mapUrl =
      view.mapUrl != null && view.mapUrl !== ""
        ? view.mapUrl
        : fromPage || prior?.mapUrl || fallbackFrozen;
    out[key] = { ...prior, ...view, mapUrl, preparedMapId: undefined };
  }
  return out;
}

function resolvePlayerMapView(
  incoming: PlayerMapView | null | undefined,
  boardBefore: BoardState,
  pages: PreparedMap[] | undefined
): PlayerMapView | null | undefined {
  if (incoming === undefined) return undefined;
  if (incoming === null) return null;
  const fromPage = incoming.preparedMapId
    ? pages?.find((entry) => entry.id === incoming.preparedMapId)?.mapUrl
    : undefined;
  if (incoming.mapUrl != null && incoming.mapUrl !== "") return incoming;
  return {
    ...incoming,
    mapUrl: fromPage || boardBefore.playerMapView?.mapUrl || boardBefore.mapUrl || "",
    preparedMapId: undefined,
  };
}

function mergeTokenImages(
  before: BoardState["tokens"],
  incoming: BoardState["tokens"] | undefined,
  pages: PreparedMap[] | undefined
): BoardState["tokens"] {
  if (!incoming) return before;
  const prevById = new Map(before.map((token) => [token.id, token]));
  return incoming.map((token) => {
    const prev = prevById.get(token.id);
    const fromPage = token.scenePageId
      ? pages?.find((entry) => entry.id === token.scenePageId)?.mapUrl
      : undefined;
    const sceneMapUrl =
      token.sceneMapUrl != null && token.sceneMapUrl !== ""
        ? token.sceneMapUrl
        : fromPage || prev?.sceneMapUrl;
    if (!prev) {
      return { ...token, sceneMapUrl, scenePageId: undefined };
    }
    return {
      ...prev,
      ...token,
      imageUrl: token.imageUrl || prev.imageUrl,
      sceneMapUrl,
      scenePageId: undefined,
    };
  });
}

/** Mescla `board:update` do mestre sem substituir toda a biblioteca de mapas preparados. */
export function applyMasterBoardSocketPatch(
  boardBefore: BoardState,
  incoming: BoardState
): BoardState {
  const preparedMaps = mergePreparedMapsDelta(
    boardBefore.preparedMaps,
    incoming.preparedMaps,
    incoming.preparedMapsRemoveIds
  );

  let mapUrl = boardBefore.mapUrl;
  const page = incoming.activePreparedMapId
    ? preparedMaps?.find((entry) => entry.id === incoming.activePreparedMapId)
    : undefined;
  const incomingImage =
    incoming.mapUrl != null && incoming.mapUrl !== "" ? incoming.mapUrl : "";
  const pageMissing =
    Boolean(incoming.activePreparedMapId) && !page?.mapUrl && !incomingImage;
  if (page?.mapUrl) mapUrl = page.mapUrl;
  else if (incomingImage) mapUrl = incomingImage;

  if (pageMissing) {
    console.warn("[socket] mapa não encontrado, tamanho ignorado", {
      activePreparedMapId: incoming.activePreparedMapId,
    });
  }
  const applyLayout = !pageMissing;

  const playerViewsByUserId =
    incoming.playerViewsByUserId !== undefined
      ? resolvePlayerViewsMapUrls(
          incoming.playerViewsByUserId,
          boardBefore,
          preparedMaps
        )
      : boardBefore.playerViewsByUserId;

  const playerMapView =
    incoming.playerMapView !== undefined
      ? resolvePlayerMapView(incoming.playerMapView, boardBefore, preparedMaps)
      : boardBefore.playerMapView;

  return {
    ...boardBefore,
    mapUrl,
    mapWidth: applyLayout
      ? (incoming.mapWidth ?? boardBefore.mapWidth)
      : boardBefore.mapWidth,
    mapHeight: applyLayout
      ? (incoming.mapHeight ?? boardBefore.mapHeight)
      : boardBefore.mapHeight,
    mapPixelWidth: applyLayout
      ? (incoming.mapPixelWidth ?? boardBefore.mapPixelWidth)
      : boardBefore.mapPixelWidth,
    mapPixelHeight: applyLayout
      ? (incoming.mapPixelHeight ?? boardBefore.mapPixelHeight)
      : boardBefore.mapPixelHeight,
    gridSize: applyLayout
      ? (incoming.gridSize ?? boardBefore.gridSize)
      : boardBefore.gridSize,
    gridType: applyLayout
      ? (incoming.gridType ?? boardBefore.gridType)
      : boardBefore.gridType,
    metersPerSquare: applyLayout
      ? (incoming.metersPerSquare ?? boardBefore.metersPerSquare)
      : boardBefore.metersPerSquare,
    feetPerSquare: incoming.feetPerSquare ?? boardBefore.feetPerSquare,
    preparedMaps,
    mapLayoutsByUrl: applyLayout
      ? layoutForActiveMap(
          incoming.mapLayoutsByUrl ?? boardBefore.mapLayoutsByUrl,
          mapUrl,
          {
            mapWidth: incoming.mapWidth ?? boardBefore.mapWidth,
            mapHeight: incoming.mapHeight ?? boardBefore.mapHeight,
            gridSize: incoming.gridSize ?? boardBefore.gridSize,
            mapPixelWidth: incoming.mapPixelWidth ?? boardBefore.mapPixelWidth,
            mapPixelHeight:
              incoming.mapPixelHeight ?? boardBefore.mapPixelHeight,
            metersPerSquare:
              incoming.metersPerSquare ?? boardBefore.metersPerSquare,
            gridType: incoming.gridType ?? boardBefore.gridType,
          }
        )
      : boardBefore.mapLayoutsByUrl,
    fogEnabled: incoming.fogEnabled ?? boardBefore.fogEnabled,
    visionRadiusSquares:
      incoming.visionRadiusSquares ?? boardBefore.visionRadiusSquares,
    visionByUserId: incoming.visionByUserId ?? boardBefore.visionByUserId,
    fogExemptUserIds:
      incoming.fogExemptUserIds ?? boardBefore.fogExemptUserIds,
    playerViewsByUserId,
    playerMapView,
    tokens: mergeTokenImages(boardBefore.tokens, incoming.tokens, preparedMaps),
    drawings: incoming.drawings ?? boardBefore.drawings,
    rulers: incoming.rulers ?? boardBefore.rulers,
    effects: incoming.effects ?? boardBefore.effects,
  };
}