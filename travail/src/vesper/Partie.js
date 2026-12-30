import { campaignReady } from '../game/Scenarios.js';
import { createArchives } from './Archives.js';
import { openSave, campaignFile, readCampaign } from './Sauvegarde.js';
import { CHAPITRES, chapitre, etape } from './Chapitres.js';
import { VESPER_RELICS, rarityInfo } from '../game/Items.js';
import { renderArsenal } from './Arsenal.js';
import { GIFTS, giftById, giftBonus } from './Dons.js';
import { renderVictory } from './Bilan.js';
import { ACTIONS } from './Commandes.js';
import { itemName, number, RANK } from './ObjetsFr.js';
import { renderRefuge } from './Refuge.js';
import { fiche, prime } from './Talents.js';
import { appelerGarde, SEUIL } from './Cloche.js';
import './partie.css';

// Comparer les valeurs du personnage après plafonds et arrondis.
function previewText(gift, before, after) {
  const values = stat => number(before[stat]) + ' → ' + number(after[stat]);
  const range = d => number(d.damage.min) + '–' + number(d.damage.max);
  if (gift.id === 'aid') return 'Vie maximale · ' + values('lifeMax');
  if (gift.id === 'fang') return 'Critique · ' + values('critChance') + ' %' +
    (after.critChance === 100 ? ' (plafond)' : '');
  return 'Dégâts · ' + range(before) + ' → ' + range(after);
}

const node = (parent,tag,text,cls) => {
  const el = document.createElement(tag);
  if (text != null) el.textContent = text;
  if (cls) el.className = cls;
  parent.append(el);
  return el;
};
function button(parent,text,action,cls) {
  const el = node(parent,'button',text,cls);
  el.type = 'button';
  el.addEventListener('click',action);
  return el;
}

