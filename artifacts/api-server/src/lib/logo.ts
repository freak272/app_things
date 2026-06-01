const THEME_HEX: Record<string, { bg: string; bg2: string }> = {
  amber:  { bg: "#f59e0b", bg2: "#d97706" },
  red:    { bg: "#ef4444", bg2: "#dc2626" },
  blue:   { bg: "#3b82f6", bg2: "#2563eb" },
  green:  { bg: "#22c55e", bg2: "#16a34a" },
  purple: { bg: "#a855f7", bg2: "#9333ea" },
  orange: { bg: "#f97316", bg2: "#ea580c" },
  indigo: { bg: "#6366f1", bg2: "#4f46e5" },
};

const TYPE_SHAPES: Record<string, string> = {
  restaurant: `<path d="M38 28 Q38 20 50 20 Q62 20 62 28 L60 52 Q60 56 56 56 L44 56 Q40 56 40 52 Z" fill="rgba(255,255,255,0.25)"/>
               <rect x="47" y="55" width="6" height="18" rx="3" fill="rgba(255,255,255,0.25)"/>`,
  shop:       `<rect x="26" y="38" width="48" height="32" rx="4" fill="rgba(255,255,255,0.2)"/>
               <path d="M26 38 L36 24 L64 24 L74 38 Z" fill="rgba(255,255,255,0.25)"/>
               <rect x="42" y="52" width="16" height="18" rx="2" fill="rgba(255,255,255,0.3)"/>`,
  service:    `<circle cx="50" cy="44" r="20" fill="rgba(255,255,255,0.2)"/>
               <path d="M42 44 L47 49 L58 38" stroke="rgba(255,255,255,0.8)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
};

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/);
  if (words.length === 1) return words[0]!.slice(0, 2).toUpperCase();
  return (words[0]![0]! + words[1]![0]!).toUpperCase();
}

export function generateSVGLogo(
  name: string,
  themeColor = "indigo",
  type = "restaurant",
): string {
  const { bg, bg2 } = THEME_HEX[themeColor] ?? THEME_HEX.indigo!;
  const initials = getInitials(name);
  const shape = TYPE_SHAPES[type] ?? TYPE_SHAPES.restaurant!;
  const fontSize = initials.length === 1 ? 42 : 34;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="400" height="400">
  <defs>
    <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:${bg}"/>
      <stop offset="100%" style="stop-color:${bg2}"/>
    </linearGradient>
    <clipPath id="c"><rect width="100" height="100" rx="22"/></clipPath>
  </defs>
  <rect width="100" height="100" rx="22" fill="url(#g)"/>
  <g clip-path="url(#c)" opacity="0.5">${shape}</g>
  <text x="50" y="${52 + fontSize * 0.35}" text-anchor="middle" fill="white"
    font-family="system-ui,-apple-system,BlinkMacSystemFont,sans-serif"
    font-size="${fontSize}" font-weight="800" letter-spacing="-1">${initials}</text>
</svg>`;

  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}
