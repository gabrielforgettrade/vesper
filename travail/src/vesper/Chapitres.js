// Le scénario « boss » fournit les systèmes communs. Le chapitre choisit
// l'architecture, le gardien, sa table de butin et l'état de progression.
export const CHAPITRES = [
  {
    zone:'Arène des cendres', boss:'Seigneur des cendres', cible:'le Seigneur des cendres',
    type:'boss', ordre:'I', titre:'Le dernier veilleur', couleur:'#eab376',
    fin:'Le Seigneur des cendres est tombé',
  },
  {
    zone:'Lac de Nacre', boss:'Ysilde', cible:'Ysilde', type:'ysilde', ordre:'II',
    titre:'La reine du givre', couleur:'#9ceaff',
    fin:'Le lac a rompu ses chaînes',
    histoire:'Sous la glace, une cloche répond à celle des Veilleurs. Ysilde garde la route qui mène aux derniers jardins.',
    conseil:'Rejoins Ysilde au centre du halo, puis sors des cercles de gel. Fissure exploite sa faiblesse au feu.',
  },
  {
    zone:'Jardin des Ronces', boss:'Orven', cible:'Orven', type:'orven', ordre:'III',
    titre:'Le roi des épines', couleur:'#b6eb9a',
    fin:'Les ronces ont rendu la lumière',
    histoire:'Au-delà des eaux dégelées, les racines ont refermé les portes du jardin. Brise la garde d’Orven pour libérer les Veilleurs.',
    conseil:'Quitte les zones marquées avant l’impact. Reste mobile et profite de sa faiblesse au feu avec Fissure.',
  },
];

export function chapitre(engine) {
  return CHAPITRES[engine.vesperChapter ?? 0];
}

export function etape(saved) {
  if (saved.zone === 'dungeon') return saved.character.refuge.cible ? 'Ossuaire des échos' : 'Crypte';
  const lieu = CHAPITRES[saved.chapter];
  return lieu.zone + ' · ' + (saved.won ? 'Victoire' : lieu.boss);
}
