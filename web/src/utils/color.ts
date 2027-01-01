/** Mixes "r, g, b" with white: 0 keeps the colour, 1 is white */
export const lighten = (color: string, amount: number) =>
  color
    .split(',')
    .map((part) => Math.round(Number(part) + (255 - Number(part)) * amount))
    .join(', ');
