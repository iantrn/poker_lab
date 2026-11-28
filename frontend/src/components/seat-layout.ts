/** Normalized visual seats, ordered clockwise from the human at bottom centre.
 * The portrait arrangement preserves the same logical order. */
export type SeatPoint = readonly [number, number];
const wide: Record<number, readonly SeatPoint[]> = {
  2:[[50,88],[50,12]],
  3:[[50,88],[30,12],[70,12]],
  4:[[50,88],[8,50],[50,12],[92,50]],
  5:[[50,88],[25,88],[30,12],[70,12],[75,88]],
  6:[[50,88],[25,88],[24,12],[50,12],[76,12],[75,88]],
  7:[[50,88],[25,88],[8,50],[30,12],[70,12],[92,50],[75,88]],
  8:[[50,88],[25,88],[8,50],[24,12],[50,12],[76,12],[92,50],[75,88]],
  9:[[50,88],[25,88],[8,50],[18,12],[39,12],[61,12],[82,12],[92,50],[75,88]]
};
const tall: Record<number, readonly SeatPoint[]> = {
  2:[[50,91],[50,9]],
  3:[[50,91],[30,9],[70,9]],
  4:[[50,91],[11,50],[50,9],[89,50]],
  5:[[50,91],[11,70],[30,9],[70,9],[89,70]],
  6:[[50,91],[11,70],[11,37],[50,9],[89,37],[89,70]],
  7:[[50,91],[11,70],[11,37],[30,9],[70,9],[89,37],[89,70]],
  8:[[50,91],[11,73],[11,50],[11,27],[50,9],[89,27],[89,50],[89,73]],
  9:[[50,91],[11,73],[11,50],[11,27],[30,9],[70,9],[89,27],[89,50],[89,73]]
};
export function seatPoint(index: number, count: number, portrait = false): SeatPoint {
  const point = (portrait ? tall : wide)[count]?.[index];
  if (!point) throw new RangeError("Siège invalide (2 à 9 joueurs)");
  return point;
}
