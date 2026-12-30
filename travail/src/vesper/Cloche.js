// Une seule volée par visite, après deux victoires. Les renforts sont des
// ennemis ordinaires. Seul le traitement normal des morts fait avancer le sceau.
export const SEUIL = 6;
export function appelerGarde(engine, kills) {
  if (!engine.vesperLive || engine.vesperTraining || engine.vesperKeepGear ||
      engine.scenario?.name !== 'dungeon' || !Number.isInteger(kills) || kills < 2 || kills >= SEUIL) return 0;
  const hero = engine.get('hero');
  const dungeon = engine.get('dungeon');
  const physics = engine.get('physics');
  const bestiary = engine.get('bestiary');
  if (hero.isDead || !dungeon.active || dungeon.mode !== 'crypt' || physics._rebuildPending) return 0;
  const origin = hero.position;
  const amount = SEUIL - kills;
  const spots = [];
  // Chercher devant le joueur puis sur les côtés. Filtrer le terrain,
  // les accessoires solides et l’espace de marche de chaque sentinelle.
  const yaw = engine.get('camera').thirdPerson
    ? Math.atan2(origin.x - engine.camera.position.x, origin.z - engine.camera.position.z)
    : hero.yaw;
  const occupied = bestiary.entities.filter(e => !e.dead && !e.removeMe);
  function libre(x,z) {
    if (!dungeon.isWalkable(x,z) || dungeon.clearanceAt(x,z) < 0.85 || !physics.isWalkable(x,z)) return false;
    const y = dungeon.floorHeightAt(x,z);
    if (!Number.isFinite(y) || Math.abs(y-origin.y) > 1.1) return false;
    if (physics.travelFraction(origin.x,origin.y+0.85,origin.z,x,y+0.85,z,0.35) < 1) return false;
    if (spots.some(p => Math.hypot(x-p.x,z-p.z) < 1.65)) return false;
    return occupied.every(e => Math.hypot(x-e.position.x,z-e.position.z) > (e.radius || 0.5)+0.95);
  }
  for (const range of [5.5, 4, 6.8]) {
    for (let i=0; i<24 && spots.length<amount; i++) {
      const a = yaw + (i%2 ? -1 : 1)*Math.ceil(i/2)*Math.PI/12;
      const x = origin.x + Math.sin(a)*range, z = origin.z + Math.cos(a)*range;
      if (libre(x,z)) spots.push({x,z});
    }
  }
  if (spots.length < amount) return 0;
  const garde = [];
  for (const spot of spots) {
    const type = garde.length % 2 ? 'hellhound' : 'skeleton';
    const en = bestiary.spawn(type,spot);
    if (!en) {
      // Aucune récompense en cas d’annulation. Éviter un demi-groupe
      // réutilisable à l’infini après une erreur du moteur.
      for (const body of garde) bestiary.despawn(body,true);
      return 0;
    }
    engine.get('director').scaleReinforcement(en);
    garde.push(en);
  }
  return garde.length;
}
