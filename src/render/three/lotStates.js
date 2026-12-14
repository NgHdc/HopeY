// A24 lot models are optional until their asset branch joins this worktree.
export function lotState(view, tileIndex) {
  if (view?.owner?.[tileIndex] == null) return 'empty';
  if (view?.mort?.[tileIndex]) return 'mortgaged';
  const level = Math.max(0, Math.min(5, Math.trunc(Number(view?.houses?.[tileIndex]) || 0)));
  return level === 5 ? 'hotel' : level ? `house-${level}` : 'owned';
}

export function validLotManifest(manifest) {
  const states = new Map(manifest?.states?.map(state => [state.id, state]));
  return manifest?.map === 'vietnam' &&
    ['empty', 'owned', 'mortgaged', 'house-1', 'house-2', 'house-3', 'house-4', 'hotel']
      .every(id => typeof states.get(id)?.file === 'string');
}
