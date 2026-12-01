// Planet symbols on the chart wheel sit on one ring. Each needs this many degrees of it to itself, so two can never touch.
export const SYMBOL_GAP = 10.5;

/**
 * Where to draw each symbol so that none overlap: bodies that are closer together than SYMBOL_GAP are
 * fanned out evenly around the middle of their group, keeping their order. Takes longitudes sorted
 * ascending and returns the drawing longitude for each. A short line ties each symbol to its true place.
 */
export function spreadSymbols(longitudes, gap = SYMBOL_GAP) {
  const n = longitudes.length;
  if (n < 2) return [...longitudes];
  const room = Math.min(gap, 360 / n);
  // Start just after the widest empty stretch, so no group has to wrap around the end of the list.
  let start = 0; let widest = -1;
  for (let i = 0; i < n; i++) {
    const empty = (longitudes[(i + 1) % n] - longitudes[i] + 360) % 360 || (n === 1 ? 360 : 0);
    if (empty > widest) { widest = empty; start = (i + 1) % n; }
  }
  const base = longitudes[start];
  let groups = Array.from({ length: n }, (_, k) => ({ members: [(start + k) % n], sum: (longitudes[(start + k) % n] - base + 360) % 360 }));
  const centre = (g) => g.sum / g.members.length;
  const half = (g) => ((g.members.length - 1) * room) / 2;
  for (let merged = true; merged;) {
    merged = false;
    for (let g = 0; g < groups.length - 1; g++) {
      const a = groups[g]; const b = groups[g + 1];
      if (centre(b) - half(b) - (centre(a) + half(a)) < room - 1e-9) {
        groups.splice(g, 2, { members: [...a.members, ...b.members], sum: a.sum + b.sum });
        merged = true;
        break;
      }
    }
  }
  const drawn = new Array(n);
  for (const g of groups) g.members.forEach((index, j) => { drawn[index] = (((base + centre(g) - half(g) + j * room) % 360) + 360) % 360; });
  return drawn;
}
