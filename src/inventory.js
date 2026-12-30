import './inventory.css'

const qualities=['Commune','Magique','Rare','Légendaire']
const colors=['#e0d7c0','#75ceff','#f5bf55','#ff884d']
const metal='#d9ae65'
const potion=`<svg viewBox="0 0 38 46" aria-hidden="true" fill="none" stroke="#c69c5f" stroke-width="1.6">
  <path fill="#936944" d="M14 2h10v7H14z"/>
  <path fill="#35201b" d="M13 9h12v7C42 25 34 43 19 43S-4 25 13 16Z"/>
  <path fill="#ba2221" stroke="#ea7350" d="M7 25q5-3 12 0t12 0c4 16-22 19-24 3z"/>
  <path stroke="#f7d292" d="M11 9h16m-14 5h12M10 31q2 5 6 5"/>
  <path fill="#d5a761" stroke="#832515" d="M19 19l4 6-4 6-4-6z"/>
</svg>`
const check='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8l4 4 8-9" fill="none" stroke="currentColor" stroke-width="2"/></svg>'

function weaponIcon({kind,id}) {
  const heavy=['maul','greatsword','greataxe'].includes(id)
  const shaft=`
    <path fill="#604024" d="M-2 10h4v57h-4z"/>
    <path d="M-4 42h8m-7 5 6-3m-6 7 6-3m-6 7 6-3m-6 7 6-3m-6 7 6-3" stroke="#bc8a47"/>
    <path fill="#b07c38" d="M0 63 4 67 0 71-4 67Z"/>`
  const axeSide=`<path d="M0 12Q12 13 17 2q18 15 3 36Q14 22 0 22Z" fill="#83693f"/>
    <path d="M17 2q9 19 0 30l3 6Q35 16 17 2Z" fill="#efd59b"/>
    <path d="M3 17l13-3-2 7-11-3z" fill="#35291d"/>`
  const heads={
    sword:`<g transform="scale(${heavy?1.28:1} 1)">
      <path fill="#b68847" d="M0-4 5 8 4 45h-8L-5 8Z"/>
      <path fill="#f4da9e" stroke="#ffe4ab" d="M0-4V44h-4L-5 8Z"/>
      <path stroke="#644220" d="M0 11V41"/>
      <path fill="#b8894b" d="M0 48 12 44 16 37 10 41 0 40 -10 41 -16 37 -12 44Z"/>
      <path fill="#543723" d="M0 35 5 42 0 48-5 42Z"/>
    </g>`,
    axe:`${axeSide}${heavy?`<g transform="scale(-1 1)">${axeSide}</g>`:'<path d="M-3 13-21 8-15 18-3 22Z" fill="#ac874e"/>'}
      <path d="M0 1 4 11 3 27H-3L-4 11Z" fill="#c08946"/>
      <path d="M0 11 3 16 0 21 -3 16Z" fill="#5a3622"/>`,
    mace:`<g transform="scale(${heavy?1.15:1} ${heavy?1.15:1})">
      <path d="M0 4 5 9H19V26H5L0 32-5 26H-19V9H-5Z" fill="#765334"/>
      <path d="M-21 6h7v23h-7z M14 6h7v23h-7z" fill="#c49a5a"/>
      <path d="M-12 11h24m0 12h-24" stroke="#f3cf8d"/>
      <path d="M0 6 9 17 0 28-9 17Z" fill="#a77539"/>
      <path d="M0 11 4 17 0 23-4 17Z" fill="#2f2b27"/>
    </g>`
  }
  return `<svg class="vi-arm" viewBox="0 0 80 80" aria-hidden="true" stroke="${metal}" stroke-linejoin="round" stroke-width="1.45">
    <g transform="translate(40 40) rotate(42) translate(0 -34)">${shaft}${heads[kind]}</g></svg>`
}

const stats=[
  ['damage','Dégâts par coup', n=>n, ''],
  ['cooldown','Délai entre les coups', n=>Math.round(n*1000)/1000, ' s'],
  ['crit','Chance de critique', n=>Math.round(n*100), ' %'],
  ['leech','Vol de vie', n=>n, ' PV'],
]
function comparison(before,after,active) {
  return `<table>
    ${active?'':`<thead><tr><th scope="col">Attribut</th><th scope="col">Équipée</th><th scope="col">Choisie</th><th scope="col">Écart</th></tr></thead>`}
    <tbody>${stats.map(([key,label,value,unit])=>{
      const a=value(before[key]), b=value(after[key]), delta=b-a
      const better=key==='cooldown'?delta<0:delta>0
      const change=delta===0?'':better?'vi-up':'vi-down'
      const deltaUnit=key==='crit'?(Math.abs(delta)===1?' pt':' pts'):unit
      const diff=delta===0?'—':(delta>0?'+':'−')+Math.abs(delta).toLocaleString('fr-FR')+deltaUnit
      return `<tr><th scope="row">${label}</th>
        ${active?'':`<td>${a.toLocaleString('fr-FR')}${unit}</td>`}
        <td class="vi-value">${b.toLocaleString('fr-FR')}${unit}</td>
        ${active?'':`<td class="${change}">${diff}</td>`}</tr>`
    }).join('')}</tbody></table>`
}

