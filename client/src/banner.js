// A generated SVG banner as a data URI, used for the home-page hero. Same
// technique as the seeded article images (server/seed-images.js): no binary
// asset, no network, works offline. Kept on the client because the hero is a
// fixed piece of page furniture, not content that lives in the database.
export function heroBanner() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="320" viewBox="0 0 1200 320">
  <defs>
    <linearGradient id="h" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="hsl(210, 70%, 48%)"/>
      <stop offset="1" stop-color="hsl(265, 70%, 42%)"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="320" fill="url(#h)"/>
  <circle cx="1040" cy="70" r="150" fill="hsl(235, 80%, 72%)" opacity="0.25"/>
  <circle cx="160" cy="300" r="120" fill="hsl(235, 80%, 20%)" opacity="0.20"/>
  <text x="64" y="150" font-family="Segoe UI, Roboto, Helvetica, sans-serif" font-size="52" font-weight="800" fill="#ffffff">DEV@Deakin</text>
  <text x="66" y="200" font-family="Segoe UI, Roboto, Helvetica, sans-serif" font-size="24" fill="#ffffff" opacity="0.9">Read, ask, and share what you are building.</text>
</svg>`;

  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
