/** Many round dots as one path: draw it with a round line cap, the line width is the size of a dot. */
export function dots(points: readonly (readonly number[])[]): string {
  return points.map(([x, y]) => `M${x} ${y}h.01`).join('');
}
