import { SETS, SLOT_BY_ID, SLOT_IDS, rarityInfo } from '../game/Items.js';
import {
  RANK, SLOT, baseName, bonusText, deltaText, describe, itemName, materials, number, sets,
} from './ObjetsFr.js';

const normalize = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, ' ').trim();

function searchText(item) {
  const {lines, powers} = describe(item);
  return normalize([
    itemName(item), baseName(item), SLOT[item.slot], RANK[item.rarity], ...lines,
    ...powers.map(p => p.name), item.relicId ? 'relique' : '', item.hands === 2 ? 'deux mains' : '',
  ].join(' '));
}

function selector(node, parent, label, values, value) {
  const select = node(parent, 'select');
  select.setAttribute('aria-label', label);
  for (const [id, text] of values) node(select, 'option', text).value = id;
  select.value = value;
  return select;
}

function projection(node, parent, {before, after}) {
  const grid = node(parent, 'div', null, 'vv-projection');
  for (const [id, label, percent] of [
    ['dps', 'Dégâts/s estimés'], ['lifeMax', 'Vie maximale'], ['armour', 'Armure'],
    ['critChance', 'Critique', true], ['damageReduction', 'Réduction', true],
    ['potionCharges', 'Potions max.'],
  ]) {
    const from = before[id], to = after[id];
    const unit = percent ? ' %' : '';
    const row = node(grid, 'div');
    node(row, 'small', label);
    node(row, 'span', number(from) + unit);
    if (to !== from) {
      node(row, 'strong', ' → ' + number(to) + unit, to > from ? 'vv-positive' : 'vv-negative');
    }
  }
}

function setChanges(node, parent, item, current, preview) {
  const {plan, sets:future} = preview;
  const ids = new Set([item.set, plan.replaced?.set, plan.bumped?.set]);
  for (const id of ids) {
    const def = SETS[id];
    if (!def) continue;
    const before = current.find(set => set.id === id)?.count ?? 0;
    const after = future.find(set => set.id === id)?.count ?? 0;
    node(parent, 'h4', sets[id] + ' · ' + before + ' → ' + after);
    for (const bonus of def.bonuses) {
      const active = before >= bonus.pieces, next = after >= bonus.pieces;
      const prefix = active === next ? active ? 'Actif' : 'Inactif' : next ? 'Gain' : 'Perte';
      const parts = Object.entries(bonus.stats).map(([stat, value]) => bonusText({stat, value}));
      node(parent, 'div', prefix + ' à ' + bonus.pieces + ' pièces · ' + parts.join(' · '),
        next ? 'vv-positive' : active ? 'vv-negative' : 'vv-muted');
    }
  }
}

