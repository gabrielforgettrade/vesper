import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { devNull, tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const cli = fileURLToPath(new URL('../scripts/equipes.mjs',import.meta.url))
const env = {...process.env, GIT_CONFIG_NOSYSTEM:'1', GIT_CONFIG_GLOBAL:devNull}
for (const key of ['GIT_DIR','GIT_WORK_TREE','GIT_COMMON_DIR','GIT_INDEX_FILE','GIT_OBJECT_DIRECTORY','GIT_ALTERNATE_OBJECT_DIRECTORIES']) {
  delete env[key]
}

function fixture(t) {
  // Le dépôt et tous ses dossiers frères sont propres à ce test.
  const dir = mkdtempSync(join(tmpdir(),'vesper équipes '))
  t.after(() => rmSync(dir,{recursive:true,force:true}))
  const root = join(dir,'projet')
  mkdirSync(root)
  const git = (cwd,...args) => execFileSync('git',args,{cwd,env,encoding:'utf8'}).trim()
  git(root,'init','--quiet','--initial-branch=vesper/integration')
  git(root,'config','user.name','Tests Vesper')
  git(root,'config','user.email','tests@example.invalid')
  writeFileSync(join(root,'jeu.txt'),'Vesper')
  git(root,'add','jeu.txt')
  git(root,'commit','--quiet','-m','Base')
  const base = git(root,'rev-parse','HEAD')
  const path = name => join(dir,'vesper-'+name)
  const run = (...args) => spawnSync(process.execPath,[cli,...args],{cwd:root,env,encoding:'utf8'})
  function ok(...args) {
    const result=run(...args)
    assert.equal(result.status,0,result.stderr)
    return result.stdout
  }
  return {dir,root,git,base,path,run,ok}
}

test('le bilan ne crée rien et la préparation hors ligne crée les quatre branches locales', t => {
  const {root,git,base,path,ok}=fixture(t)
  const overview=ok()
  assert.ok(overview.includes('vesper/integration  '+base))
  assert.equal(overview.match(/à créer/g).length,4)
  assert.equal(git(root,'branch','--list','equipe/*'),'')
  assert.ok(!existsSync(path('crypte')))
  const report=ok('--prepare')
  for(const name of ['crypte','gestes','butin','fluidite']) {
    assert.equal(git(path(name),'branch','--show-current'),'equipe/'+name)
    assert.equal(git(path(name),'rev-parse','HEAD'),base)
    assert.ok(report.includes(path(name)))
  }
  assert.equal(report.match(/propre/g).length,4)
  assert.equal(ok('--prepare'),report)
  assert.equal(git(root,'branch','--show-current'),'vesper/integration')
})

test('une seule équipe part de la référence de suivi sans contacter de dépôt distant', t => {
  const {root,git,base,path,ok}=fixture(t)
  git(root,'update-ref','refs/remotes/origin/vesper/integration',base)
  git(root,'commit','--allow-empty','--quiet','-m','Écart local')
  const output=ok('--prepare','crypte')
  assert.ok(output.includes('origin/vesper/integration  '+base))
  assert.equal(git(path('crypte'),'rev-parse','HEAD'),base)
  assert.equal(git(root,'branch','--list','equipe/*'),'+ equipe/crypte')
  assert.equal(existsSync(path('gestes')),false)
})

test('les écarts et les fichiers non suivis sont visibles sans modifier les travaux en cours', t => {
  const {root,git,path,ok}=fixture(t)
  ok('--prepare','gestes')
  const team=path('gestes')
  git(root,'commit','--quiet','--allow-empty','-m','Base avancée')
  for(const n of [1,2])git(team,'commit','--quiet','--allow-empty','-m','Geste '+n)
  const tip=git(team,'rev-parse','HEAD')
  writeFileSync(join(team,'notes.txt'),'brouillon')
  assert.match(ok(),/equipe\/gestes\s+1\s+2\s+modifié/)
  writeFileSync(join(team,'jeu.txt'),'en cours')
  assert.match(ok('--prepare','gestes'),/equipe\/gestes\s+1\s+2\s+modifié/)
  assert.equal(git(team,'rev-parse','HEAD'),tip)
  assert.equal(readFileSync(join(team,'notes.txt'),'utf8'),'brouillon')
  assert.equal(readFileSync(join(team,'jeu.txt'),'utf8'),'en cours')
})

test('une branche seule conserve sa révision et un dossier déplacé reste en place', t => {
  const {dir,root,git,base,path,ok}=fixture(t)
  git(root,'branch','equipe/butin',base)
  git(root,'commit','--quiet','--allow-empty','-m','Nouvelle base')
  assert.match(ok(),/equipe\/butin\s+1\s+0\s+branche seule/)
  ok('--prepare','butin')
  assert.equal(git(path('butin'),'rev-parse','HEAD'),base)
  const moved=join(dir,'Autre emplacement')
  git(root,'worktree','move',path('butin'),moved)
  assert.ok(ok('--prepare','butin').includes(moved))
  assert.ok(!existsSync(path('butin')))
})

test('un chemin occupé ou un dossier enregistré manquant interdit toute réécriture', t => {
  const {root,dir,path,git,run,ok}=fixture(t)
  const file=path('fluidite')
  writeFileSync(file,'à conserver')
  assert.notEqual(run('--prepare','fluidite').status,0)
  assert.equal(readFileSync(file,'utf8'),'à conserver')
  assert.equal(git(root,'branch','--list','equipe/fluidite'),'')
  ok('--prepare','gestes')
  const moved=join(dir,'dossier égaré')
  renameSync(path('gestes'),moved)
  const report=run('--prepare','gestes')
  assert.notEqual(report.status,0)
  assert.match(report.stdout,/dossier manquant/)
  assert.ok(!existsSync(path('gestes')))
  assert.ok(existsSync(join(moved,'jeu.txt')))
})

test('une équipe inconnue, un argument en trop ou une base absente ne crée rien', t => {
  const {root,git,run}=fixture(t)
  for(const args of [['--prepare','../hors-lot'],['--prepare','butin','gestes'],['--push']]) {
    const result=run(...args)
    assert.notEqual(result.status,0)
    assert.match(result.stderr,/Usage/)
  }
  git(root,'branch','-m','autre')
  const result=run('--prepare')
  assert.notEqual(result.status,0)
  assert.match(result.stderr,/Base introuvable/)
  assert.equal(git(root,'branch','--list','equipe/*'),'')
})
