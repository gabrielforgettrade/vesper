// Les trois feux se trouvent à l'intérieur du carré délimité par les colonnes.
export const altars=[{x:20,z:-3.6},{x:24.7,z:-.5},{x:20,z:2.6}]
export const medallion={x:21.5,z:-.5}
export const litCount=lit=>(lit&1)+((lit>>1)&1)+((lit>>2)&1)
const near=(p,spot,r)=>Math.hypot(p.x-spot.x,p.z-spot.z)<=r

export function lightVotive(g) {
  const {pos}=g.player,ritual=g.ritual
  if(pos.x<18||ritual.lit===7||g.result)return false
  for(const [i,altar] of altars.entries()){
    if((ritual.lit&(1<<i))||!near(pos,altar,1.4))continue
    ritual.lit|=1<<i
    g.sound.play('loot')
    g.fx.emit('impact',pos.clone().set(altar.x,.9,altar.z),{color:0xffca72})
    return true
  }
  return false
}

export function canBless(g) {
  return !g.result&&!g.ritual.blessing&&g.ritual.lit===7&&near(g.player.pos,medallion,1.6)
}

export function takeBlessing(g,id) {
  if(!canBless(g)||!g.rules.blessings.some(b=>b.id===id))return false
  const p=g.player,hp=p.stats.maxHp
  g.ritual.blessing=id
  g.equip(p.equipped,true)
  p.hp+=p.stats.maxHp-hp
  g.fx.emit('level',p.pos)
  g.sound.play('level')
  return true
}
