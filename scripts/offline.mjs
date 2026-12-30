// Après npm run build, assembler une édition autonome avec node scripts/offline.mjs.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const dist = resolve(process.argv[2] ?? join(root, 'dist'))
const output = resolve(process.argv[3] ?? join(root, '../Vesper.html'))
const mimeTypes = {
  '.json': 'application/json', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg',
  '.png': 'image/png', '.webp': 'image/webp', '.woff': 'font/woff', '.woff2': 'font/woff2',
}

function localPath(ref, relativeTo = '/index.html') {
  const url = new URL(ref, 'https://vesper.local' + relativeTo)
  if (url.origin !== 'https://vesper.local') throw new Error(`Dépendance externe détectée (${ref})`)
  return url.pathname
}

function embed(path) {
  const mime = mimeTypes[extname(path)]
  if (!mime) throw new Error(`Type de ressource inconnu (${path})`)
  return `data:${mime};base64,${readFileSync(join(dist, path), 'base64')}`
}

function inlineCSS(path) {
  const css = readFileSync(join(dist, path), 'utf8')
  return css.replace(/url\(\s*(['"]?)(.*?)\1\s*\)/gi, (full, _, ref) => {
    if (/^(data:|#)/i.test(ref)) return full
    const url = localPath(ref, path)
    files[url] ??= embed(url)
    return `url("vesper:${url}")`
  })
}

// Les textures de pierre ont des noms construits à l’exécution dans world.js.
const resources = [
  '/catalogue.json', '/vallee.png', '/talents.png',
  ...readdirSync(join(dist, 'pierre')).filter(name => name.endsWith('.jpg')).map(name => '/pierre/' + name),
]
const files = Object.fromEntries(resources.map(path => [path, embed(path)]))
const styles = []
const licences = ['three', '@fontsource/cinzel', '@fontsource/alegreya-sans']
  .map(name => readFileSync(join(root, 'node_modules', name, 'LICENSE'), 'utf8')).join('\n\n')

// Le build Vite courant comporte un seul module JS autonome. Refuser un
// changement de découpage qui laisserait des imports inaccessibles via file://.
const chunks = readdirSync(join(dist, 'assets')).filter(name => name.endsWith('.js'))
if (chunks.length !== 1) throw new Error('La version autonome exige un seul module JavaScript.')
const html = readFileSync(join(dist, 'index.html'), 'utf8')
  .replace(/<link\b[^>]*\bhref="([^"]+)"[^>]*>/gi, (tag, ref) => {
    const path = localPath(ref)
    if (tag.includes('rel="stylesheet"')) {
      styles.push(inlineCSS(path))
      return ''
    }
    if (tag.includes('rel="icon"')) return `<link rel="icon" href="${embed(path)}">`
    throw new Error(`Lien non pris en charge (${ref})`)
  })
  .replace(/<script\b[^>]*\bsrc="([^"]+)"[^>]*>\s*<\/script>/gi, (_, ref) => {
    const js = readFileSync(join(dist, localPath(ref)), 'utf8')
    if (!js.includes('vesper-assets')) throw new Error('Le jeu doit utiliser le module assets.js.')
    const payload = JSON.stringify({ files, css: styles.join('\n') }).replaceAll('<', '\\u003c')
    return `<script id="vesper-assets" type="application/json">${payload}</script>
  <script id="vesper-licences" type="text/plain">${licences}</script>
  <script type="module">${js.replace(/<\/script/gi, '<\\/script')}</script>`
  })
if (!html.includes('id="vesper-assets"')) throw new Error('Module principal introuvable.')
writeFileSync(output, html)
console.log(`Version autonome créée dans ${output} (${(Buffer.byteLength(html) / 1048576).toFixed(1)} Mio).`)
