// Fixed seat identities shared by rings and owner flags until the game supplies view.players[seat].color.
export const PLAYER_COLORS = ['#C93A2B', '#22509E', '#EAB22C', '#44A182'];

export function seatColor(players, seat) {
  return players?.[seat]?.color || PLAYER_COLORS[seat % PLAYER_COLORS.length];
}
