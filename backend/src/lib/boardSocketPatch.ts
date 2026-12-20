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
  boardBefore: BoardState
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
    const mapUrl =
      view.mapUrl != null && view.mapUrl !== ""
        ? view.mapUrl
        : prior?.mapUrl || fallbackFrozen;
    out[key] = { ...prior, ...view, mapUrl };
  }
  return out;
}

function resolvePlayerMapView(
  incoming: PlayerMapView | null | undefined,
  boardBefore: BoardState
): PlayerMapView | null | undefined {
  if (incoming === undefined) return undefined;
  if (incoming === null) return null;
  if (incoming.mapUrl != null && incoming.mapUrl !== "") return incoming;
  const fallback =
    boardBefore.playerMapView?.mapUrl || boardBefore.mapUrl || "";
  return { ...incoming, mapUrl: fallback };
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
  if (incoming.activePreparedMapId) {
    const prep = preparedMaps?.find(
      (entry) => entry.id === incoming.activePreparedMapId
    );
    if (prep?.mapUrl) mapUrl = prep.mapUrl;
  }
  if (incoming.mapUrl !== undefined && incoming.mapUrl !== "") {
    mapUrl = incoming.mapUrl;
  }

  const playerViewsByUserId =
    incoming.playerViewsByUserId !== undefined
      ? resolvePlayerViewsMapUrls(incoming.playerViewsByUserId, boardBefore)
      : boardBefore.playerViewsByUserId;

  const playerMapView =
    incoming.playerMapView !== undefined
      ? resolvePlayerMapView(incoming.playerMapView, boardBefore)
      : boardBefore.playerMapView;

  return {
    ...boardBefore,
    mapUrl,
    mapWidth: incoming.mapWidth ?? boardBefore.mapWidth,
    mapHeight: incoming.mapHeight ?? boardBefore.mapHeight,
    mapPixelWidth: incoming.mapPixelWidth ?? boardBefore.mapPixelWidth,
    mapPixelHeight: incoming.mapPixelHeight ?? boardBefore.mapPixelHeight,
    gridSize: incoming.gridSize ?? boardBefore.gridSize,
    gridType: incoming.gridType ?? boardBefore.gridType,
    metersPerSquare: incoming.metersPerSquare ?? boardBefore.metersPerSquare,
    feetPerSquare: incoming.feetPerSquare ?? boardBefore.feetPerSquare,
    preparedMaps,
    mapLayoutsByUrl: layoutForActiveMap(
      incoming.mapLayoutsByUrl ?? boardBefore.mapLayoutsByUrl,
      mapUrl,
      {
        mapWidth: incoming.mapWidth ?? boardBefore.mapWidth,
        mapHeight: incoming.mapHeight ?? boardBefore.mapHeight,
        gridSize: incoming.gridSize ?? boardBefore.gridSize,
        mapPixelWidth: incoming.mapPixelWidth ?? boardBefore.mapPixelWidth,
        mapPixelHeight: incoming.mapPixelHeight ?? boardBefore.mapPixelHeight,
        metersPerSquare:
          incoming.metersPerSquare ?? boardBefore.metersPerSquare,
        gridType: incoming.gridType ?? boardBefore.gridType,
      }
    ),
    fogEnabled: incoming.fogEnabled ?? boardBefore.fogEnabled,
    visionRadiusSquares:
      incoming.visionRadiusSquares ?? boardBefore.visionRadiusSquares,
    visionByUserId: incoming.visionByUserId ?? boardBefore.visionByUserId,
    fogExemptUserIds:
      incoming.fogExemptUserIds ?? boardBefore.fogExemptUserIds,
    playerViewsByUserId,
    playerMapView,
    tokens: incoming.tokens ?? boardBefore.tokens,
    drawings: incoming.drawings ?? boardBefore.drawings,
    rulers: incoming.rulers ?? boardBefore.rulers,
    effects: incoming.effects ?? boardBefore.effects,
  };
}