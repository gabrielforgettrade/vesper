import upstreamLicense from '../../LICENSE?raw';
import { VESPER_RELICS } from '../game/Items.js';
import { statLabel } from './ObjetsFr.js';
import { locateRelic } from './Reliques.js';
import catalogue from './data/catalogue.json';
import objets from './data/objets.json';
import './archives.css';

export const weapons = {
  battleaxe: 'Hache de guerre', blowgun: 'Sarbacane', club: 'Gourdin',
  'crossbow-hand': 'Arbalète de poing', 'crossbow-heavy': 'Arbalète lourde',
  'crossbow-light': 'Arbalète légère', dagger: 'Dague', dart: 'Fléchette',
  flail: 'Fléau', glaive: 'Couteau de brèche', greataxe: 'Grande hache',
  greatclub: 'Massue', greatsword: 'Espadon', halberd: 'Hallebarde',
  handaxe: 'Hachette', javelin: 'Javeline', lance: 'Lance de cavalerie',
  'light-hammer': 'Marteau léger', longbow: 'Arc long', longsword: 'Épée longue',
  mace: 'Masse d’armes', maul: 'Maillet', morningstar: 'Morgenstern', net: 'Filet',
  pike: 'Pique', quarterstaff: 'Bâton', rapier: 'Rapière', scimitar: 'Cimeterre',
  shortbow: 'Arc court', shortsword: 'Épée courte', sickle: 'Serpe',
  sling: 'Fronde', spear: 'Lance', trident: 'Trident', 'war-pick': 'Pic de guerre',
  warhammer: 'Marteau de guerre', whip: 'Fouet',
};
const damage = { piercing: 'Perforants', slashing: 'Tranchants', bludgeoning: 'Contondants' };
const schools = {
  abjuration: 'Abjuration', conjuration: 'Invocation', divination: 'Divination',
  enchantment: 'Enchantement', evocation: 'Évocation', illusion: 'Illusion',
  necromancy: 'Nécromancie', transmutation: 'Transmutation',
};
const categories = {
  armor: 'Armure', potion: 'Potion', ring: 'Anneau', rod: 'Sceptre',
  scroll: 'Parchemin', staff: 'Bâton', wand: 'Baguette', weapon: 'Arme magique',
  wondrous: 'Objet merveilleux',
};
const number = new Intl.NumberFormat('fr-FR');
const danger = value => ({ 0.125: '1/8', 0.25: '1/4', 0.5: '1/2' })[value] ?? value;
const normalize = text => text.toLowerCase().normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, ' ').trim();

// Seuls les champs de présentation sont adaptés. Les valeurs restent celles du SRD.
const groups = [
  {
    name: 'Armes', label: 'Arme', entries: catalogue.weapons, filter: 'Tous les dégâts',
    type: row => damage[row.damageType] || 'Sans dégâts',
    stats: row => row.damageType ? row.dice + ' · moyenne ' + number.format(row.mean) : '',
    alias: row => weapons[row.id],
  },
  {
    name: 'Sorts', label: 'Sort', entries: catalogue.spells, filter: 'Toutes les écoles',
    type: row => schools[row.school],
    stats: row => row.level ? 'Niveau ' + row.level : 'Tour de magie',
  },
  {
    name: 'Créatures', label: 'Créature', entries: catalogue.monsters, filter: 'Tous les dangers',
    type: row => 'Danger ' + danger(row.cr),
    stats: row => row.hp + ' PV',
    sortTypes: (a, b) => a.cr - b.cr,
  },
  {
    name: 'Objets magiques', label: 'Objet', entries: objets.items, filter: 'Tous les types',
    type: row => categories[row.category], stats: () => '',
  },
];

// Les six premières armes du jeu partagent une forme de base avec les références
// du SRD. Leurs affixes et leur état ne font pas partie du catalogue.
const relicGroup = {
  name:'Reliques', entries:VESPER_RELICS, filter:'Une ou deux mains',
  type:relic => relic.hands === 2 ? 'Deux mains' : 'Une main',
};
const relicById = new Map(VESPER_RELICS.map(relic => [relic.id,relic]));
const referenceById = new Map(catalogue.weapons.map(row => [row.id,row]));