// Les contrôles et la sélection restent locaux à cette ouverture de l’arsenal.
// Un tri ne réordonne jamais les cases que la sauvegarde doit restituer.
export function renderArsenal({panel, engine, loot, node, button, selection, sort, onSelect, onSort, onChange}) {
  const progress = loot.progression;
  const atlas = engine.get('hud')?.atlas;
  const root = node(panel, 'div', null, 'vv-arsenal');
  const summary = node(root, 'div', null, 'vv-stats');
  const stats = node(summary, 'div');
  const doses = node(summary, 'small');
  const message = node(summary, 'small', null, 'vv-receipt');
  message.setAttribute('role', 'status');
  const stock = node(summary, 'details');
  node(stock, 'summary', 'Matériaux');
  const list = Object.entries(progress.materials).filter(([, n]) => n > 0)
    .map(([id, n]) => materials[id] + ' × ' + number(n));
  node(stock, 'small', list.join(' · ') || 'Aucun matériau trouvé.');
  const layout = node(root, 'div', null, 'vv-grid');
  const worn = node(layout, 'section', null, 'vv-worn');
  const bag = node(layout, 'section', null, 'vv-bag');
  const info = node(layout, 'section', null, 'vv-detail');
  info.setAttribute('aria-label', 'Fiche et comparaison');
  info.tabIndex = 0;
  info.id = 'vv-item-detail';
  node(worn, 'h3', 'Équipement');
  const equipped = node(worn, 'div', null, 'vv-scroll');
  const count = node(bag, 'h3');
  const controls = node(bag, 'div', null, 'vv-controls');
  const search = node(controls, 'input');
  search.type = 'search';
  search.placeholder = 'Nom, bonus, pouvoir…';
  search.setAttribute('aria-label', 'Rechercher dans le sac');
  const group = selector(node, controls, 'Filtrer le sac', [
    ['all', 'Tout'], ['hand', 'En main'], ['armour', 'Armures'], ['jewel', 'Bijoux'],
    ['relic', 'Reliques'], ['set', 'Ensembles'],
  ], 'all');
  const order = selector(node, controls, 'Trier le sac', [
    ['rarity', 'Rareté'], ['power', 'Puissance'], ['bag', 'Case'],
  ], sort);
  const results = node(bag, 'small', null, 'vv-results');
  results.setAttribute('role', 'status');
  const carried = node(bag, 'div', null, 'vv-scroll');
  const tiles = new Map();
  const index = new Map();
  let items = [], selected = selection;

  function mark(container) {
    const rows = [...container.querySelectorAll('.vv-tile')];
    const current = tiles.get(selected);
    const stop = current && container.contains(current) ? current : rows[0];
    for (const row of rows) {
      row.tabIndex = row === stop ? 0 : -1;
      row.setAttribute('aria-pressed', String(row === current));
    }
  }

  function choose(item) {
    selected = item;
    onSelect(item);
    mark(equipped);
    mark(carried);
    detail(item);
  }

  function caption(item, slot) {
    const label = slot ? SLOT[slot] : RANK[item.rarity];
    const position = !slot && order.value === 'bag' ? ' · Case ' + (item.bagIndex + 1) : '';
    return label + ' · ' + item.ilvl + position;
  }

  function tile(container, item, slot) {
    const name = itemName(item);
    const el = button(container, '', () => choose(item), 'vv-tile');
    tiles.set(item, el);
    el.style.setProperty('--tone', rarityInfo(item.rarity).text);
    el.setAttribute('aria-controls', 'vv-item-detail');
    const icon = atlas?.itemIconURI?.(72, item.icon, item.rarity, 1);
    if (icon) {
      const img = node(el, 'img');
      img.alt = '';
      img.src = icon;
    }
    const box = node(el, 'span', name);
    node(box, 'small', caption(item, slot));
    const hint = [baseName(item), RANK[item.rarity], 'Puissance ' + item.ilvl];
    if (item.hands === 2) hint.push('Deux mains');
    if (item.relicId) hint.push('Relique');
    if (!slot) hint.push('Case ' + (item.bagIndex + 1));
    el.title = hint.join(' · ');
    el.setAttribute('aria-label', [name, slot && SLOT[slot], ...hint].filter(Boolean).join(', '));
    el.onkeydown = event => {
      const rows = [...container.querySelectorAll('.vv-tile')];
      const i = rows.indexOf(el);
      const target = {ArrowUp:i-1, ArrowDown:i+1, Home:0, End:rows.length-1}[event.key];
      if (target == null) return;
      event.preventDefault();
      const next = rows[Math.min(rows.length-1, Math.max(0, target))];
      next.focus();
      next.click();
    };
    return el;
  }

  function filter() {
    const words = normalize(search.value).split(' ').filter(Boolean);
    const visible = items.filter(item => {
      const matches = group.value === 'all' || SLOT_BY_ID.get(item.slot)?.group === group.value ||
        (group.value === 'relic' && item.relicId) || (group.value === 'set' && item.set);
      return matches && words.every(word => index.get(item).includes(word));
    });
    if (order.value === 'rarity') visible.sort((a,b) =>
      rarityInfo(b.rarity).order - rarityInfo(a.rarity).order || b.ilvl - a.ilvl);
    if (order.value === 'power') visible.sort((a,b) => b.ilvl - a.ilvl);
    results.textContent = visible.length + ' / ' + items.length + ' · ↑ ↓ pour parcourir';
    carried.replaceChildren(...visible.map(item => tiles.get(item)));
    if (!items.length) node(carried, 'p', 'Approche du butin et appuie sur G.');
    else if (!visible.length) {
      node(carried, 'p', 'Aucune pièce trouvée.');
      button(carried, 'Tout afficher', () => {
        search.value = '';
        group.value = 'all';
        filter();
        search.focus();
      });
    }
    const wasInBag = items.includes(selected);
    if (wasInBag && !visible.includes(selected)) choose(visible[0] ?? null);
    else if (!selected || !tiles.has(selected)) choose(visible[0] ?? progress.equipped.weapon ?? Object.values(progress.equipped).find(Boolean) ?? null);
    else choose(selected);
    carried.scrollTop = 0;
    if (visible.includes(selected)) reveal(tiles.get(selected));
  }

  function reveal(el) {
    const container = el.parentElement;
    const bounds = container.getBoundingClientRect(), rect = el.getBoundingClientRect();
    if (rect.top < bounds.top) container.scrollTop += rect.top - bounds.top - 3;
    else if (rect.bottom > bounds.bottom) container.scrollTop += rect.bottom - bounds.bottom + 3;
  }

  function refresh() {
    const d = progress.derived;
    stats.textContent = 'Niv. ' + progress.level + ' · ' + number(progress.xp) + ' / ' + number(progress.xpNext) +
      ' XP · ' + number(progress.gold) + ' or · ' + number(d.dps) + ' dégâts/s estimés · ' + number(d.armour) + ' armure';
    doses.textContent = 'Soins · H · ' + (progress.potions.doses.length
      ? progress.potions.doses.map(value => number(value * 100) + ' %').join(' / ') + ' de vie'
      : 'Réserve vide');
    equipped.replaceChildren();
    tiles.clear();
    index.clear();
    for (const slot of SLOT_IDS) {
      const item = progress.equipped[slot];
      if (item) tile(equipped, item, slot);
      else node(equipped, 'div', SLOT[slot] + (slot === 'offhand' && progress.equipped.weapon?.hands === 2
        ? ' · occupée par l’arme' : ' · libre'), 'vv-empty');
    }
    items = progress.inventory.items.filter(Boolean);
    count.textContent = 'Sac · ' + items.length + ' / ' + progress.inventory.capacity;
    const fragment = document.createDocumentFragment();
    for (const item of items) {
      tile(fragment, item);
      index.set(item, searchText(item));
    }
    filter();
    const active = tiles.get(selected);
    if (active && equipped.contains(active)) reveal(active);
    (active ?? search).focus({preventScroll:true});
  }

  function detail(item, target = null) {
    info.replaceChildren();
    info.scrollTop = 0;
    if (!item) { node(info, 'p', 'Sélectionne une pièce à examiner.'); return; }
    const preview = progress.previewEquipment(item, target);
    if (!preview) { node(info, 'p', 'Cette pièce n’est plus disponible.'); return; }
    const {plan, removing, lostDoses, deltas} = preview;
    const head = node(info, 'div', null, 'vv-item-head');
    node(head, 'small', (item.relicId ? 'Relique · ' : '') + RANK[item.rarity] + ' · Puissance ' + item.ilvl);
    node(head, 'h3', itemName(item)).style.color = rarityInfo(item.rarity).text;
    node(head, 'div', baseName(item) + (item.slot === 'weapon' ? item.hands === 2 ? ' · Deux mains' : ' · Une main' : ''));
    if (!removing && ['ring1', 'ring2'].includes(item.slot)) {
      const ring = selector(node, head, 'Emplacement de l’anneau', ['ring1','ring2'].map(id =>
        [id, SLOT[id] + ' · ' + (progress.equipped[id] ? itemName(progress.equipped[id]) : 'libre')]), plan.slot);
      ring.onchange = () => detail(item, ring.value);
      if (target) ring.focus({preventScroll:true});
    } else {
      node(head, 'small', (removing ? 'Porté · ' : 'Destination · ') + SLOT[plan.slot]);
    }
    const replaced = [plan.replaced, plan.bumped].filter(Boolean);
    if (replaced.length) node(head, 'small', 'Retour au sac · ' + replaced.map(itemName).join(' + '));
    if (plan.bumpedSlot === 'weapon') node(head, 'small', 'L’arme à deux mains sera retirée.', 'vv-power');
    if (plan.bumped && plan.bumpedSlot === 'offhand') node(head, 'small', 'L’arme occupera les deux mains.');
    node(info, 'h4', removing ? 'Après retrait' : 'Après échange');
    projection(node, info, preview);
    const {lines, powers, note} = describe(item);
    node(info, 'h4', 'Propriétés');
    for (const line of lines) node(info, 'div', line, 'vv-stat');
    for (const power of powers) {
      const block = node(info, 'div', null, power.dormant ? 'vv-dormant' : 'vv-power');
      node(block, 'strong', power.name + (power.dormant ? ' · Inactif' : ''));
      node(block, 'div', power.text);
    }
    setChanges(node, info, item, progress.sets, preview);
    if (deltas.length) {
      const comparison = node(info, 'details', null, 'vv-deltas');
      node(comparison, 'summary', 'Écarts entre les pièces');
      node(comparison, 'small', 'Hors ensembles et bénédiction. Variations des taux en points de pourcentage.');
      for (const row of deltas) node(comparison, 'div', deltaText(row), row.better ? 'vv-positive' : 'vv-negative');
    }
    if (note) node(info, 'blockquote', note);
    node(info, 'small', 'Valeur · ' + number(item.value) + ' or');
    const actions = node(info, 'div', null, 'vv-actions');
    const notice = node(actions, 'div', null, 'vv-negative');
    notice.setAttribute('role', 'status');
    // Une touche Entrée maintenue ne doit pas autoriser une perte.
    function confirmAction(prompt, label, commit) {
      const previous = notice.textContent;
      const controls = [...actions.children];
      const origin = document.activeElement;
      actions.replaceChildren(notice);
      notice.textContent = prompt;
      const cancel = button(actions, 'Annuler', () => {
        actions.replaceChildren(...controls);
        notice.textContent = previous;
        origin?.focus({preventScroll:true});
      });
      button(actions, label, commit, 'vv-gold');
      cancel.focus({preventScroll:true});
    }
    function finish(text) {
      onChange();
      refresh();
      message.textContent = text;
    }
    function exchange() {
      const ok = removing ? loot.unequip(plan.slot) : loot.equip(item, plan.slot)?.ok;
      if (!ok) {
        notice.textContent = 'Échange impossible. Vérifie la place disponible dans le sac.';
        return;
      }
      if (removing) { group.value = 'all'; search.value = ''; }
      finish((removing ? 'Rangé dans le sac' : SLOT[plan.slot]) + ' · ' + itemName(item));
    }
    const equip = button(actions, removing ? 'Retirer' : 'Équiper', () => {
      if (lostDoses > 0) {
        const lost = progress.potions.doses.slice(-lostDoses).map(value => number(100 * value) + ' %');
        confirmAction('Doses perdues en réduisant la réserve · ' + lost.join(' / '), 'Confirmer l’échange', exchange);
      } else exchange();
    }, 'vv-gold');
    equip.disabled = !plan.ok;
    if (plan.missing) notice.textContent = 'Libère ' + plan.missing + (plan.missing === 1 ? ' case' : ' cases') + ' dans le sac.';
    else if (lostDoses) notice.textContent = 'La réserve sera trop petite pour garder toutes tes doses.';
    if (!removing) button(actions, 'Poser au sol', () => {
      confirmAction('Cet objet au sol sera perdu en changeant de zone ou en rechargeant la partie.', 'Confirmer le dépôt', () => {
        if (!loot.dropFromBag(item)) { notice.textContent = 'Impossible de déposer cet objet.'; return; }
        selected = null;
        finish('Au sol · ' + itemName(item) + ' · G pour ramasser');
      });
    });
  }

  search.onkeydown = event => {
    if (event.key !== 'ArrowDown' || event.isComposing) return;
    const first = carried.querySelector('.vv-tile');
    if (!first) return;
    event.preventDefault();
    first.focus();
    first.click();
  };
  search.oninput = group.onchange = filter;
  order.onchange = () => {
    onSort(order.value);
    for (const item of items) {
      tiles.get(item).querySelector('small').textContent = caption(item);
    }
    filter();
  };
  refresh();
}
