import { mapOf } from '../../core/maps/index.js';

// Never forward the negative layout value: it encodes the hidden district.
export const HIDDEN_TILE = Object.freeze({ type: 'fog' });

export function sceneTiles(view, fallbackMap) {
  if (!Array.isArray(view?.layout)) return fallbackMap.tiles;
  const mapped = mapOf({ map: view.map || fallbackMap.id, layout: view.layout,
    xl: { fests: view.fests || view.xl?.fests || {} } }).tiles;
  return mapped.map((tile, pos) =>
    view.seen?.[pos] === false || view.layout[pos] < 0 ? HIDDEN_TILE : tile);
}

export function hiddenPositions(view) {
  if (!Array.isArray(view?.layout)) return [];
  return view.layout.flatMap((original, pos) =>
    original < 0 || view.seen?.[pos] === false ? [pos] : []);
}
