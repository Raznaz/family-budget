// Geometry of the expense ring, after docs/design/claude-design/Main.dc.html.

const SIZE = 600;
const CENTRE = SIZE / 2;
const OUTER = 130;
const INNER = 82;
/** Where the group buttons sit. */
const SLOTS = 212;
/**
 * A circle drawn as one arc must stop just short of where it starts, and the
 * coordinates need enough digits to keep the two ends apart.
 */
const FULL = Math.PI * 2 - 0.0001;
/** Places around the ring. */
const CAPACITY = 8;

// Angles are clockwise from twelve o'clock.
const point = (radius: number, angle: number) => [
  CENTRE + radius * Math.sin(angle),
  CENTRE - radius * Math.cos(angle),
];
const at = (radius: number, angle: number) =>
  point(radius, angle)
    .map((n) => n.toFixed(3))
    .join(' ');

/**
 * Chooses the groups that get a place around the ring. With more than eight,
 * seven places go to the largest expenses (ties: list order) and the last one
 * is left for "all groups". An open group always gets a place, taking that of
 * the smallest of the seven.
 */
export function pickRing<T extends { id: string }>(
  groups: T[],
  spent: Map<string, number>,
  openId?: string,
) {
  if (groups.length <= CAPACITY) return { shown: groups, hidden: [] as T[] };
  const largest = [...groups]
    .sort((a, b) => (spent.get(b.id) ?? 0) - (spent.get(a.id) ?? 0))
    .slice(0, CAPACITY - 1)
    .map((g) => g.id);
  if (openId && !largest.includes(openId)) largest[largest.length - 1] = openId;
  return {
    shown: groups.filter((g) => largest.includes(g.id)),
    hidden: groups.filter((g) => !largest.includes(g.id)),
  };
}

/**
 * Places one button per value evenly around the ring and draws a slice for
 * each value above zero, with a leader line to its button. The ring is turned
 * so that the slices face their buttons.
 */
export function ringLayout(values: number[]) {
  const step = (Math.PI * 2) / values.length;
  const total = values.reduce((sum, v) => sum + v, 0);

  let from = 0;
  const spans = values
    .map((value, slot) => {
      const width = total ? (value / total) * Math.PI * 2 : 0;
      const span = { slot, from, width };
      from += width;
      return span;
    })
    .filter((s) => s.width > 0);

  const offsets = spans.map((s) => {
    const off = s.from + s.width / 2 - s.slot * step;
    return Math.atan2(Math.sin(off), Math.cos(off));
  });
  const turn = offsets.length
    ? -(Math.min(...offsets) + Math.max(...offsets)) / 2
    : 0;

  return {
    /** Centre of each button, in percent of the square. */
    slots: values.map((_, i) => {
      const [x, y] = point(SLOTS, i * step);
      return {
        x: (x / SIZE) * 100,
        y: (y / SIZE) * 100,
        /** In the upper half the label goes above the badge. */
        up: y < CENTRE - 1,
      };
    }),
    slices: spans.map((s) => {
      const a = s.from + turn;
      const b = a + Math.min(s.width, FULL);
      const middle = (a + b) / 2;
      const big = b - a > Math.PI ? 1 : 0;
      return {
        slot: s.slot,
        arc: `M${at(OUTER, a)}A${OUTER} ${OUTER} 0 ${big} 1 ${at(OUTER, b)}L${at(INNER, b)}A${INNER} ${INNER} 0 ${big} 0 ${at(INNER, a)}Z`,
        line: `M${at(132, middle)}L${at(148, middle)}L${at(SLOTS, s.slot * step)}`,
      };
    }),
  };
}
