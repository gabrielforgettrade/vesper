import {createCheckpoint} from './checkpoint.js'
import {canBless,takeBlessing,litCount} from './ritual.js'
import './ritual.css'
import {drawMap} from './map.js'
import {archive} from './archive.js'
import {inventory} from './inventory.js'
import {zoneAt} from './terrain.js'
import '@fontsource/cinzel/latin-600.css'
import '@fontsource/alegreya-sans/latin-400.css'
import '@fontsource/alegreya-sans/latin-700.css'
import './ui.css'

const shapes={
  bag:'M7 6V4q5-4 10 0v2 M6 20H4V9q0-4 4-4h8q4 0 4 4v11h-2 M6 12h12v9H6z M6 15h12 M12 14v3 M4 10h16',
  book:'M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15 M6 8l3 1M6 12l3 1 M15 9l4-1M15 13l4-1',
  menu:'M3 6h18M3 12h18M3 18h18',
  key:'M2 5h20v14H2zM5 9h1M9.5 9h1M14 9h1M18 9h1M5 12h1M9.5 12h1M14 12h1M18 12h1M8 15.5h8',
  full:'M3 9V3h6M15 3h6v6M3 15v6h6M15 21h6v-6',
  mouse:'M12 2C7 2 5 4 5 10v5a7 7 0 0 0 14 0v-5q0-8-7-8zM5 11h14M12 2v9 M10 5v4H8V7Z',
  sound:'M3 9h4l6-5v16l-6-5H3z M16 8q4 4 0 8 M19 5q7 7 0 14',
  mute:'M3 9h4l6-5v16l-6-5H3z M17 10l5 5M22 10l-5 5',
  star:'M12 1 21 12 12 23 3 12Z M12 7 16 12 12 17 8 12Z',
}
const svg=id=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+shapes[id]+'"/></svg>'
const $=id=>document.getElementById(id)
const icons=['Frappe','Boule de feu','Nova de givre','Foudre','Esquive','Potion de vie']
const keys=[svg('mouse'),'1','2','3','Espace','R']
const lines=['Maintenez pour enchaîner les coups.','Explosion de feu à distance.','Ralentit les ennemis proches.','Frappe la cible et ses voisins.','Évitez les coups en roulant.','Rend 70 points de vie.']
const gild='<div class="rule"><i></i></div>'
const ring='<div class="ring"><i></i><i></i><i></i><i></i></div>'
const utils=(k,label,shortcut='')=>'<button class="util" aria-label="'+label+'" title="'+label+(shortcut?' ('+shortcut+')':'')+'" id="u-'+k+'">'+svg(k)+(shortcut?'<kbd>'+shortcut+'</kbd>':'')+'</button>'
const button=(id,text)=>'<button class="action" id="'+id+'">'+text+'</button>'
const col=['#e0d7c0','#75ceff','#f5bf55','#ff884d']

