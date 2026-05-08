export function toHex(rgb: string): string {
  if (rgb === 'transparent') return 'transparent';
  const m = rgb.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!m) return rgb;
  return (
    '#' +
    [m[1], m[2], m[3]]
      .map((n) => parseInt(n, 10).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}
  