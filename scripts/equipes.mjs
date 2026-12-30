import { spawnSync } from 'node:child_process'
import { lstatSync } from 'node:fs'
import { devNull } from 'node:os'
import { dirname, join } from 'node:path'

const teams = ['crypte', 'gestes', 'butin', 'fluidite']
const usage = 'Usage  node scripts/equipes.mjs [--prepare [crypte|gestes|butin|fluidite]]'

// Toutes les opérations portent sur les références et objets déjà présents.
// Éviter également les téléchargements implicites des clones partiels et de LFS.
const env = {
  ...process.env, GIT_ALLOW_PROTOCOL:'', GIT_NO_LAZY_FETCH:'1',
  GIT_LFS_SKIP_SMUDGE:'1', GIT_TERMINAL_PROMPT:'0', GIT_OPTIONAL_LOCKS:'0',
}
function git(cwd, args, optional = false) {
  const result = spawnSync('git', [
    '-c', 'core.hooksPath=' + devNull, '-c', 'core.fsmonitor=false',
    '-c', 'submodule.recurse=false', ...args,
  ], {cwd, env, encoding:'utf8'})
  if (result.error) throw result.error
  if (optional && result.status === 1) return null
  if (result.status !== 0) throw new Error(result.stderr.trim() || 'Échec de git ' + args[0])
  return result.stdout.replace(/\r?\n$/, '')
}

function revision(root, ref) {
  return git(root, ['rev-parse','--verify','--quiet',ref+'^{commit}'], true)
}

function worktrees(root) {
  // Le format NUL conserve notamment les espaces et accents des chemins.
  return git(root, ['worktree','list','--porcelain','-z']).split('\0\0')
    .filter(Boolean).map(entry => {
      const fields = entry.split('\0')
      return {
        path:fields[0].slice('worktree '.length),
        ref:fields.find(s => s.startsWith('branch '))?.slice('branch '.length),
        stale:fields.some(s => s.startsWith('prunable')),
      }
    })
}

function state(tree) {
  if (tree.stale || !lstatSync(join(tree.path,'.git'), {throwIfNoEntry:false})) return 'dossier manquant'
  const dirty = git(tree.path, ['status','--porcelain=v1','-z','--untracked-files=normal'])
  return dirty ? 'modifié' : 'propre'
}

function main(args) {
  const [mode, selected] = args
  if (args.length === 1 && mode === '--help') return console.log(usage)
  if (args.length && (mode !== '--prepare' || args.length > 2 || (args.length === 2 && !teams.includes(selected)))) {
    throw new Error(usage)
  }
  const root = git(process.cwd(), ['rev-parse','--show-toplevel'])
  const remote = revision(root, 'refs/remotes/origin/vesper/integration')
  const base = remote || revision(root, 'refs/heads/vesper/integration')
  if (!base) throw new Error('Base introuvable. Aucune référence locale à origin/vesper/integration ou vesper/integration.')
  console.log('Base  ' + (remote ? 'origin/' : '') + 'vesper/integration  ' + base)

  const trees = worktrees(root)
  if (mode === '--prepare') {
    for (const name of selected ? [selected] : teams) {
      const branch = 'equipe/' + name
      const ref = 'refs/heads/' + branch
      const path = join(dirname(root), 'vesper-' + name)
      const existing = trees.find(t => t.ref === ref)
      if (existing && !existing.stale && lstatSync(join(existing.path,'.git'), {throwIfNoEntry:false})) continue
      if (existing || trees.some(t => t.path === path) || lstatSync(path, {throwIfNoEntry:false})) {
        console.error(branch + '  Chemin occupé ou dossier enregistré manquant. Vérifiez ' + (existing?.path || path))
        process.exitCode = 1
        continue
      }
      // Ne jamais déplacer une branche existante, même si la base a avancé.
      const target = revision(root,ref) ? [path,branch] : ['--no-track','-b',branch,path,base]
      git(root, ['worktree','add', ...target])
      trees.push({ref,path})
    }
  }

  console.log('Branche           Retard  Avance  État                Chemin')
  for (const name of teams) {
    const branch = 'equipe/' + name
    const ref = 'refs/heads/' + branch
    const tip = revision(root,ref)
    const [behind,ahead] = tip
      ? git(root,['rev-list','--left-right','--count',base+'...'+tip]).split(/\s+/)
      : ['—','—']
    const linked = trees.filter(t => t.ref === ref)
    const path = join(dirname(root),'vesper-'+name)
    const unlinked = lstatSync(path, {throwIfNoEntry:false}) ? 'chemin occupé' : tip ? 'branche seule' : 'à créer'
    for (const tree of linked.length ? linked : [null]) {
      const label = tree ? state(tree) : unlinked
      console.log(branch.padEnd(17),behind.padStart(6),ahead.padStart(7),'',label.padEnd(19),tree?.path || path)
    }
  }
}

try {
  main(process.argv.slice(2))
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