export function createHud(game,data,input,settings,apply,clear) {
  const root=$('hud'),point=createCheckpoint(game)
  root.innerHTML=`
    <div id="shade"></div><div id="wound"></div>
    <div id="status">
      <div id="portrait">${ring}<div class="face"></div><b><em id="lvl">1</em></b></div>
      <div id="vitals"><div class="name">Aldren</div>
      <div class="meter life"><div><i id="hp"></i><strong id="hpt"></strong></div></div>
      <div class="meter mana"><div><i id="mp"></i><strong id="mpt"></strong></div></div>
      <div class="exp"><i id="xp"></i></div></div>
    </div>
    <div id="place"><span id="location"></span>${gild}</div>
    <div id="boss" hidden>Seigneur des cendres<div><i></i></div></div>
    <div id="map">${ring}<canvas id="radar" width="320" height="320"></canvas></div>
    <div id="quest"><div>${svg('star')}<span>Le serment des cendres</span></div><p id="goal"></p><p id="vigil" hidden></p></div>
    <button id="invoke" hidden><kbd>E</kbd> Invoquer les Veilleurs</button>
    <div id="units"></div><div id="numbers"></div>
    <div id="message" hidden></div>
    <div id="skills">
      ${icons.map((name,i)=>`<button class="skill" aria-label="${name}" id="skill-${i}">
      <div class="slot"><i class="art" style="--x:${(i+1)%4*100/3}%;--y:${i<3?0:100}%"></i>
        <span class="timer"></span><b class="watch"></b>${i===5?'<em id="qty">3</em>':''}
      </div><kbd>${keys[i]}</kbd></button>`).join('')}
    </div>
    <div id="tooltip" hidden></div>
    <div id="leftUi"><button id="help">${svg('key')} <span>Commandes</span> <kbd>H</kbd></button></div>
    <div id="rightUi">${utils('bag','Inventaire','I')}${utils('book','Archives','J')}${utils('menu','Menu','Éch')}</div>
    <div id="joystick"><i></i></div>
    <div id="veil" hidden><section id="panel" aria-modal="true" role="dialog"></section></div>`
  const box=$('panel'),sound=game.sound,tip=$('tooltip')
  let active='',refer='',noteTime=0,gateNote=0,mapTime=-1
  const floats=[],labels=new Map()
  const fill=(id,current,total)=>{
    $(id).style.width=Math.max(0,current/total*100)+'%'
    $(id+'t').textContent=Math.ceil(current)+' / '+total
  }
  function clearUi(){
    $('numbers').replaceChildren();$('units').replaceChildren()
    floats.length=0;labels.clear();$('message').hidden=true;mapTime=-1;gateNote=0;noteTime=0
  }
  function reset(replay=false){
    point.forget()
    game.reset(replay);clearUi()
    input.yaw=0;input.pitch=0
    show('')
  }
  function resumeButton(){
    const save=point.read()
    return save?button('resume','Reprendre au sceau · Niv. '+save.level):''
  }
  function resume(){
    if(!point.load()){$('resume').textContent='Sauvegarde indisponible';return}
    clearUi();input.yaw=0;input.pitch=0;show()
    message('Retour au sceau · Cycle '+game.round,'#ffd388')
  }
  function interact(){
    if(active||!canBless(game))return false
    show('ritual')
    return true
  }
  $('invoke').onclick=interact
  function show(which='',from=''){
    clear()
    refer=from;active=which
    if(!which&&game.finished)active=which='end'
    tip.hidden=true;box.innerHTML='';box.dataset.type=which
    $('veil').hidden=!which
    if(!which){document.activeElement?.blur();return}
    if(which==='bag')return inventory(box,game,()=>show(refer))
    if(which==='book')return archive(box,data,()=>show(refer))
    const close='<button id="back" aria-label="Fermer">×</button>'
    if(which==='ritual'){
      const symbols=['M4 4 L12 1 L20 4 V11 Q20 18 12 23 Q4 18 4 11 Z M12 6 V16 M8 10 H16',
        'M13 1 L4 14 H11 L9 23 L20 9 H12 Z','M3 21 L9 15 M5 11 L13 19 M8 13 L17 3 L22 2 L21 7 L11 16']
      box.innerHTML=close+'<h2>Le don des Veilleurs</h2>'+gild+
        '<p>Les trois feux brûlent. Choisissez une bénédiction pour ce cycle.</p><div class="gifts">'+
        game.rules.blessings.map((gift,i)=>'<button data-gift="'+gift.id+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+symbols[i]+'"/></svg><b>'+gift.name+'</b><span>'+gift.description+'</span></button>').join('')+'</div>'
      $('back').onclick=()=>show()
      for(const btn of box.querySelectorAll('[data-gift]'))btn.onclick=()=>{
        const gift=game.rules.blessings.find(b=>b.id===btn.dataset.gift)
        if(!takeBlessing(game,gift.id))return
        if(game.open)point.save()
        show()
        message(gift.name+' · '+gift.description,'#ffe2a1',3)
      }
      box.querySelector('[data-gift]').focus({preventScroll:true})
    }
    if(which==='help'){
      const controls=[
        ['ZQSD ou WASD','Se déplacer'],['Clic gauche ou F','Attaquer en continu'],['Clic droit glissé ou ← →','Orienter la caméra'],['Molette','Régler la distance'],
        ['1 · 2 · 3','Feu, givre, foudre'],['Espace','Esquiver'],['R','Boire une potion'],['E','Ramasser ou invoquer les Veilleurs'],['I · J','Inventaire, archives'],['Échap','Menu et pause'],
      ]
      box.innerHTML=close+'<h2>Commandes</h2>'+gild+
        '<div class="guide">'+controls.map(([k,v])=>'<div><b>'+k+'</b>'+v+'</div>').join('')+'</div>'+
        '<p>Approchez-vous du butin pour le ramasser. Les attaques de mêlée rendent du mana. Les sorts visent automatiquement une cible devant vous.</p>'+
        '<p class="touchHint">Sur écran tactile, utilisez le cercle de gauche pour avancer et faites glisser le décor pour tourner.</p>'+button('ok','Retour')
      $('back').onclick=$('ok').onclick=()=>show(refer)
    }
    if(which==='menu'){
      box.innerHTML=close+'<h2>Vesper</h2>'+gild+
        button('play','Reprendre')+resumeButton()+button('guide','Commandes')+button('items','Inventaire')+button('catalog','Archives et crédits')+
        '<div class="prefs"><button id="snd"></button><button id="quality"></button></div>'+
        (document.fullscreenEnabled?button('fs',document.fullscreenElement?'Quitter le plein écran':'Plein écran'):'')+button('new','Recommencer')
      $('back').onclick=$('play').onclick=()=>show()
      if($('resume'))$('resume').onclick=resume
      $('guide').onclick=()=>show('help','menu')
      $('items').onclick=()=>show('bag','menu')
      $('catalog').onclick=()=>show('book','menu')
      $('new').onclick=()=>show('restart','menu')
      if($('fs'))$('fs').onclick=async()=>{
        try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();show()}
        catch{$('fs').textContent='Plein écran indisponible'}
      }
      const prefs=()=>{
        $('snd').innerHTML=svg(settings.sound?'sound':'mute')+(settings.sound?'Son activé':'Son coupé')
        $('quality').textContent='Qualité '+['réduite','normale','élevée'][settings.quality]
        sound.enable(settings.sound)
      }
      $('snd').onclick=()=>{settings.sound=!settings.sound;prefs();apply()}
      $('quality').onclick=()=>{settings.quality=(settings.quality+1)%3;prefs();apply()}
      prefs()
    }
    if(which==='restart'){
      box.innerHTML='<h2>Recommencer la partie ?</h2><p>Le niveau, le butin et le point de reprise au sceau seront perdus.</p>'+button('cancel','Annuler')+button('yes','Recommencer')
      $('cancel').onclick=()=>show('menu');$('yes').onclick=()=>reset()
    }
    if(which==='end'){
      const win=game.result==='victory'
      if(win)point.forget()
      const item=game.player.bag.at(-1)
      box.innerHTML='<h2>'+(win?'Victoire':'Vous avez succombé')+'</h2>'+gild+
        '<p>'+(win?'Le Seigneur des cendres est tombé.':'Les cendres recouvrent le pont.')+'</p>'+
        '<p>Cycle '+game.round+' · Niveau '+game.player.level+' · '+game.kills+' / 7 vaincus</p>'+
        (win?'<p class="reward">Arme légendaire obtenue<br><b>'+item.name+'</b></p>'+button('bag','Choisir mon arme')+
        '<p>Au cycle suivant, vous conservez votre niveau et l’arme équipée. Les ennemis se renforcent.</p>'+button('next','Cycle suivant'):resumeButton())+
        button('retry',win?'Nouvelle partie':'Réessayer')
      if(win){
        $('bag').onclick=()=>show('bag','end')
        $('next').onclick=()=>reset(true)
      }
      if($('resume'))$('resume').onclick=resume
      $('retry').onclick=()=>reset()
    }
    box.querySelector('.action')?.focus({preventScroll:true})
  }
  function toggle(which){
    if(game.finished&&which==='menu')return
    if(active&&which==='menu')show(refer)
    else if(which===active)show(refer)
    else show(which,active==='menu'?'menu':'')
    sound.play('menu')
  }
  function message(str,clr='',duration=2){
    const el=$('message')
    el.textContent=str;el.style.color=clr;el.hidden=false
    noteTime=game.time+duration
  }
  function notify(id,payload) {
    if(id==='damage'||id==='hurt'){
      const el=document.createElement('div')
      el.className=id+(payload.crit?' crit':'')
      el.textContent=id==='hurt'?'−'+payload:payload.amount
      $('numbers').appendChild(el)
      floats.push({el,pos:payload.pos??game.player.pos.clone(),start:game.time,offset:id==='hurt'?1.45:.77})
    }
    if(id==='level')message('Niveau '+payload+' atteint','#ffda82',2.7)
    if(id==='item'&&noteTime-game.time<1.65)message(payload.name+'   ·   I   Inventaire',col[payload.rarity],1.6)
    if(id==='hint')message(payload,'',1.2)
    if(id==='open'){
      const saved=point.save()
      message('Sceau brisé · +1 potion'+(saved?' · Partie sauvegardée':''),'#ffd388',2.7)
    }
    if(id==='votive')message(payload===3?'Rejoignez le médaillon central':'Feu allumé · '+payload+' / 3','#9fffee',2)
    if(game.open&&['item','equipped','votive'].includes(id))point.save()
    if(id==='gate'&&gateNote<game.time){message('Vainquez les six sentinelles pour briser le sceau');gateNote=game.time+4}
  }
  for (const id of ['menu','book','bag'])$('u-'+id).onclick=()=>toggle(id)
  $('help').onclick=()=>toggle('help')
  $('veil').onclick=e=>{if(e.target===$('veil')&&active!=='end')show(refer)}
  const skills=icons.map((_,i)=>{
    const b=$('skill-'+i)
    b.onpointerdown=e=>{
      if(e.button!==0)return
      e.preventDefault()
      if(i===0)input.attack=true
      game.action(i,input)
    }
    b.onpointerenter=e=>{
      if(e.pointerType==='touch'||active)return
      const s=game.rules.spells[i-1]
      tip.innerHTML='<b>'+(i===0?game.player.bag[game.player.equipped].name:icons[i])+'</b><div>'+lines[i]+'</div>'+
        (s?'<small>'+s.cost+' mana · '+s.cooldown.toLocaleString('fr-FR')+' s de recharge</small>':'')
      tip.hidden=false
    }
    b.onpointerleave=()=>tip.hidden=true
    return {b,timer:b.querySelector('.timer'),watch:b.querySelector('.watch')}
  })
  function place(el,pos,offset,cam) {
    const a=pos.clone();a.y+=offset;a.project(cam)
    el.hidden=a.z>1||a.z<0||Math.abs(a.x)>1.1||Math.abs(a.y)>1.1
    if(!el.hidden)el.style.transform='translate(-50%,-50%) translate('+((a.x+1)*innerWidth/2)+'px,'+((1-a.y)*innerHeight/2)+'px)'
  }
  function draw(cam){
    const p=game.player,boss=game.enemies.at(-1)
    if(game.finished&&!active)show('end')
    $('wound').style.opacity=p.hit*.75+(p.hp<30?.22:0)
    fill('hp',p.hp,p.stats.maxHp);fill('mp',p.mp,p.stats.maxMp)
    $('lvl').textContent=p.level;$('xp').style.width=100*p.xp/p.stats.need+'%'
    const zone=zoneAt(p.pos.z,p.pos.x),ritual=game.ritual
    $('location').textContent=zone.name
    const gift=game.rules.blessings.find(b=>b.id===ritual.blessing)
    const ready=canBless(game)
    $('invoke').hidden=!ready
    $('message').style.visibility=ready?'hidden':''
    $('vigil').hidden=boss.aggro||p.pos.z>=8.5||p.pos.z<=-9.5
    $('vigil').textContent=gift?'✦ '+gift.name+' · '+gift.description:
      zone.entry?(ritual.lit===7?'Rejoindre le médaillon':'Approcher les feux · '+litCount(ritual.lit)+' / 3'):'◇ Crypte à l’est · Bénédiction'
    $('goal').innerHTML=game.open?'Vaincre le Seigneur des cendres':'Éliminer les sentinelles &nbsp;<strong>'+game.kills+' / 6</strong>'
    $('qty').textContent=p.potions
    $('place').hidden=boss.aggro
    $('boss').hidden=!boss.aggro
    $('boss').querySelector('i').style.width=100*boss.hp/boss.maxHp+'%'
    $('message').hidden=noteTime<=game.time
    if(game.time-mapTime>=.066){
      drawMap($('radar'),p,game.enemies,game.loot,input.yaw,game.open,game.ritual);mapTime=game.time
    }
    for(const [i,{b,watch,timer}] of skills.entries()){
      const left=p.cds[i]
      b.classList.toggle('empty',i===5&&!p.potions||i>=1&&i<=3&&p.mp<game.rules.spells[i-1].cost)
      timer.style.height=100*left/p.duration[i]+'%'
      watch.textContent=left>0&&i!==0?Math.ceil(left):''
    }
    for(const [entry,el] of labels){
      if(entry.hp<=0||entry.weapon&&!game.loot.includes(entry)){
        el.remove();labels.delete(entry)
      }else el.hidden=true
    }
    for(const entity of [...game.enemies,...game.loot]){
      const {pos,weapon,hp,maxHp,kind}=entity
      if(kind==='lord'||hp<=0||pos.distanceTo(p.pos)>(weapon?5:9.6))continue
      let el=labels.get(entity)
      if(!el){
        el=document.createElement('div')
        if(weapon){el.textContent=weapon.name;el.className='drop';el.style.color=col[weapon.rarity]}
        else{el.innerHTML=entity.name+'<div><i></i></div>';el.className='foe'}
        labels.set(entity,el);$('units').appendChild(el)
      }
      if(!weapon)el.querySelector('i').style.width=hp*100/maxHp+'%'
      place(el,pos,weapon?.68:2.26,cam)
    }
    for(let i=floats.length-1;i>=0;i--){
      const f=floats[i],t=(game.time-f.start)/.94
      if(t>1){f.el.remove();floats.splice(i,1);continue}
      place(f.el,f.pos,f.offset+t*1.3,cam);f.el.style.opacity=Math.min(1,2.5-2.5*t)
    }
  }
  return {draw,notify,toggle,interact,get paused(){return !!active},get active(){return active}}
}