function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function makeEntry(group, row) {
  const type = group.type(row);
  const stats = group.stats(row);
  const alias = group.alias?.(row);
  const relic = group.entries === catalogue.weapons && relicById.get(row.id);
  const terms = normalize([group.label, row.id, row.name, alias, type, stats,
    relic?.name, relic?.aspect, relic ? 'relique' : '',
    row.school, row.category, row.damageType, 'page', row.page].join(' '));
  return { group, row, type, stats, alias, terms, relic };
}

function renderEntry({ group, row, type, stats, alias, relic }, showRelic) {
  const item = element('li', 'va-entry');
  const title = element('span', 'va-name');
  const original = element('span', '', row.name);
  original.lang = 'en';
  if (alias) {
    title.append(element('span', '', alias), ' ');
    original.className = 'va-original';
  }
  title.append(original);
  if (relic) {
    const link = element('button','va-see-relic','Voir la relique · ' + relic.name);
    link.type = 'button';
    link.addEventListener('click', () => showRelic(relic));
    title.append(link);
  }
  item.append(
    element('span', 'va-label', group.label),
    title,
    element('span', 'va-stats', stats ? type + ' · ' + stats : type),
    element('span', 'va-page', 'p. ' + row.page),
  );
  return item;
}

function readRelic(loot, row) {
  const {item, state, source, owned} = locateRelic(loot, row.id);
  const base = referenceById.get(row.id);
  const type = relicGroup.type(row);
  const terms = normalize([row.name, row.label, row.aspect, row.flavour, type, state,
    source, statLabel(row.bonus.stat), item?.power.text, base?.name, 'page', base?.page].join(' '));
  return {row, item, state, source, owned, base, type, terms};
}

function renderRelic({row, item, state, source, owned, base, type}) {
  const card = element('li','va-relic');
  const head = element('div','va-relic-head');
  head.append(element('h3','',row.name), element('span',owned ? 'va-kept' : '',state));
  card.append(head, element('p','va-kind',row.label + ' · ' + type + (source ? ' · ' + source : '')));
  const power = item ? item.power.text : statLabel(row.bonus.stat) + ' (valeur variable)';
  card.append(element('p','va-effect',row.aspect + ' · ' + power));
  card.append(element('p','va-flavour',row.flavour));
  if (base) {
    const ref = element('small','va-reference','Arme de référence du SRD · ');
    const name = element('span','',base.name);
    name.lang = 'en';
    ref.append(name, ' · p. ' + base.page);
    card.append(ref);
  }
  return card;
}

