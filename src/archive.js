import './archive.css'
import { createRules } from './rules.js'

const schools = {
  abjuration: 'Abjuration', conjuration: 'Invocation', divination: 'Divination',
  enchantment: 'Enchantement', evocation: 'Évocation', illusion: 'Illusion',
  necromancy: 'Nécromancie', transmutation: 'Transmutation',
}
const damage = { piercing: 'Perforants', slashing: 'Tranchants', bludgeoning: 'Contondants' }
const number = new Intl.NumberFormat('fr-FR')
const normalize = value => value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, ' ').trim()

function collections(catalogue) {
  const { rollWeapon, spells, monsters, blessings } = createRules(catalogue)
  const weapons = Array.from({ length: 6 }, (_, index) => rollWeapon(1, 0, index))
  return [
    {
      title: 'Armes', source: catalogue.weapons, adapted: weapons,
      detail: w => w.damageType ? `${damage[w.damageType]} · ${w.dice} (moy. ${number.format(w.mean)})` : 'Sans dégâts directs',
    },
    {
      title: 'Sorts', source: catalogue.spells, adapted: [...spells,...blessings],
      detail: s => `${schools[s.school]} · ${s.level ? 'Niveau ' + s.level : 'Tour de magie'}`,
    },
    {
      title: 'Créatures', source: catalogue.monsters, adapted: Object.values(monsters),
      detail: m => `${m.hp} PV · Danger ${number.format(m.cr)}`,
    },
  ]
}

export function archive(host, catalogue, close) {
  const groups = collections(catalogue)
  host.innerHTML = `
    <section class="vesper-archive" aria-labelledby="va-title">
      <header>
        <h2 id="va-title">Archives de Vesper</h2>
        <button type="button" class="va-close" aria-label="Fermer les archives" title="Fermer les archives">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>
        </button>
      </header>
      <div class="va-catalogue">
        <div role="tablist" aria-label="Catégories">
          ${groups.map((g, index) => `<button type="button" role="tab" aria-controls="va-panel"
            id="va-tab-${index}">${g.title} <span>${g.source.length}</span></button>`).join('')}
        </div>
        <div role="tabpanel" id="va-panel">
          <div class="va-filter">
            <label class="va-search">
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6"/></svg>
              <input type="search" aria-label="Rechercher dans cette catégorie" placeholder="Rechercher…" autocomplete="off" spellcheck="false">
            </label>
            <label class="va-only"><input type="checkbox">Dans le jeu</label>
          </div>
          <p>Valeurs du SRD 5.1 <em>✦ Adapté pour Vesper</em></p>
          <div class="va-scroll" tabindex="0" role="region" aria-label="Résultats">
            <table>
              <thead><tr><th>Nom d’origine</th><th>Caractéristiques</th><th>Page</th></tr></thead>
              <tbody></tbody>
            </table>
            <div class="va-empty" hidden>Aucune fiche trouvée.</div>
          </div>
        </div>
      </div>
      <div class="va-credits" hidden tabindex="0">
        <h3>Crédits du catalogue</h3>
        <p>Les caractéristiques d’origine proviennent du
          <a href="https://media.wizards.com/2023/downloads/dnd/SRD_CC_v5.1.pdf" target="_blank" rel="noopener noreferrer">SRD 5.1</a>.
          Les numéros de page renvoient à cette édition anglaise.</p>
        <blockquote lang="en"></blockquote>
        <p class="va-changes"></p>
        <a href="https://creativecommons.org/licenses/by/4.0/deed.fr" target="_blank" rel="noopener noreferrer">Consulter la licence CC BY 4.0 en français</a>
      </div>
      <footer>
        <span role="status"></span>
        <button class="va-toggle" type="button">Crédits</button>
      </footer>
    </section>`

  const find = selector => host.querySelector(selector)
  const tabs = [...host.querySelectorAll('[role="tab"]')]
  const search = find('input[type="search"]')
  const only = find('input[type="checkbox"]')
  const rows = find('tbody')
  const status = find('[role="status"]')
  let entries

  function filter() {
    const query = normalize(search.value)
    const matches = entries.filter(r => (!only.checked || r.alias) && r.key.includes(query))
    const result = document.createDocumentFragment()
    for (const row of matches) {
      const tr = document.createElement('tr')
      const name = tr.insertCell()
      name.textContent = row.name
      if (row.alias) {
        const alias = document.createElement('em')
        alias.textContent = row.alias
        name.append(alias)
      }
      tr.insertCell().textContent = row.detail
      tr.insertCell().textContent = row.page
      result.append(tr)
    }
    rows.replaceChildren(result)
    find('.va-scroll').scrollTop = 0
    find('.va-empty').hidden = matches.length > 0
    status.textContent = `${matches.length} fiche${matches.length > 1 ? 's' : ''}`
  }

  function select(index) {
    const group = groups[index]
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === index))
      tab.tabIndex = i === index ? 0 : -1
    })
    find('[role="tabpanel"]').setAttribute('aria-labelledby', tabs[index].id)
    search.value = ''
    entries = group.source.map(row => {
      const alias = group.adapted.find(item => item.id === row.id)?.name
      const detail = group.detail(row)
      const key = normalize([row.name, row.id, alias, detail].join(' '))
      return { ...row, alias, detail, key }
    }).sort((a, b) => Number(!!b.alias) - Number(!!a.alias))
    filter()
  }

  tabs.forEach((tab, index) => {
    tab.onclick = () => select(index)
    tab.onkeydown = e => {
      const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: tabs.length - 1 }[e.key]
      if (next === undefined) return
      e.preventDefault()
      const active = (next + tabs.length) % tabs.length
      select(active)
      tabs[active].focus()
    }
  })
  search.oninput = filter
  only.onchange = filter
  search.onkeydown = e => {
    if (e.key !== 'Escape') e.stopPropagation()
  }
  find('.va-close').onclick = () => close()
  const credits = find('.va-credits')
  const toggle = find('.va-toggle')
  find('blockquote').textContent = catalogue.attribution
  find('.va-changes').textContent = catalogue.changes
  toggle.onclick = () => {
    credits.hidden = !credits.hidden
    find('.va-catalogue').hidden = status.hidden = !credits.hidden
    toggle.textContent = credits.hidden ? 'Crédits' : 'Retour au catalogue'
    if (credits.hidden) find('[aria-selected="true"]').focus()
    else credits.focus()
  }
  select(0)
  tabs[0].focus({ preventScroll: true })
}