// Les scènes de capture du jeu amont restent indépendantes de la partie.
export function installVesper(engine, applyScenario) {
  const loot = engine.get('loot');
  const hero = engine.get('hero');
  const progress = loot?.progression;
  const archives = createArchives(loot);
  const strip = node(document.body,'aside',null,'vv-bar');
  // Un clic sur la barre ne doit pas transformer l’esquive suivante en
  // seconde activation du bouton. Tab conserve la navigation native.
  strip.addEventListener('mousedown', event => {
    if (event.button === 0 && event.target.closest('button')) event.preventDefault();
  });
  const title = node(strip,'strong','Le serment des cendres');
  const goal = node(strip,'div');
  goal.setAttribute('aria-live','polite');
  const nav = node(strip,'nav');
  // L’échelle du bandeau orné dépend de la hauteur de la fenêtre. Le
  // placer entre les commandes et la carte, y compris après redimensionnement.
  const bossBar = document.querySelector('#nona-hud .bossBar');
  const map = document.querySelector('#nona-hud .mmap');
  function frameBar() {
    if (!bossBar || !map) return;
    const left = strip.getBoundingClientRect().right + 14;
    const right = map.getBoundingClientRect().left - 14;
    const width = parseFloat(getComputedStyle(bossBar).width);
    if (!(width > 0)) return;
    const narrow = right - left < Math.min(310, width * 0.65);
    const start = narrow ? 12 : left;
    const end = narrow ? innerWidth - 12 : right;
    const scale = Math.max(0.1, Math.min(1,(end-start)/width));
    const half = width * scale / 2;
    const center = Math.max(start + half, Math.min(innerWidth/2,end - half));
    bossBar.style.left = center + 'px';
    bossBar.style.transformOrigin = 'top center';
    bossBar.style.transform = 'translateX(-50%) scale(' + scale + ')';
    bossBar.style.top = narrow ? Math.max(strip.getBoundingClientRect().bottom,
      map.getBoundingClientRect().bottom) + 8 + 'px' : '';
  }
  const layout = new ResizeObserver(frameBar);
  layout.observe(strip);
  layout.observe(document.documentElement);
  const panel = node(document.body,'dialog',null,'vv-panel');
  panel.setAttribute('aria-labelledby','vv-heading');
  let kills = 0, changing = false, selected = null, sort = 'rarity';
  let clocheSonnee = false;
  let rewardFailed = false;
  const rewardError = 'Attribution interrompue. Sauvegarde suspendue. Recharge pour reprendre la dernière partie enregistrée, si disponible.';
  let pausedByUs = false, arenaFailed = false;
  const off = [];
  // Aucun accès à la sauvegarde pendant un duel libre, même lors d’une victoire.
  const training = !!engine.vesperTraining;
  const storage = training ? {blocked:true} : openSave();
  const notice = node(strip, 'small', null, 'vv-notice');
  notice.setAttribute('role','status');
  let choosing = !!storage.saved, temporary = training, dirty = false, timer = null;

  const unavailable = 'Un module de jeu est indisponible. Sauvegarde suspendue.';
  function modulesReady() {
    return campaignReady(engine) && loot.progression === progress;
  }
  function saveNotice() {
    notice.textContent = rewardFailed ? rewardError : training ? 'Entraînement · sans sauvegarde' : temporary ? 'Partie temporaire · sans sauvegarde'
      : storage.message || (!modulesReady() ? unavailable : '');
    notice.hidden = !notice.textContent;
  }
  function saveLabel() {
    if (rewardFailed) return rewardError;
    if (training) return 'Entraînement · ta campagne reste intacte.';
    if (temporary) return 'Partie temporaire. La sauvegarde existante est protégée.';
    if (storage.message) return storage.message;
    if (!modulesReady()) return unavailable;
    if (arenaFailed) return 'La sauvegarde est suspendue jusqu’à la fin du passage.';
    return storage.savedAt ? 'Dernière sauvegarde locale · ' + new Date(storage.savedAt).toLocaleString('fr-CA')
      : 'Sauvegarde automatique après un gain ou un changement d’équipement.';
  }
  function canWrite() {
    return !temporary && !storage.blocked && canExport();
  }
  function route() {
    return {zone:engine.scenario.name, chapter:engine.vesperChapter, kills, won:engine.vesperVictory, blessing:engine.vesperBlessing};
  }
  function canExport() {
    return !training && !choosing && !changing && !arenaFailed && !rewardFailed &&
      modulesReady() && !engine.vesperKeepGear &&
      (engine.scenario?.name === 'dungeon' || engine.scenario?.name === 'boss');
  }
  function saveNow() {
    clearTimeout(timer);
    timer = null;
    if (!canWrite()) { saveNotice(); return false; }
    const ok = storage.write(loot, route());
    dirty = !ok;
    saveNotice();
    return ok;
  }
  function saveLater(urgent = false) {
    if (!canWrite()) return;
    dirty = true;
    // Le directeur peut encore compléter les dépôts pendant « death ».
    // Attendre la fin de cette pile d’appels avant de figer leur compteur.
    if (urgent) { queueMicrotask(flush); return; }
    // Regrouper les pièces et les matériaux ramassés à la même attaque.
    if (timer === null) timer = setTimeout(saveNow, 450);
  }
  function flush() { if (dirty) saveNow(); }
  function onVisibility() {
    if (!document.hidden) return;
    flush();
    if (!engine.paused && !choosing && !changing && !panel.open && !archives.visible) help();
  }

  function pause() {
    const shouldPause = changing || panel.open || archives.visible;
    if (shouldPause && !engine.paused) {
      pausedByUs = true;
      engine.paused = true;
      engine.input.reset();
    } else if (!shouldPause && pausedByUs) {
      engine.input.reset();
      engine.paused = pausedByUs = false;
    }
  }
  function close() {
    if (choosing || arenaFailed) return;
    if (panel.open) panel.close();
    pause();
  }
  function page(label) {
    panel.replaceChildren();
    const top = node(panel,'header');
    const header = node(top,'h2',label);
    header.id = 'vv-heading';
    if (!choosing && !arenaFailed) button(top,'Fermer  ×',close).disabled = changing;
    if (!panel.open) panel.showModal();
    else {
      panel.scrollTop = 0;
      top.querySelector('button:enabled')?.focus({preventScroll:true});
    }
    pause();
  }
  function clocheDisponible() {
    return !clocheSonnee && kills >= 2 && kills < SEUIL && engine.scenario?.name === 'dungeon';
  }
  function cloche() {
    if (choosing || changing || rewardFailed || !clocheDisponible() || !modulesReady() || hero.isDead) return;
    page('La cloche des Veilleurs');
    const nombre = SEUIL - kills;
    node(panel,'p',nombre === 1 ? 'La dernière sentinelle viendra à toi.' :
      'Affronte ' + nombre + ' sentinelles supplémentaires ici pour ouvrir le sceau.');
    node(panel,'p','La cloche ne sonne qu’une fois par visite. Les ennemis déjà présents restent en combat. Tu peux aussi continuer à explorer la crypte.');
    node(panel,'small','X pour frapper au contact · T pour la visée assistée · Clic droit pour Tourbillon.');
    const status = node(panel,'p');
    status.setAttribute('role','status');
    button(panel,'Sonner la cloche',()=>{
      if (!clocheDisponible() || changing || !panel.open) return;
      const count = appelerGarde(engine,kills);
      if (!count) {
        status.textContent = 'La garde ne peut pas te rejoindre ici. Déplace-toi dans une salle dégagée et réessaie.';
        return;
      }
      clocheSonnee = true;
      quest();
      close();
      engine.bus.emit('ui:toast',{text:'La garde arrive · ' + count,tier:'warn'});
    },'vv-gold');
    button(panel,'Continuer à explorer',close);
  }
  function quest() {
    const arena = engine.scenario?.name === 'boss';
    const won = engine.vesperVictory;
    const gift = giftById(engine.vesperBlessing);
    const rewards = loot?.pendingRewards?.length ?? 0;
    const recovery = rewards ? ' · ' + rewards + (rewards === 1 ? ' relique' : ' reliques') + ' à ramasser avec G' : '';
    if (arena && !won) frameBar();
    title.textContent = rewardFailed ? 'Butin incomplet' : won ? chapitre(engine).zone : arena ? chapitre(engine).titre : 'Le serment des cendres';
    const objective = rewardFailed ? 'Reprise nécessaire'
      : arenaFailed ? 'Passage interrompu · B pour réessayer'
      : won ? (destination() ? 'Victoire · ' + destination().zone + ' accessible' : training ? 'Victoire' : 'Serment accompli')
      : arena ? 'Vaincre ' + chapitre(engine).cible + (gift ? ' · ' + gift.name : '')
      : kills >= SEUIL ? 'Le sceau est ouvert · B pour entrer'
      : 'Vaincre les sentinelles · ' + kills + ' / ' + SEUIL;
    const r = progress?.refuge;
    if (r?.cible && !arena && !rewardFailed) {
      title.textContent = r.vaincu ? 'Ossuaire · Forge ouverte avec M' : 'Écho de ' + fiche('cible',r.cible).name;
    }
    goal.textContent = objective + recovery + (!arena && engine.get('combat')?.assist ? ' · Visée assistée (T)' : '');
    const ring = clocheDisponible();
    passage.hidden = rewardFailed || (!won && !arenaFailed && !ring && (arena || kills < SEUIL));
    passage.textContent = won ? (destination() ? 'Continuer · B' : 'Bilan · B') : arenaFailed ? 'Réessayer · B' : ring ? 'Appeler la garde · B' : 'Choisir le don · B';
  }
  function updatePotions() {
    if (!progress) { potionButton.hidden = true; return; }
    const {count, max} = progress.potions;
    potionButton.textContent = 'Soin · H ' + count + '/' + max;
    potionButton.setAttribute('aria-label', 'Boire une potion avec H. Réserve de ' + count + ' sur ' + max);
    potionButton.title = 'Boire une potion de soin (H)';
  }
  function inventory() {
    if (!progress || hero?.isDead || changing) return;
    updatePotions();
    page('Arsenal d’Aldren');
    renderArsenal({
      panel, engine, loot, node, button, selection:selected, sort,
      onSelect:item => { selected = item; },
      onSort:value => { sort = value; },
      onChange:() => { updatePotions(); saveLater(); },
    });
  }

  // Le premier cadrage de la nouvelle zone précède la reconstruction des
  // obstacles. Les images de stabilisation en pause ne pilotent pas la caméra.
  async function enterZone(zone) {
    await applyScenario(engine, zone);
    clocheSonnee = false;
    const camera = engine.get('camera');
    if (camera?.thirdPerson && !camera.__dead && !camera.failed) camera.snap();
  }

  function refuge() {
    if (!progress || changing || rewardFailed || hero?.isDead || !modulesReady()) return;
    page('Le refuge des Veilleurs');
    renderRefuge({ panel, node, button, progress, kills, engine, depart:ossuaire, commit:()=>{
      updatePotions();
      quest();
      return saveNow() ? ' Sauvegardé.' : ' ' + saveLabel();
    }});
  }
  async function ossuaire(row) {
    const r = progress.refuge;
    if (!row || r.cible || changing || rewardFailed || kills < 1 || engine.scenario?.name !== 'dungeon') return;
    if (canWrite() && !saveNow()) {
      page('Voyage suspendu');
      node(panel,'p',saveLabel());
      return;
    }
    changing = true;
    engine.vesperKeepGear = true;
    r.cible = row.id;
    try {
      page('Ossuaire des échos');
      node(panel,'p','Sur la piste de l’écho de ' + row.name + '…');
      await enterZone('dungeon');
      if (!modulesReady() || !progress.syncHero() ||
          !engine.get('bestiary').entities.some(e=>e.contractTarget === row.id && !e.dead)) {
        throw new Error('Champion absent');
      }
      close();
      quest();
    } catch (err) {
      console.error('[vesper] Ossuaire indisponible',err);
      rewardFailed = true;
      choosing = true;
      saveNotice();
      page('Voyage interrompu');
      node(panel,'p','Le dernier point de reprise est protégé. Recharge la page pour quitter cette zone incomplète.');
      button(panel,'Recharger',()=>location.reload(),'vv-gold');
    } finally {
      changing = false;
      engine.vesperKeepGear = false;
      pause();
      if (!rewardFailed) saveNow();
    }
  }
  async function cross(id) {
    if (changing || engine.vesperVictory || rewardFailed || kills < SEUIL || !progress || hero?.isDead || !giftById(id)) return;
    if (!arenaFailed && engine.scenario?.name !== 'dungeon') return;
    // En cas d’échec, le dernier état stable reste celui de la crypte.
    if (!arenaFailed && canWrite() && !saveNow()) {
      page('Passage suspendu');
      node(panel,'p',saveLabel());
      node(panel,'p','Ton personnage reste dans la crypte. Vérifie la sauvegarde dans le menu de pause avant de réessayer.');
      return;
    }
    changing = true;
    engine.vesperKeepGear = true;
    try {
      engine.vesperBlessing = id;
      progress.recompute();
      page('Le seuil des cendres');
      node(panel,'p','Ouverture du passage…');
      await enterZone('boss');
      if (!modulesReady() || engine.scenario?.name !== 'boss' || !progress.syncHero()) throw new Error(unavailable);
      if (!bossReady())
        throw new Error('Seigneur des cendres absent de l’arène');
      arenaFailed = false;
      close();
      quest();
    } catch (err) {
      console.error('[vesper] Passage interrompu',err);
      changing = false;
      arenaFailed = true;
      quest();
      page('Passage interrompu');
      node(panel,'p','L’arène ne s’est pas ouverte correctement. Réessaie avec la même bénédiction.');
      button(panel,'Réessayer',()=>cross(id),'vv-gold').focus();
      if (!temporary && storage.savedAt) {
        button(panel,'Recharger le dernier point enregistré',()=>location.reload());
      }
    } finally {
      engine.vesperKeepGear = false;
      changing = false;
      pause();
      if (!arenaFailed) saveNow();
    }
  }
  function destination() {
    return !training && engine.vesperVictory ? CHAPITRES[engine.vesperChapter + 1] : null;
  }
  function prepareTravel() {
    const next = destination();
    if (!next || changing || choosing || rewardFailed || hero?.isDead) return;
    page(next.zone);
    node(panel,'p',next.histoire);
    node(panel,'p',next.conseil,'vv-power');
    const weapons = VESPER_RELICS.filter(r => r.chapter === engine.vesperChapter + 1);
    node(panel,'p','Relique de victoire · ' + weapons.map(w => w.name).join(' ou '));
    node(panel,'p','Ton don, ton équipement et les reliques encore dues te suivent. Tu reçois jusqu’à deux potions. Ramasse ton butin ordinaire avant de partir, il restera ici.');
    button(panel,'Partir pour ' + (next.type === 'ysilde' ? 'le lac' : 'le jardin'),()=>travel(next),'vv-gold').focus();
    button(panel,'Retour au bilan',victory);
  }
  function bossReady() {
    const bosses = engine.get('bestiary')?.entities?.filter(e => e.isBoss && !e.dead);
    return bosses?.length === 1 && bosses[0].species === chapitre(engine).type;
  }
  async function travel(next) {
    if (!next || next !== destination() || changing || choosing || rewardFailed || hero?.isDead ||
        !modulesReady() || engine.scenario?.name !== 'boss') return;
    if (canWrite() && !saveNow()) {
      page('Passage suspendu');
      node(panel,'p',saveLabel());
      node(panel,'p','Exporte ta partie dans le menu de pause avant de réessayer.');
      return;
    }
    changing = engine.vesperKeepGear = true;
    try {
      page(next.zone);
      node(panel,'p','Ouverture du passage…');
      engine.vesperChapter++;
      engine.vesperVictory = false;
      await enterZone('boss');
      if (!modulesReady() || !bossReady() || !progress.syncHero()) throw new Error(unavailable);
      progress.addPotion(2);
      selected = null;
      quest();
      updatePotions();
    } catch (err) {
      console.error('[vesper] Voyage interrompu',err);
      choosing = true;
      page('Voyage interrompu');
      node(panel,'p','Le dernier point de reprise est intact. Recharge la page pour le retrouver.');
      button(panel,'Recharger',()=>location.reload(),'vv-gold');
      return;
    } finally {
      changing = engine.vesperKeepGear = false;
      pause();
    }
    saveNow();
    page(next.zone);
    node(panel,'p',next.conseil);
    node(panel,'p','Espace pour esquiver · H pour boire une potion · T pour suivre le boss');
    node(panel,'small',saveLabel());
    button(panel,'Affronter ' + next.boss,close,'vv-gold').focus();
  }

  function victory() {
    flush();
    page('Bilan du serment');
    renderVictory({
      panel, engine, loot, node, button, close, status:saveLabel(), next:destination(), prepareTravel,
      inspect:item => { selected = item; inventory(); },
    });
  }

  function gate() {
    if (changing || choosing || rewardFailed || !progress || hero?.isDead) return;
    if (engine.vesperVictory) return victory();
    if (arenaFailed) return cross(engine.vesperBlessing);
    if (clocheDisponible()) return cloche();
    if (kills < SEUIL || engine.scenario?.name !== 'dungeon') return;
    page('Le don des Veilleurs');
    if (progress.refuge.cible && !progress.refuge.vaincu) {
      node(panel,'p','Entrer dans l’arène abandonnera ton contrat en cours et sa prime.','vv-power');
    }
    node(panel,'p','Choisis une bénédiction pour affronter le Seigneur des cendres. Tu conserves ton sac et ton équipement. Le butin laissé au sol disparaît, sauf les reliques que tu n’as pas encore ramassées.');
    if (loot?.pendingRewards?.length)
      node(panel,'p','Ta relique t’attendra à l’entrée de l’arène. Utilise G pour la ramasser.','vv-power');
    const options = node(panel,'div',null,'vv-gifts');
    for (const gift of GIFTS) {
      const choice = button(options,gift.name,()=>cross(gift.id));
      node(choice,'small',giftBonus(gift));
      const after = progress.previewBlessing(gift.id);
      node(choice,'span',previewText(gift,progress.derived,after));
    }
    node(panel,'small','Aperçu avec ton équipement actuel, hors effets temporaires. Le don reste actif jusqu’à la fin du serment.');
    if (progress.isFull) {
      node(panel,'p','Sac plein. Tu peux libérer de la place dans l’arsenal avant de franchir le seuil.','vv-power');
      button(panel,'Ouvrir l’arsenal',inventory);
    }
  }
  async function continueRun(saved = storage.saved) {
    if (!saved || changing || !choosing) return;
    changing = true;
    page('Reprise du serment');
    node(panel,'p','Retour au dernier seuil…');
    engine.vesperKeepGear = true;
    engine.vesperVictory = saved.won;
    engine.vesperChapter = saved.chapter;
    try {
      if (!modulesReady()) throw new Error(unavailable);
      engine.vesperBlessing = saved.blessing;
      progress.restoreCharacter(saved.character);
      await enterZone(saved.zone);
      const bestiary = engine.get('bestiary');
      if (!modulesReady() || engine.scenario?.name !== saved.zone) throw new Error(unavailable);
      if (saved.zone === 'dungeon' && progress.refuge.cible && !progress.refuge.vaincu &&
          !bestiary.entities.some(e=>!e.dead && e.contractTarget === progress.refuge.cible))
        throw new Error('Écho absent du donjon');
      if (saved.zone === 'dungeon' && !bestiary.entities.some(e => !e.dead))
        throw new Error('Aucune sentinelle dans la crypte');
      const activeBoss = bestiary.entities.some(e => e.isBoss && !e.dead);
      if ((saved.won && bestiary.entities.some(e => !e.dead)) ||
          activeBoss !== (saved.zone === 'boss' && !saved.won) || (activeBoss && !bossReady()))
        throw new Error('État de l’arène incohérent');
      loot.restoreRewards(saved.counters);
      if (!progress.syncHero()) throw new Error('Personnage non synchronisé');
      kills = saved.kills;
      selected = null;
      quest();
      updatePotions();
      choosing = false;
      close();
    } catch (err) {
      // Ne jamais remplacer le point de reprise avec une scène à moitié chargée.
      console.error('[vesper] Reprise interrompue',err);
      choosing = true;
      page('Reprise interrompue');
      node(panel,'p','La sauvegarde reste intacte. Recharge la page pour réessayer ou choisir une partie temporaire.');
      button(panel,'Recharger',()=>location.reload(),'vv-gold');
    } finally {
      engine.vesperKeepGear = false;
      changing = false;
      pause();
    }
  }

  function confirmNewRun() {
    page('Commencer un nouveau serment');
    node(panel,'p','La nouvelle partie remplacera la sauvegarde locale de ce serment. Cette action est définitive.');
    button(panel,'Garder ma sauvegarde',chooseRun,'vv-gold').focus();
    button(panel,'Remplacer et commencer',()=>{
      choosing = false;
      // La crypte initiale est encore intacte tant que le choix est ouvert.
      if (!saveNow()) {
        choosing = true;
        chooseRun();
        return;
      }
      close();
    });
  }

  function chooseRun() {
    const saved = storage.saved;
    page('Le serment des cendres');
    const stage = etape(saved);
    const summary = node(panel,'section',null,'vv-save');
    node(summary,'h3',stage + ' · Niveau ' + saved.character.level);
    const weapon = saved.character.equipped.weapon;
    const gift = giftById(saved.blessing);
    const remaining = saved.counters.pending.length;
    node(summary,'p',saved.kills + ' / 6 sentinelles · ' + number(saved.character.xp) + ' XP · ' + number(saved.character.gold) + ' or');
    const voie = fiche('voie', saved.character.refuge.voie);
    if (voie) node(summary,'p',voie.name + ' · ' + voie.text);
    if (weapon) node(summary,'p',itemName(weapon) + ' · ' + RANK[weapon.rarity]).style.color = rarityInfo(weapon.rarity).text;
    if (gift) node(summary,'p',gift.name + ' · ' + giftBonus(gift));
    if (remaining) node(summary,'p',remaining === 1 ? 'Une relique à récupérer' : remaining + ' reliques à récupérer','vv-power');
    node(summary,'small',saveLabel());
    node(panel,'p',saved.won
      ? (CHAPITRES[saved.chapter + 1] ? 'Appuie sur B dans l’arène pour continuer vers la zone suivante · ' + CHAPITRES[saved.chapter + 1].zone : 'Serment accompli. B ouvre le bilan des trois victoires.')
      : 'Tu reprendras à l’entrée de la zone. Les combats recommencent. Ton sac, ton équipement et les reliques encore dues sont conservés.');
    const resume = button(panel,'Continuer',()=>continueRun(),'vv-gold');
    resume.disabled = !modulesReady();
    if (!resume.disabled) resume.focus();
    button(panel,'Jouer sans sauvegarder',()=>{
      temporary = true;
      choosing = false;
      saveNotice();
      close();
    });
    if (!storage.blocked && modulesReady()) button(panel,'Nouvelle partie',confirmNewRun);
    if (modulesReady()) fileOptions(panel);
  }

  function fileOptions(parent) {
    const files = node(parent,'div',null,'vv-fichier');
    const info = node(files,'small');
    info.setAttribute('role','status');
    const picker = node(files,'input');
    picker.type = 'file';
    picker.accept = '.json,application/json';
    picker.hidden = true;
    const show = msg => { info.textContent = msg; };
    if (canExport()) button(files,'Exporter la partie',()=>{
      if (!canExport()) return;
      try {
        const url = URL.createObjectURL(campaignFile(loot,route()));
        const a = document.createElement('a');
        a.href = url;
        a.download = 'Vesper-Niv' + progress.level + '-' + Date.now() + '.json';
        a.click();
        setTimeout(()=>URL.revokeObjectURL(url),60000);
        show('Export demandé. Conserve le fichier JSON pour reprendre dans un autre navigateur.');
      } catch {
        show('Export impossible. Vérifie l’état de ta partie avant de quitter.');
      }
    });
    const open = button(files,'Ouvrir une copie',()=>picker.click());
    picker.addEventListener('change',async()=>{
      const [file] = picker.files;
      picker.value = '';
      if (!file) return;
      open.disabled = true;
      try {
        const saved = await readCampaign(file);
        if (!panel.open || !files.isConnected || changing || !modulesReady()) return;
        const where = etape(saved);
        const prompt = where + ' · Niveau ' + saved.character.level +
          '. Quitter la partie en cours et ouvrir ce fichier en mode temporaire ? La sauvegarde locale restera intacte. Exporte ta progression avant de quitter la copie.';
        if (!window.confirm(prompt)) return;
        temporary = true;
        choosing = true;
        saveNotice();
        await continueRun(saved);
      } catch {
        if (files.isConnected) show('Fichier incompatible ou endommagé. Partie conservée.');
      } finally {
        open.disabled = false;
      }
    });
    files.append(info);
    if (temporary) show('Partie temporaire. Exporte-la ou adopte-la dans le menu de pause avant de quitter.');
  }

  function help() {
    flush();
    page('Vesper · Pause');
    const guide = node(panel,'div',null,'vv-guide');
    const controls = node(guide,'section');
    node(controls,'h3','Déplacement et visée');
    for (const [keys, action] of [
      ['ZQSD / WASD', 'Se déplacer dans le sens de la caméra.'],
      ['Clic gauche', 'Marcher au sol ou frapper une cible. Maintenir pour enchaîner.'],
      ['X', 'Maintenir pour frapper au contact. Le héros vise un ennemi proche.'],
      ['T', 'Dans la crypte, activer la visée assistée. En arène, suivre le boss. Une rotation manuelle libère le suivi.'],
      ['B', 'Après deux victoires, appeler la garde. À six, choisir le don. Après chaque boss, ouvrir le bilan pour continuer.'],
      ['C', 'Alterner entre troisième personne et vue isométrique.'],
      ['← → / bouton central', 'Tourner en troisième personne. Faire défiler la molette pour zoomer.'],
      ['Page haut / bas', 'Régler la hauteur de vue en troisième personne.'],
      ['V', 'Recentrer derrière le héros sans changer le zoom.'],
      ['G / Alt', 'Ramasser à proximité / afficher plus de butin.'],
      ['H', 'Boire la plus petite dose suffisante.'],
      ['I / J / B', 'Ouvrir le sac / les archives et reliques / le passage ou le bilan.'],
      ['M', 'Refuge · choisir une voie, accepter un contrat, acheter ou forger.'],
      ['F2', 'Photo en troisième personne. Flèches pour cadrer, Maj pour affiner, Page haut / bas pour zoomer, H pour l’interface, Échap pour sortir.'],
      ['Tab / Échap', 'Parcourir les boutons / revenir au jeu.'],
    ]) {
      const row = node(controls,'div');
      node(row,'kbd',keys);
      node(row,'span',action);
    }
    const skills = node(guide,'section');
    node(skills,'h3','Compétences');
    for (const ab of ACTIONS) {
      const row = node(skills,'div');
      node(row,'kbd',ab.input);
      const cell = node(row,'span',ab.name);
      node(cell,'small',ab.usage);
    }
    node(skills,'p','E · frappe lourde. F et R · autres touches pour Fissure.');
    node(panel,'small','Reprise à l’entrée de la zone. Au sol, seules les reliques encore dues sont conservées.');
    const checkpoint = node(panel,'section',null,'vv-save');
    const status = node(checkpoint,'p',saveLabel());
    status.setAttribute('role','status');
    if (temporary && !storage.blocked && canExport()) button(checkpoint,'Adopter cette partie',()=>{
      if (!window.confirm('Activer la sauvegarde automatique de cette partie et remplacer le point de reprise R6 éventuel ? Les anciennes versions restent intactes.')) return;
      temporary = false;
      if (!saveNow()) {
        temporary = true;
        saveNotice();
        status.textContent = storage.message || 'Impossible de sauvegarder. Exporte la copie avant de quitter.';
      } else help();
    });
    if (canWrite()) button(checkpoint,'Sauvegarder maintenant',()=>{
      saveNow();
      status.textContent = saveLabel();
    });
    // L’action de sauvegarde reste visible même dans une fenêtre peu haute.
    guide.before(checkpoint);
    button(checkpoint,'Reprendre',close,'vv-gold');
    button(checkpoint,'Retour au titre',()=>{
      flush();
      if (temporary || !canWrite() || dirty) {
        if (!window.confirm('La progression non enregistrée sera perdue. Retourner au titre ?')) return;
      }
      location.reload();
    });
    if (canExport()) fileOptions(checkpoint);
    panel.querySelector('header button')?.focus({preventScroll:true});
  }
  const passage = button(strip,'Choisir le don · B',gate,'vv-gold');
  const potionButton = button(nav,'Potion',()=>progress?.drinkPotion());
  updatePotions();
  button(nav,'Sac · I',inventory);
  button(nav,'Archives · J',archives.open);
  button(nav,'Refuge · M',refuge);
  button(nav,'Pause',help);
  quest();
  const key = event => {
    if (archives.visible || event.altKey || event.metaKey || event.ctrlKey) return;
    if (changing) { event.stopImmediatePropagation(); event.preventDefault(); return; }
    if (choosing || event.isComposing) return;
    if (arenaFailed && event.code === 'KeyB') {
      event.stopImmediatePropagation();
      event.preventDefault();
      if (!event.repeat) gate();
      return;
    }
    // Conserver la saisie, les raccourcis d’édition et la recherche des listes.
    if (panel.open && event.target?.matches?.('input,select,textarea,[contenteditable]')) {
      if (event.code !== 'Escape') return;
      if (event.target.type === 'search' && event.target.value) {
        event.stopImmediatePropagation();
        event.preventDefault();
        event.target.value = '';
        event.target.dispatchEvent(new Event('input', {bubbles:true}));
        return;
      }
    }
    const action = {KeyM:refuge, KeyI:inventory, KeyJ:archives.open, KeyB:gate, Escape:help}[event.code];
    if (!action) return;
    event.stopImmediatePropagation();
    event.preventDefault();
    if (event.repeat) return;
    if (panel.open) close();
    else action();
  };
  window.addEventListener('keydown',key,true);
  document.addEventListener('vesper:archives',pause);
  panel.addEventListener('cancel',event=>{event.preventDefault(); if(!changing) close();});
  window.addEventListener('pagehide',flush);
  document.addEventListener('visibilitychange',onVisibility);
  off.push(engine.bus.on('vesper:visee',quest));
  off.push(engine.bus.on('vesper:reward-error',()=>{
    rewardFailed = true;
    clearTimeout(timer);
    timer = null;
    saveNotice();
    quest();
  }));
  off.push(engine.bus.on('vesper:kill',({zone,boss,reward,entity})=>{
    if (choosing || changing || rewardFailed || zone !== engine.scenario?.name) return;
    if (zone === 'dungeon') kills = Math.min(SEUIL,kills+1);
    const r = progress.refuge;
    const contrat = zone === 'dungeon' && r.cible && !r.vaincu && entity?.contractTarget === r.cible;
    if (contrat) {
      const gain = prime(fiche('cible',r.cible)).or;
      r.vaincu = true;
      progress.addGold(gain);
      progress.addMaterial('ironShard',2);
      engine.bus.emit('ui:toast',{text:'Contrat rempli · ' + gain + ' or et 2 fers · Forge avec M',tier:'boss'});
    }
    if (boss) engine.bus.emit('ui:toast',{text:'Victoire · B pour le bilan', tier:'boss'});
    quest();
    saveLater(!!reward || !!contrat);
  }));
  off.push(engine.bus.on('loot:pickup',({item})=>{
    if (item?.kind === 'gear') selected = item;
    if (item?.kind === 'gear' || item?.kind === 'potion') updatePotions();
    if (item?.relicId) quest();
    saveLater(!!item?.relicId);
  }));
  off.push(engine.bus.on('vesper:potion',()=>{ updatePotions(); saveLater(); }));
  saveNotice();
  if (choosing) chooseRun();
  function readyDuel() {
    if (!training) return;
    page('Duel libre · Seigneur des cendres');
    node(panel,'p','Esquive les zones de feu avec Espace et attaque à distance avec 3. Au contact, maintiens X pour enchaîner les coups.');
    node(panel,'p','T active ou libère le suivi du boss. H soigne. Échap ouvre la pause.');
    node(panel,'small','Aucun changement dans ta campagne. Le butin et la progression du duel restent ici.');
    button(panel,'Combattre',close,'vv-gold').focus();
    button(panel,'Retour au titre',()=>location.reload());
  }
  return {readyDuel, dispose(){
    flush();
    dirty = false;
    clearTimeout(timer);
    window.removeEventListener('pagehide',flush);
    document.removeEventListener('visibilitychange',onVisibility);
    off.forEach(f=>f());
    window.removeEventListener('keydown',key,true);
    document.removeEventListener('vesper:archives',pause);
    archives.dispose();
    panel.remove();
    layout.disconnect();
    strip.remove();
  }};
}
