import { VESPER_RELICS } from '../game/Items.js';
import { giftBonus, giftById } from './Dons.js';
import { number } from './ObjetsFr.js';
import { chapitre } from './Chapitres.js';
import { locateRelic } from './Reliques.js';

export function renderVictory({panel, engine, loot, node, button, inspect, close, status, next, prepareTravel}) {
  const progress = loot.progression;
  const gift = giftById(engine.vesperBlessing);
  const {relics} = loot.checkpointCounters();
  const pending = loot.pendingRewards.length;
  const atlas = engine.get('hud')?.atlas;
  const summary = node(panel,'section',null,'vv-victory');
  node(summary,'small','Victoire · Niveau ' + progress.level + ' · ' + number(progress.xp) + ' XP · ' + number(progress.gold) + ' or');
  node(summary,'h3',chapitre(engine).fin);
  if (gift) node(summary,'p',gift.name + ' · ' + giftBonus(gift));
  if (engine.vesperTraining) {
    node(summary,'p','Duel libre gagné sans bénédiction. Les récompenses restent dans cette arène.');
    button(summary,'Retour au titre',()=>location.reload(),'vv-gold');
  }

  if (next) {
    const travel = node(summary,'div',null,'vv-journey');
    travel.style.setProperty('--destination',next.couleur);
    const label = node(travel,'div');
    node(label,'small','Chapitre ' + next.ordre + ' · ' + next.boss);
    node(label,'strong',next.zone);
    button(travel,'Préparer le voyage  ›',prepareTravel).focus({preventScroll:true});
  } else if (!engine.vesperTraining) {
    node(summary,'p','Serment accompli · Les trois gardiens sont tombés. Les Veilleurs peuvent rentrer chez eux.','vv-positive');
  }
  const list = node(summary,'div',null,'vv-rewards');
  for (const id of [...relics].reverse()) {
    const relic = VESPER_RELICS.find(r => r.id === id);
    const {item, state, source, owned} = locateRelic(loot,id);
    const card = node(list,'article');
    node(card,'small',source);
    const heading = node(card,'div',null,'vv-relic');
    const icon = item && atlas?.itemIconURI?.(72, item.icon, item.rarity, 1);
    if (icon) {
      const image = node(heading,'img');
      image.alt = '';
      image.src = icon;
    }
    const text = node(heading,'div');
    node(text,'h4',relic.name);
    node(text,'small',relic.label);
    if (item) node(card,'p',item.power.name + ' · ' + item.power.text);
    node(card,'p',state,owned ? 'vv-positive' : 'vv-power');
    if (owned) button(card,'Examiner dans l’arsenal',()=>inspect(item));
  }

  if (pending) {
    node(summary,'p',pending === 1
      ? 'Rappelle la dernière relique à tes pieds, puis appuie sur G.'
      : 'Rappelle les reliques à tes pieds, puis appuie sur G pour chacune.');
    if (progress.isFull) node(summary,'p','Sac plein. Libère une case dans l’arsenal si la relique ne peut pas être équipée directement.','vv-power');
    button(summary,pending === 1 ? 'Rappeler la relique' : 'Rappeler les ' + pending + ' reliques',()=>{
      loot.recallRewards();
      close();
    },'vv-gold');
  }
  if (!engine.vesperTraining && loot.drops.some(d => !d.picked && !d.reward)) {
    node(summary,'p','Il reste du butin dans l’arène. Avant de quitter, récupère les objets qui t’intéressent. Seules les reliques encore dues restent au sol à la reprise.','vv-power');
  }
  button(summary,'Ouvrir l’arsenal',()=>inspect(null));
  button(summary,'Retour à l’arène',close);
  node(summary,'small',status,'vv-record');
}
