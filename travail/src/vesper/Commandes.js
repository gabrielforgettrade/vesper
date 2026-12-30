import { ABILITIES, BAR } from '../combat/Abilities.js';

// La barre et l’aide utilisent les mêmes définitions que le combat. Chaque
// libellé court tient sur la plaque sous l’icône, même pour le clavier AZERTY.
const legends = {
  combo1: ['Frappe', 'cleave', '#edbd72'],
  whirlwind: ['Tourbillon', 'whirl', '#ff8550'],
  leap: ['Bond', 'leap', '#ffae65'],
  shockwave: ['Fissure', 'quake', '#ff6f43'],
  glaive: ['Glaive de foudre', 'glaive', '#8dd9ff'],
  lance: ['Lance du vide', 'thrust', '#cc95ff'],
  warcry: ['Cri de guerre', 'banner', '#ffe095'],
  dash: ['Esquive', 'dash', '#9fc6ff'],
};
const keys = {mouse0:['CG','Clic gauche'], mouse2:['CD','Clic droit'], Space:['Esp.','Espace']};

export const ACTIONS = BAR.map(id => {
  const ability = ABILITIES[id];
  const code = ability.altKey ?? ability.key;
  const key = code.replace(/^Digit/, '');
  const [short, input] = keys[code] ?? [key, key];
  const [name, glyph, col] = legends[id];
  const cost = ability.cost ?? 0;
  const usage = (cost ? cost + ' zèle' : 'Sans coût') +
    (ability.costPerSecond ? ' + ' + ability.costPerSecond + '/s' : '');
  return {id, name, glyph, col, key:short, input, cost, cd:ability.cooldown, usage};
});
