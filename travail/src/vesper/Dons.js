// Les identifiants appartiennent au format de sauvegarde v1. Les bonus sont
// appliqués au même panier de statistiques que les affixes, avant les plafonds.
export const GIFTS = [
  {id:'aid', name:'Égide', stats:{life:40}, unit:'points de vie de base'},
  {id:'fang', name:'Œil du guet', stats:{critChance:8}, unit:'points de chance critique'},
  {id:'brand', name:'Lame sacrée', stats:{damagePct:12}, unit:'points de bonus aux dégâts'},
];

export const giftById = id => GIFTS.find(gift => gift.id === id);

export const giftBonus = gift => '+' + Object.values(gift.stats)[0] + ' ' + gift.unit;
