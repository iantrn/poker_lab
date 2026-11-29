/** Reference client table (750 × 411): anchors are the centres of nameplates,
 * measured in percentages of the playable scene. Clockwise from the hero. */
export type SeatPoint = readonly [number, number];
const wide: Record<number, readonly SeatPoint[]> = {
  2:[[50,92],[50,17]],
  3:[[50,92],[18,30],[82,30]],
  4:[[50,92],[13,50],[50,17],[87,50]],
  5:[[50,92],[12,68],[18,29],[82,29],[88,68]],
  6:[[50,92],[12,68],[15,29],[50,17],[85,29],[88,68]],
  7:[[50,92],[18,75],[10,49],[26,18],[74,18],[90,49],[82,75]],
  8:[[50,92],[18,75],[10,49],[23,19],[50,16],[77,19],[90,49],[82,75]],
  9:[[50,92],[18,75],[10,49],[18,24],[39,16],[61,16],[82,24],[90,49],[82,75]]
};
const tall: Record<number, readonly SeatPoint[]> = {
  2:[[50,91],[50,10]],
  3:[[50,91],[22,14],[78,14]],
  4:[[50,91],[17,49],[50,10],[83,49]],
  5:[[50,91],[17,68],[22,13],[78,13],[83,68]],
  6:[[50,91],[17,69],[17,31],[50,10],[83,31],[83,69]],
  7:[[50,91],[17,69],[17,34],[28,10],[72,10],[83,34],[83,69]],
  8:[[50,91],[17,72],[17,50],[17,28],[50,10],[83,28],[83,50],[83,72]],
  9:[[50,91],[17,72],[17,50],[17,28],[28,10],[72,10],[83,28],[83,50],[83,72]]
};
export function seatPoint(index: number, count: number, portrait = false): SeatPoint {
  const point = (portrait ? tall : wide)[count]?.[index];
  if (!point) throw new RangeError("Siège invalide (2 à 9 joueurs)");
  return point;
}