function effectNote(effect,label) {
  const note=document.createElement('div')
  note.className='vi-effect'
  const title=document.createElement('b')
  title.textContent=label+' · '+effect.name
  note.append(title,' ',effect.description)
  return note
}

export function inventory(host,game,close) {
  const p=game.player
  const victory=game.result==='victory'
  const ratio=(n,max)=>Math.max(0, Math.min(n/max,1))*100
  const meter=(n,max,type)=>`<div class="vi-meter vi-${type}"><i style="width:${ratio(n,max)}%"></i></div>`
  host.innerHTML=`
    <section class="vesper-inventory" aria-label="Inventaire">
      <header>
        <h2>Inventaire</h2>
        <button type="button" class="vi-close" aria-label="Fermer l’inventaire">
          <svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="1.6"><path d="M5 5l14 14M5 19 19 5"/></svg>
        </button>
      </header>
      <div class="vi-scroll">
        <div class="vi-profile">
          <div class="vi-portrait" aria-hidden="true"></div>
          <div class="vi-identity">
            <div class="vi-pair"><strong>Aldren</strong><span>Niveau ${p.level}</span></div>
            ${meter(p.xp,p.stats.need,'xp')}
            <span>${p.xp} / ${p.stats.need} XP</span>
          </div>
          <div class="vi-vitals">
            <div class="vi-pair">Vie <span>${Math.ceil(p.hp)} / ${p.stats.maxHp}</span></div>
            ${meter(p.hp,p.stats.maxHp,'hp')}
            <div class="vi-pair">Mana <span>${Math.ceil(p.mp)} / ${p.stats.maxMp}</span></div>
            ${meter(p.mp,p.stats.maxMp,'mp')}
          </div>
          <div class="vi-flask">${potion}<span>${p.potions} potion${p.potions>1?'s':''}</span></div>
        </div>
        <div class="vi-columns">
          <div class="vi-bank">
            <div class="vi-pair"><h3>Armes</h3><span>${p.bag.length} / 8</span></div>
            <div class="vi-slots" role="group" aria-label="Armes ramassées"></div>
            <div class="vi-hand" aria-live="polite"></div>
          </div>
          <div class="vi-detail" aria-live="polite"></div>
        </div>
        ${victory?'':`<footer>
          <span>Butin automatique <span class="vi-hint">au contact </span><span class="vi-keys">ou <kbd>E</kbd><span class="vi-hint"> à proximité</span></span></span>
          <span><kbd>R</kbd> Potion <span class="vi-hint">de soin · </span>+70 PV</span>
        </footer>`}
      </div>
    </section>`
  const el=selector=>host.querySelector('.vi-'+selector)
  el('close').addEventListener('click',close)
  const slots=el('slots')
  function select(i) {
    const w=p.bag[i],current=p.bag[p.equipped],active=i===p.equipped
    const latest=i===p.bag.length-1 && !active
    const source=victory?'Récompense':'Dernier butin'
    const kept=w.effect?.id===current.effect?.id
    const detail=el('detail')
    detail.style.setProperty('--vi-tone',colors[w.rarity])
    detail.innerHTML=`
      <div class="vi-weapon">
        <div class="vi-halo">${weaponIcon(w)}</div>
        <div><div class="vi-rarity">${qualities[w.rarity]}${latest?' · '+source:''}</div><h3></h3></div>
      </div>
      ${comparison(p.stats,game.rules.stats(p.level,w),active)}
      <button class="vi-equip" type="button" ${active?'disabled':''}>${active?check+' Arme équipée':'Équiper'}</button>`
    detail.querySelector('h3').textContent=w.name
    slots.querySelectorAll('button').forEach((button,j)=>{
      button.setAttribute('aria-pressed',String(j===i))
      button.classList.toggle('vi-worn',j===p.equipped)
      const item=p.bag[j]
      button.setAttribute('aria-label',button.title=item.name+' · '+qualities[item.rarity]+(j===p.equipped?' · Équipée':''))
    })
    const hand=el('hand')
    hand.innerHTML=(victory?'Arme gardée au cycle suivant':'En main')+' <b></b>'
    hand.querySelector('b').textContent=current.name
    hand.style.setProperty('--vi-tone',colors[current.rarity])
    if(current.effect&&!kept)hand.append(effectNote(current.effect,'Effet perdu'))
    const equip=el('equip')
    if(w.effect)equip.before(effectNote(w.effect,active?'Effet actif':kept?'Effet conservé':'Effet gagné'))
    equip.addEventListener('click',()=>{
      game.equip(i)
      select(i)
      slots.children[i].focus({preventScroll:true})
    })
  }
  for (let i=0;i<Math.max(8,p.bag.length);i++) {
    const w=p.bag[i]
    const cell=document.createElement(w?'button':'span')
    if (w) {
      cell.type='button'
      cell.style.setProperty('--vi-tone',colors[w.rarity])
      cell.innerHTML=weaponIcon(w)+'<i>'+check+'</i>'
      cell.addEventListener('click',()=>select(i))
    }
    slots.append(cell)
  }
  // Prévisualiser le dernier butin sans remplacer l’arme en main.
  select(p.bag.length-1)
}
