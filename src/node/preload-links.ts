const FONT_TYPES: Record<string, string> = {
  woff2: 'font/woff2',
  woff: 'font/woff',
  ttf: 'font/ttf',
  otf: 'font/otf',
}
const FONT_PRIORITY = Object.keys(FONT_TYPES)
const FONT_RE = /^(.+?)(?:-[\w-]{8})?\.(woff2|woff|ttf|otf)$/

const IMAGE_RE = /\.(?:png|jpg|jpeg|webp|gif|ico|svg)$/

// Links are inserted as strings: parsing every page into a DOM and serializing
// it back used to take most of the rendering time.
export function renderPreloadLinks(
  indexHTML: string,
  metaAttributes: string[],
  assets: Set<string>,
): string {
  const template = maskScriptsAndComments(indexHTML)
  const headEnd = template.search(/<\/head\s*>|<body[\s>]/i)
  if (headEnd === -1)
    return indexHTML

  const seen = getLinkHrefs(
    template.slice(0, headEnd) + maskScriptsAndComments(metaAttributes.join('')),
  )
  const preferredFonts = getPreferredFonts(assets)
  let links = ''
  assets.forEach(file => {
    if (seen.has(file) || (FONT_RE.test(file) && !preferredFonts.has(file)))
      return
    seen.add(file)
    links += renderPreloadLink(file)
  })
  return indexHTML.slice(0, headEnd) + links + indexHTML.slice(headEnd)
}

// Keeps the length, so indexes in the result match the source
function maskScriptsAndComments(html: string) {
  return html.replace(
    /<!--[\s\S]*?-->|<script\b[\s\S]*?<\/script\s*>/gi,
    match => ' '.repeat(match.length),
  )
}

function getLinkHrefs(html: string) {
  const hrefs = new Set<string>()
  for (const [tag] of html.matchAll(/<link\b[^>]*>/gi)) {
    const match = tag.match(/\shref=(?:"([^"]*)"|'([^']*)')/i)
    if (match)
      hrefs.add((match[1] ?? match[2]).replace(/&amp;/g, '&'))
  }
  return hrefs
}

// A font is usually emitted in several formats (woff2, woff, ttf) as fallbacks.
// Preloading all of them makes the browser download every format, so only the
// best format of each font is preloaded.
function getPreferredFonts(assets: Set<string>) {
  const best = new Map<string, string>()
  assets.forEach(file => {
    const match = file.match(FONT_RE)
    if (!match)
      return
    const [, name, ext] = match
    const current = best.get(name)
    if (!current || FONT_PRIORITY.indexOf(ext) < FONT_PRIORITY.indexOf(current.match(FONT_RE)![2]))
      best.set(name, file)
  })
  return new Set(best.values())
}

function renderPreloadLink(file: string) {
  const href = file.replace(/&/g, '&amp;').replace(/"/g, '&quot;')
  if (file.endsWith('.js'))
    return `<link rel="modulepreload" crossorigin="" href="${href}">`
  if (file.endsWith('.css'))
    return `<link rel="stylesheet" href="${href}" crossorigin="">`
  const font = file.match(FONT_RE)
  if (font)
    return `<link rel="preload" as="font" type="${FONT_TYPES[font[2]]}" href="${href}" crossorigin="">`
  if (IMAGE_RE.test(file))
    return `<link rel="preload" as="image" href="${href}" crossorigin="">`
  return ''
}
