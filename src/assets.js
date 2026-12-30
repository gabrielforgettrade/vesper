// La version autonome fournit les ressources avant le chargement du module.
const embedded = globalThis.document?.getElementById('vesper-assets')
const bundle = embedded && JSON.parse(embedded.textContent)
if (bundle) {
  // Une seule copie des images sert aux textures 3D et aux feuilles de style.
  const style = document.createElement('style')
  style.textContent = bundle.css.replace(/url\("vesper:([^"]+)"\)/g, (_, path) => `url("${asset(path)}")`)
  embedded.replaceWith(style)
}

export function asset(path) {
  if (!bundle) return path
  if (!Object.hasOwn(bundle.files, path)) throw new Error(`Ressource hors ligne absente (${path})`)
  return bundle.files[path]
}
