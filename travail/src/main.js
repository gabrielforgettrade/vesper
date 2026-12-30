import { installerPhoto } from './vesper/Photo.js';
import { installVesper } from './vesper/Partie.js';
import { Engine } from './core/Engine.js';
import { loadModules } from './game/modules.js';
import { applyScenario, SCENARIOS } from './game/Scenarios.js';

/** What the live game boots into when no ?shot= is given. */
const DEFAULT_SCENARIO = 'dungeon';

const params = new URLSearchParams(location.search);
const headless = params.has('headless');
const container = document.getElementById('app');

/* ---------- loading veil ---------- */
const veil = document.createElement('div');
veil.style.cssText = `position:fixed;inset:0;z-index:2147483646;pointer-events:none;display:flex;align-items:center;
  justify-content:center;flex-direction:column;gap:18px;
  background:radial-gradient(ellipse at 50% 45%,#141017 0%,#08070b 55%,#000 100%);
  color:#b99a63;letter-spacing:.34em;font-size:13px;text-transform:uppercase;
  transition:opacity .9s ease;font-family:Georgia,serif`;
veil.innerHTML = `<div style="font-size:30px;letter-spacing:.5em;color:#c9a86a;
    text-shadow:0 0 34px rgba(190,120,40,.6),0 2px 0 #000">VESPER</div>
  <div style="letter-spacing:.18em">Le Serment des Cendres</div>
  <div id="ldbar" style="width:340px;height:2px;background:#241d17;position:relative;overflow:hidden">
    <div id="ldfill" style="position:absolute;inset:0 100% 0 0;
      background:linear-gradient(90deg,#6b3d12,#d99a3c,#f3d08a);transition:right .25s ease"></div>
  </div>
  <div id="ldtxt" style="opacity:.5;font-size:10.5px">Préparation du monde</div>`;
document.body.appendChild(veil);

const engine = new Engine(container);
engine.vesperLive = !headless && !params.has('shot') && !params.has('scenario');
engine.vesperTraining = engine.vesperLive && document.documentElement.dataset.run === 'duel';
engine.photoStart = engine.vesperLive && params.get('photo') === '1';
engine.vesperKeepGear = false;
engine.vesperBlessing = null;
engine.vesperChapter = 0;
engine.vesperVictory = false;
if (engine.vesperLive) engine.input.userActed = true;
window.engine = engine;

const loading = {
  assets:'Matières et lumières', sky:'Ciel', lighting:'Flammes', terrain:'Sous-sol',
  water:'Eaux', dungeon:'Crypte', props:'Vestiges', town:'Sanctuaire', weather:'Brume',
  hero:'Aldren', bestiary:'Bestiaire', ai:'Sentinelles', combat:'Combat', physics:'Collisions',
  loot:'Butin', director:'Rencontres', camera:'Caméra', vfx:'Effets', decals:'Marquages',
  audio:'Ambiances', hud:'Interface', render:'Éclairage de la crypte',
};
const setProgress = (p, label) => {
  const f = veil.querySelector('#ldfill');
  const t = veil.querySelector('#ldtxt');
  if (f) f.style.right = `${Math.max(0, 100 - p * 100).toFixed(1)}%`;
  if (t && label) t.textContent = (Object.hasOwn(loading, label) ? loading[label] : label) + ' · ' + Math.round(100 * p) + ' %';
};

const boot = (async () => {
  const { loaded, missing } = await loadModules(engine, (p, id) => setProgress(p * 0.4, id));
  console.info(`[nona] modules loaded: ${loaded.join(', ') || '(none)'}`);
  if (missing.length) console.info(`[nona] modules pending: ${missing.join(', ')}`);

  await engine.initAll((p, id) => setProgress(0.4 + p * 0.55, id));

  // A scenario is what configures fog, exposure, biome, weather, and spawns.
  // Without one every module sits in its raw constructed default, which renders
  // as an unlit, unfogged, un-graded mess. The harness applies one explicitly;
  // the live game must too.
  const requested = params.get('shot') ?? params.get('scenario');
  /* Own-property check, NOT a truthiness test. `SCENARIOS['toString']` is the
     inherited Object.prototype function, which is TRUTHY — so `?shot=toString`
     passed this gate and the game booted into a scenario that does not exist.
     The truthiness form also accepted `constructor`, `valueOf` and every other
     inherited member. `Object.hasOwn` is the check that means what it says. */
  const startScenario = (requested && Object.hasOwn(SCENARIOS, requested)) ? requested : engine.vesperTraining ? 'boss' : DEFAULT_SCENARIO;
  setProgress(0.98, startScenario === 'boss' ? 'Arène' : 'Crypte');
  try {
    await applyScenario(engine, startScenario);
    if (engine.vesperLive && !engine.get('bestiary').entities.some(e => !e.dead && (engine.vesperTraining ? e.isBoss : !e.isBoss))) {
      throw new Error('Adversaire absent de la zone initiale');
    }
  } catch (e) {
    console.error('[nona] scenario failed', e);
    if (engine.vesperLive) throw e;
  }

  // Warm shader compilation so the first real frames aren't a hitch.
  if (!engine.vesperLive && !engine.quality.eco && !engine.photoStart) {
    try { engine.renderer.compile(engine.scene, engine.camera); } catch {}
  }

  if (engine.vesperLive) {
    const photo = installerPhoto(engine);
    engine.vesper = installVesper(engine, applyScenario);
    if (engine.photoStart) photo.open();
    else if (engine.vesperTraining) engine.vesper.readyDuel();
    engine.photoStart = false;
  }
  setProgress(1, 'Entrer');
  if (!headless) {
    veil.style.opacity = '0';
    setTimeout(() => veil.remove(), 950);
    engine.start();
  } else {
    veil.remove();
  }
  // Failsafe: the veil must never outlive boot. If a transition never fires or a
  // hot-reload interrupts the timer above, this still clears it.
  setTimeout(() => veil.isConnected && veil.remove(), 4000);
  return { loaded, missing, scenario: startScenario };
})();

/* ---------- screenshot harness contract ---------- */
window.__NONA__ = {
  ready: false,
  version: '1.0.0',
  engine,
  async step(frames = 1, dt = 1 / 60) {
    await engine.step(frames, dt);
  },
  async scenario(name) {
    return applyScenario(engine, name);
  },
  stats() {
    return engine.profiler.snapshot();
  },
  modules() {
    return Array.from(engine._modules.keys());
  },
};

boot
  .then(({ loaded, missing }) => {
    window.__NONA__.loaded = loaded;
    window.__NONA__.missing = missing;
    window.__NONA__.ready = true;
  })
  .catch((e) => {
    console.error('[nona] boot failed', e);
    if (engine.vesperLive) {
      engine.paused = true;
      veil.style.opacity = '1';
      veil.style.pointerEvents = 'auto';
      veil.style.zIndex = '2147483647';
      veil.style.padding = '1.5rem';
      veil.style.letterSpacing = '.08em';
      veil.style.textAlign = 'center';
      veil.setAttribute('role', 'alert');
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.textContent = 'Recharger';
      retry.addEventListener('click', () => location.reload());
      veil.replaceChildren('Ouverture de la crypte interrompue. Recharge pour réessayer.', retry);
      retry.focus();
    }
    window.__NONA__.error = String(e?.stack ?? e);
    window.__NONA__.ready = true; // let the harness capture the failure state
  });
