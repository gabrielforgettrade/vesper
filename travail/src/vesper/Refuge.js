import { collections, voies, fiche, effet, prime, familles, forme } from './Talents.js';
import { weapons } from './Archives.js';
import { bonusText, itemName } from './ObjetsFr.js';
import { makeTrackedItem } from './Tirages.js';

function bonus(type,row) {
  return Object.entries(effet(type,row)).map(([stat,value])=>bonusText({stat,value})).join(' · ');
}

export function renderRefuge({panel, node, button, progress:p, kills, depart, commit, engine}) {
  const r = p.refuge;
  const bar = node(panel,'nav',null,'vv-stations');
  const tabs = [];
  const compte = node(bar,'span');
  const message = node(panel,'div',null,'vv-receipt');
  message.setAttribute('role','status');
  const body = node(panel,'div',null,'vv-refuge');
  const nom = (type,row) => type === 'gravure' ? weapons[row.id] ?? row.name : row.name;
  const fer = () => p.materials.ironShard ?? 0;
  let active = null;
  function afficher(tab, note = '') {
    active = tab;
    compte.textContent = p.gold + ' or  ·  ' + fer() + ' fer  ·  ' + p.potions.count + '/' + p.potions.max + ' soins';
    for (const [control,fn] of tabs) control.setAttribute('aria-pressed',String(tab === fn));
    message.textContent = note;
    body.replaceChildren();
    tab();
  }
  function confirmer(note) {
    p.recompute();
    p.syncHero();
    afficher(active, note + commit());
  }
  function section(title) {
    const el = node(body,'section');
    node(el,'h3',title);
    return el;
  }
  function liste(el,label,type,rows,choisir,disabled = false) {
    const select = node(el,'select');
    select.setAttribute('aria-label',label);
    for (const row of rows) {
      const stats = type === 'cible' ? familles[forme(row)] + ' · ' + prime(row).hp + ' PV · ' + prime(row).or + ' or' : bonus(type,row);
      node(select,'option',nom(type,row) + ' · ' + stats).value = row.id;
    }
    button(el,label,()=>choisir(fiche(type,select.value)),'vv-gold').disabled = disabled;
  }
  function talents() {
    const voie = fiche('voie',r.voie);
    if (!voie) {
      node(body,'p','Choisis une voie pour ce serment. La compétence indiquée a un temps de recharge réduit de 20 %. Tes autres attaques restent disponibles.');
      const grid = node(body,'div',null,'vv-gifts');
      for (const v of voies) {
        const b = button(grid,v.name,()=>{
          r.voie = v.id;
          confirmer('Voie choisie · ' + v.name);
        });
        node(b,'small',v.text);
        node(b,'span',bonus('voie',v));
      }
      node(body,'p','Deux victoires ouvrent les runes de ta voie. À cinq, choisis une maîtrise. Chaque choix est définitif pour ce serment.');
      return;
    }
    const base = section('I  ·  ' + voie.name);
    node(base,'p',bonus('voie',voie) + ' · ' + voie.text + ' · temps de recharge réduit de 20 %');
    const sort = section('II  ·  Rune passive');
    if (!r.sort && kills < 2) node(sort,'p','Vaincre deux sentinelles · ' + kills + ' / 2');
    else if (!r.sort) {
      node(sort,'p','Inscris un sort des archives. Son école et son niveau déterminent ton bonus permanent.');
      liste(sort,'Lier pour ce serment','sort',collections.sort.filter(s=>voie.schools.includes(s.school)),s=>{
        r.sort = s.id;
        confirmer('Rune liée · ' + s.name);
      });
    } else {
      const rune = fiche('sort',r.sort);
      node(sort,'p',rune.name + ' · ' + bonus('sort',rune));
    }
    const maitrise = section('III  ·  Maîtrise');
    if (!r.sort || kills < 5) node(maitrise,'p','Lier une rune et vaincre cinq sentinelles · ' + Math.min(kills,5) + ' / 5');
    else for (const [id,text] of [['steel','Acier · +7 % aux dégâts'],['zeal','Ferveur · +32 vie et +12 ressource']]) {
      if (!r.maitrise) button(maitrise,text,()=>{ r.maitrise = id; confirmer('Maîtrise acquise pour ce serment.'); },'vv-gold');
      else if (id === r.maitrise) node(maitrise,'p',text);
    }
  }
  function contrats() {
    const el = section('Ossuaire des échos');
    const cible = fiche('cible',r.cible);
    if (cible) {
      node(el,'p','Écho de ' + cible.name + ' · ' + (r.vaincu ? 'Contrat rempli. La forge est ouverte.' :
        engine.scenario.name === 'boss' ? 'Contrat abandonné.' : 'Traque le champion de l’ossuaire. Sa mort ouvre la forge.'));
      node(el,'small','Prime · ' + prime(cible).or + ' or et deux éclats de fer.');
    } else if (engine.scenario.name !== 'dungeon') node(el,'p','Les contrats sont fermés dans l’arène.');
    else if (!kills) node(el,'p','Vaincs une sentinelle dans la crypte pour débloquer les contrats.');
    else {
      node(el,'p','Choisis un écho. Le bestiaire détermine sa famille, ses points de vie et la prime. Tu gagneras la prime et deux éclats de fer.');
      node(el,'p','Voyage sans retour. Le butin ordinaire laissé au sol disparaît. Tu gardes ton équipement, ton sac, les reliques dues et ta progression vers le boss.','vv-power');
      liste(el,'Accepter et partir','cible',collections.cible,depart);
    }
  }
  function achat(el,label,prix,possible,acheter) {
    button(el,label + ' · ' + prix + ' or',()=>{
      if (p.gold < prix || !possible() || !acheter()) return;
      p.addGold(-prix);
      confirmer(label + ' · achat effectué.');
    },'vv-gold').disabled = p.gold < prix || !possible();
  }
  function atelier() {
    const shop = section('Échoppe');
    achat(shop,'Soin de 35 %',8,()=>p.potions.count<p.potions.max,()=>p.addPotion(1,0.35));
    achat(shop,'Éclat de fer',10,()=>true,()=>p.addMaterial('ironShard'));
    const set = section('Vigile des cendres');
    if (!r.vaincu) node(set,'p','Termine le contrat de l’ossuaire pour forger deux pièces légendaires et débloquer les sceaux.');
    else {
      node(set,'p','Deux pièces équipées · +120 armure et +8 % de résistance au feu. Une fabrication par pièce et par serment.');
      for (const [slot,label,bit] of [['gloves','Gants',1],['boots','Bottes',2]]) {
        if (r.forge & bit) { node(set,'span',label + (bit === 1 ? ' forgés. ' : ' forgées. ')); continue; }
        button(set,label + ' · 1 fer',()=>{
          if (!fer() || p.isFull || r.forge & bit) return;
          const rand = engine.freshRand('vigile:' + r.cible + ':' + slot);
          const item = makeTrackedItem(rand,{uid:'forge:' + slot, ilvl:p.level, slot,
            rarity:'legendary', forceSet:'ashenVigil'});
          if (p.addToInventory(item) < 0) return;
          p.materials.ironShard--;
          r.forge |= bit;
          confirmer(itemName(item) + ' ajouté au sac. Ouvre l’arsenal pour l’équiper.');
        },'vv-gold').disabled = p.isFull || !fer();
      }
      if (p.isFull) node(set,'small',' Libère une place dans le sac.');
    }
    for (const [type,title,slot] of [['gravure','Gravure d’arme','weapon'],['sceau','Sceau de cuirasse','chest']]) {
      if (type === 'sceau' && !r.vaincu) continue;
      const el = section(title);
      const row = fiche(type,r[type]);
      if (row) node(el,'p',nom(type,row) + ' · ' + bonus(type,row) + (p.equipped[slot] ? '' : ' · emplacement vide, effet suspendu'));
      else {
        node(el,'p','Un seul motif par serment. Le bonus suit l’emplacement équipé.');
        liste(el,'Inscrire · 1 fer',type,collections[type],entry=>{
          if (!fer() || r[type]) return;
          p.materials.ironShard--;
          r[type] = entry.id;
          confirmer(nom(type,entry) + ' · motif inscrit.');
        },!fer());
      }
    }
  }
  for (const [label,fn] of [['Voies',talents],['Contrat',contrats],['Marchand et forge',atelier]]) {
    const control = button(bar,label,()=>afficher(fn));
    tabs.push([control,fn]);
    compte.before(control);
  }
  afficher(talents);
}
