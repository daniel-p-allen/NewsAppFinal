// Banner images for the seeded articles.
//
// These are generated SVGs returned as data URIs, not files. That keeps the
// repository free of binary assets, works with no network (the whole point of
// the demo), and exercises the exact path a real upload uses: ArticleForm
// stores an image as a base64/URI string in the imageData column, and the
// cards and detail page render it straight into an <img src>. A seeded data
// URI proves that path end to end without shipping a single .png.
//
// The look is deliberately plain — a coloured gradient with the topic on it.
// It is demo furniture, not design work.

function escapeText(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function banner(topic, hue) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="240" viewBox="0 0 480 240">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="hsl(${hue}, 68%, 52%)"/>
      <stop offset="1" stop-color="hsl(${(hue + 45) % 360}, 68%, 38%)"/>
    </linearGradient>
  </defs>
  <rect width="480" height="240" fill="url(#g)"/>
  <circle cx="392" cy="56" r="96" fill="hsl(${(hue + 25) % 360}, 80%, 72%)" opacity="0.30"/>
  <circle cx="70" cy="210" r="60" fill="hsl(${(hue + 25) % 360}, 80%, 20%)" opacity="0.25"/>
  <text x="34" y="132" font-family="Segoe UI, Roboto, Helvetica, sans-serif" font-size="30" font-weight="700" fill="#ffffff">${escapeText(topic)}</text>
  <text x="34" y="170" font-family="Segoe UI, Roboto, Helvetica, sans-serif" font-size="15" fill="#ffffff" opacity="0.85">DEV@Deakin</text>
</svg>`;

  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