export function createArchives(loot) {
  const dialog = element('dialog', 'vesper-archives');
  dialog.lang = 'fr';
  dialog.setAttribute('aria-label', 'Archives de Vesper');
  dialog.innerHTML = `
    <section class="va-frame">
      <header class="va-head">
        <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
          <path d="M24 15Q15 9 6 11V36Q16 34 24 40Q32 34 42 36V11Q33 9 24 15V40"/>
          <path d="M3 15V39Q15 37 24 43Q33 37 45 39V15M10 17L19 19M10 22L19 24M10 27L16 28M29 19L38 17M29 24L38 22M32 28L38 27"/>
          <path d="M24 1L25.5 5.5L30 7L25.5 8.5L24 13L22.5 8.5L18 7L22.5 5.5Z" fill="currentColor" stroke="none"/>
        </svg>
        <div><h2>Archives de Vesper</h2><p class="va-edition"></p></div>
        <button type="button" class="va-close" aria-label="Fermer les archives" title="Fermer les archives">
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 2L16 16M2 16L16 2" stroke="currentColor" stroke-width="1.6"/></svg>
        </button>
      </header>
      <div class="va-index">
        <div class="va-groups" role="group" aria-label="Collections"></div>
        <div class="va-tools">
          <select class="va-compact" aria-label="Collection"></select>
          <label class="va-query">
            <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
              <circle cx="8" cy="8" r="5.6"/><path d="M12.5 12.5L18 18"/>
            </svg>
            <input type="search" aria-label="Rechercher par nom, caractéristique ou page" placeholder="Nom, caractéristique ou page…" autocomplete="off" spellcheck="false"/>
          </label>
          <select class="va-types" aria-label="Filtrer les caractéristiques"></select>
        </div>
        <div class="va-meta">
          <div class="va-count" role="status" aria-live="polite" aria-atomic="true"></div>
          <button type="button" class="va-reset" hidden>Tout afficher</button>
        </div>
        <ul class="va-results" tabindex="0" aria-label="Fiches du SRD"></ul>
        <div class="va-empty" hidden><p>Aucune fiche ne correspond.</p>
          <button type="button">Réinitialiser les filtres</button>
        </div>
      </div>
      <article class="va-credits" tabindex="0" hidden>
        <h3>Crédits et licence</h3>
        <p>Les dix reliques, leurs noms, leurs pouvoirs et le parcours du serment ont été conçus pour Vesper. Les correspondances avec les armes du SRD servent à retrouver les fiches de référence.</p>
        <p>Les deux catalogues de Vesper proviennent du <i>System Reference Document 5.1</i> de Wizards of the Coast. Les noms anglais, les pages et les valeurs se rapportent au jeu de rôle sur table. Le contenu jouable et l’équilibrage de cette aventure peuvent différer.</p>
        <p class="va-changes"></p>
        <p>Pour les objets magiques, chaque rubrique conserve son titre, sa page et sa catégorie. Les identifiants, les intitulés français et les filtres ont été ajoutés pour la consultation.</p>
        <h4>Source du PDF</h4><p class="va-source"></p>
        <h4>Attribution · CC BY 4.0</h4>
      </article>
      <footer class="va-foot">
        <span class="va-context"></span>
        <button type="button" class="va-license">Crédits et licence</button>
      </footer>
    </section>`;

  const find = selector => dialog.querySelector(selector);
  const query = find('input');
  const compact = find('.va-compact');
  const types = find('.va-types');
  const results = find('.va-results');
  const credits = find('.va-credits');
  const license = find('.va-license');
  const reset = find('.va-reset');
  const entries = groups.flatMap(group => group.entries.map(row => makeEntry(group, row)))
    .sort((a, b) => a.row.name.localeCompare(b.row.name, 'en'));
  const all = { name: 'Tout le SRD', entries };
  const collections = [all, ...groups, relicGroup];
  let selected = null;
  let disposed = false;
  const edition = find('.va-edition');
  find('.va-changes').textContent = catalogue.changes;
  find('.va-source').textContent = catalogue.source;
  for (const text of new Set([catalogue.attribution, objets.attribution])) {
    const quote = element('blockquote', '', text);
    quote.lang = 'en';
    credits.append(quote);
  }

  const notice = element('blockquote','va-mit',upstreamLicense);
  notice.lang = 'en';
  credits.append(element('h4','','The Ninth Vigil · logiciel d’origine'), notice);

  function showRelic(relic) {
    select(relicGroup,relic.name);
    results.focus({preventScroll:true});
  }

  function filter() {
    const words = normalize(query.value).split(' ').filter(Boolean);
    const live = selected === relicGroup;
    // Relire les exemplaires à chaque ouverture. Seules les fiches SRD sont mises en cache.
    const source = live ? VESPER_RELICS.map(row => readRelic(loot,row)) : entries;
    const matches = source.filter(entry =>
      (live || selected === all || entry.group === selected) &&
      (!types.value || entry.type === types.value) &&
      words.every(word => entry.terms.includes(word)));
    const count = matches.length;
    const unit = live ? 'relique' : 'fiche';
    find('.va-count').textContent = count + ' ' + unit + (count > 1 ? 's' : '') + ' sur ' + selected.entries.length;
    reset.hidden = !count || (!query.value && !types.value);
    results.hidden = !count;
    find('.va-empty').hidden = !!count;
    const fragment = document.createDocumentFragment();
    for (const entry of matches) {
      const result = live ? renderRelic(entry) : (entry.node ??= renderEntry(entry,showRelic));
      fragment.append(result);
    }
    results.replaceChildren(fragment);
    results.scrollTop = 0;
  }

  function select(group, term = '') {
    const live = group === relicGroup;
    if (live || selected === relicGroup) query.value = term;
    selected = group;
    edition.textContent = live ? 'Vesper · Le serment des cendres' : 'SRD 5.1 · ' + entries.length + ' fiches de référence';
    find('.va-context').textContent = live ? 'Une relique du premier champion et de chaque gardien' : 'Valeurs du jeu de rôle sur table';
    results.setAttribute('aria-label',live ? 'Reliques du serment' : 'Fiches du SRD');
    results.classList.toggle('va-relics',live);
    query.placeholder = live ? 'Nom, pouvoir, état…' : 'Nom, caractéristique ou page…';
    query.setAttribute('aria-label',live ? 'Rechercher une relique par nom, pouvoir ou état' : 'Rechercher par nom, caractéristique ou page');
    compact.selectedIndex = collections.indexOf(group);
    tabs.forEach((button, index) => button.setAttribute('aria-pressed', String(collections[index] === group)));
    types.hidden = group === all;
    types.replaceChildren();
    if (!types.hidden) {
      const sortTypes = group.sortTypes || ((a, b) => group.type(a).localeCompare(group.type(b), 'fr'));
      const sorted = group.entries.slice().sort(sortTypes);
      types.add(new Option(group.filter, ''));
      for (const type of new Set(sorted.map(group.type))) types.add(new Option(type, type));
    }
    filter();
  }

  const tabs = collections.map(group => {
    const button = element('button', '', group.name + ' ');
    button.type = 'button';
    button.append(element('span', '', group.entries.length));
    button.addEventListener('click', () => select(group));
    find('.va-groups').append(button);
    compact.add(new Option(group.name + ' (' + group.entries.length + ')'));
    return button;
  });
  compact.addEventListener('change', () => select(collections[compact.selectedIndex]));
  types.addEventListener('change', filter);
  query.addEventListener('input', filter);
  reset.addEventListener('click', () => {
    query.value = '';
    types.value = '';
    filter();
    query.focus();
  });
  find('.va-empty button').addEventListener('click', () => {
    query.value = '';
    select(selected === relicGroup ? relicGroup : all);
    query.focus();
  });

  function showCredits(show) {
    find('.va-index').hidden = show;
    credits.hidden = !show;
    license.textContent = show ? 'Retour aux fiches' : 'Crédits et licence';
    if (show) {
      credits.scrollTop = 0;
      credits.focus();
    }
  }
  license.addEventListener('click', () => showCredits(credits.hidden));

  function notify() {
    document.dispatchEvent(new CustomEvent('vesper:archives', { detail: { visible: dialog.open } }));
  }
  let onVeil = false;
  let escapeHeld = false;
  function open() {
    if (disposed || dialog.open) return;
    if (!selected) select(all);
    else if (selected === relicGroup) filter();
    showCredits(false);
    dialog.showModal();
    if (window.matchMedia('(pointer: fine)').matches) query.focus();
    notify();
  }
  function close() {
    if (!dialog.open) return;
    onVeil = escapeHeld = false;
    dialog.close();
    notify();
  }
  find('.va-close').addEventListener('click', close);
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    close();
  });
  // Attendre le relâchement pour ne transmettre aucune moitié du geste au jeu.
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.isComposing) return;
    escapeHeld = true;
    event.preventDefault();
  });
  dialog.addEventListener('keyup', event => {
    if (event.key !== 'Escape' || !escapeHeld) return;
    escapeHeld = false;
    if (!credits.hidden) {
      showCredits(false);
      license.focus();
    } else if (query === document.activeElement && query.value) {
      query.value = '';
      filter();
    } else close();
  });
  dialog.addEventListener('pointerdown', event => { onVeil = event.target === dialog; });
  dialog.addEventListener('click', event => {
    if (onVeil && event.target === dialog) close();
    onVeil = false;
  });
  // Le moteur écoute le clavier sur window. Laisser les contrôles natifs agir
  // avant d’arrêter la remontée, y compris pour la recherche et le défilement.
  for (const type of [
    'pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'mousedown', 'mousemove',
    'mouseup', 'click', 'dblclick', 'auxclick', 'contextmenu', 'wheel', 'touchstart',
    'touchmove', 'touchend', 'keydown', 'keypress', 'keyup', 'input', 'change',
  ]) dialog.addEventListener(type, event => event.stopPropagation());
  document.body.append(dialog);

  return {
    open, close,
    toggle() { if (dialog.open) close(); else open(); },
    get visible() { return dialog.open; },
    dispose() {
      disposed = true;
      close();
      dialog.remove();
    },
  };
}
