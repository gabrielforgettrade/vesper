import { CHAPITRES } from './Chapitres.js';
import { VESPER_RELICS } from '../game/Items.js';

// Le bilan et les archives consultent les mêmes exemplaires. L’ordre des
// identifiants dans la sauvegarde distingue la garde des gardiens successifs.
export function locateRelic(loot, id) {
  if (!loot?.progression || !loot.checkpointCounters) return {state:'État indisponible'};
  const {relics, champion} = loot.checkpointCounters();
  const index = relics.indexOf(id);
  if (index < 0) {
    const chapter = VESPER_RELICS.find(r => r.id === id)?.chapter ?? 0;
    const finished = relics.length > Number(champion) + chapter;
    if (!finished && chapter) return {state:'À découvrir · ' + CHAPITRES[chapter].zone};
    return {state:finished ? 'Non obtenue pendant ce serment' : 'Non découverte'};
  }

  const source = champion && index === 0 ? 'Champion de la crypte' : CHAPITRES[index - Number(champion)].boss;
  const matches = item => item?.relicId === id;
  const worn = Object.values(loot.progression.equipped).find(matches);
  if (worn) return {item:worn, source, state:'Équipée', owned:true};
  const stored = loot.progression.inventory.items.find(matches);
  if (stored) return {item:stored, source, state:'Dans le sac', owned:true};
  const drop = loot.drops.find(d => !d.picked && matches(d.item));
  if (!drop) return {source, state:'Abandonnée après dépôt'};
  return {item:drop.item, source, state:drop.reward ? 'À ramasser avec G' : 'Déposée au sol · hors sauvegarde'};
}
