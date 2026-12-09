// Fixed seat identities shared by rings and owner flags until the game supplies view.players[seat].color.
export const PLAYER_COLORS = ['#C93A2B', '#467FA6', '#D9A434', '#3E7F64'];

export function seatColor(players, seat) {
  return players?.[seat]?.color || PLAYER_COLORS[seat % PLAYER_COLORS.length];
}
