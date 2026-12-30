// Le bilan et les archives consultent les mêmes exemplaires. L’ordre des
// identifiants dans la sauvegarde v1 distingue le champion du boss.
export function locateRelic(loot, id) {
  if (!loot?.progression || !loot.checkpointCounters) return {state:'État indisponible'};
  const {relics, champion} = loot.checkpointCounters();
  const index = relics.indexOf(id);
  if (index < 0) {
    const finished = relics.length > Number(champion);
    return {state:finished ? 'Non obtenue pendant ce serment' : 'Non découverte'};
  }

  const source = champion && index === 0 ? 'Champion de la crypte' : 'Seigneur des cendres';
  const matches = item => item?.relicId === id;
  const worn = Object.values(loot.progression.equipped).find(matches);
  if (worn) return {item:worn, source, state:'Équipée', owned:true};
  const stored = loot.progression.inventory.items.find(matches);
  if (stored) return {item:stored, source, state:'Dans le sac', owned:true};
  const drop = loot.drops.find(d => !d.picked && matches(d.item));
  if (!drop) return {source, state:'Abandonnée après dépôt'};
  return {item:drop.item, source, state:drop.reward ? 'À ramasser avec G' : 'Déposée au sol · hors sauvegarde'};
}
