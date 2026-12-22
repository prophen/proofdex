export function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function pickFrom<T>(items: T[], seed: number, offset = 0): T {
  return items[(seed + offset) % items.length];
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function svgAvatarDataUri(label: string, seed: number): string {
  const hues = [18, 42, 168, 198, 262, 322];
  const hue = hues[seed % hues.length];
  const initials = label
    .replace(/[^A-Za-z0-9]/g, "")
    .slice(0, 2)
    .toUpperCase() || "PX";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="hsl(${hue} 80% 58%)"/>
        <stop offset="100%" stop-color="hsl(${(hue + 40) % 360} 70% 32%)"/>
      </linearGradient>
    </defs>
    <rect width="256" height="256" rx="48" fill="url(#g)"/>
    <text x="128" y="148" text-anchor="middle" font-family="Georgia, serif" font-size="84" fill="white">${initials}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
