// Bruitages Web Audio générés à la volée. Aucun échantillon, fichier ou thème musical.
// L'initialisation reste liée au premier geste du joueur pour respecter le navigateur.
export function createSound() {
  let ctx, bus, master, noise, allowed = true, interacted = false
  const recent = new Map()
  const random = (lo, hi) => lo + (hi-lo) * Math.random()

  function setup() {
    const Audio = window.AudioContext || window.webkitAudioContext
    if (!Audio) return
    ctx = new Audio({latencyHint:'interactive'})
    bus = ctx.createGain()
    master = ctx.createGain()
    master.gain.value = .59
    const compressor = ctx.createDynamicsCompressor()
    compressor.threshold.value = -18
    compressor.knee.value = 8
    compressor.ratio.value = 6
    compressor.attack.value = .002
    compressor.release.value = .16
    bus.connect(compressor)
    compressor.connect(master).connect(ctx.destination)

    // Même réserve de bruit pour toutes les voix. Chaque départ est décalé.
    noise = ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i=0;i<data.length;i++) data[i] = random(-1,1)

    // Réponse impulsionnelle stéréo d'une cour en pierre.
    const echo = ctx.createConvolver()
    const tail = ctx.createBuffer(2,Math.floor(ctx.sampleRate*1.21),ctx.sampleRate)
    for (let ch=0;ch<2;ch++) {
      const a = tail.getChannelData(ch)
      for (let i=Math.floor(ctx.sampleRate*.037);i<a.length;i++)
        a[i] = random(-1,1)*Math.pow(1-i/a.length,3.6)
    }
    echo.buffer = tail
    const wet = ctx.createGain()
    wet.gain.value = .28
    const air = ctx.createBiquadFilter()
    air.frequency.value = 3700
    bus.connect(air).connect(echo).connect(wet).connect(compressor)
    wind()
    document.addEventListener('visibilitychange', volume)
  }

  function volume() {
    if (master) master.gain.setTargetAtTime(allowed && !document.hidden ? .59 : 0,ctx.currentTime,.022)
  }

  function unlock() {
    interacted = true
    if (!allowed) return
    if (!ctx) {
      try { setup() } catch { ctx = null; allowed = false; return }
    }
    if (ctx && ctx.state !== 'running') ctx.resume().catch(()=>{})
  }

  function enable(on) {
    allowed = Boolean(on)
    if (allowed && interacted) unlock()
    volume()
  }

  function wind() {
    const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter()
    src.buffer = noise
    src.loop = true
    src.playbackRate.value = .47
    filter.type = 'bandpass'
    filter.Q.value = .91
    filter.frequency.value = 218
    const gust = ctx.createOscillator(), depth = ctx.createGain()
    gust.frequency.value = .117
    depth.gain.value = 96
    gust.connect(depth).connect(filter.frequency)
    const level = ctx.createGain()
    level.gain.value = 0
    level.gain.linearRampToValueAtTime(.067,ctx.currentTime+1.6)
    src.connect(filter).connect(level).connect(master)
    gust.start()
    src.start()
  }

  function play(id) {
    if (!allowed || !ctx || document.hidden) return
    const t = ctx.currentTime
    // Un groupe touché en même temps ne doit pas produire une rafale de sons identiques.
    if (t-(recent.get(id)??-1) < .046) return
    recent.set(id,t)
    const pitch = random(.91,1.09)
    function envelope(source, at, duration, gain, attack) {
      const node = ctx.createGain()
      node.gain.setValueAtTime(0,at)
      node.gain.linearRampToValueAtTime(gain,at+attack)
      node.gain.exponentialRampToValueAtTime(.0001,at+duration)
      source.connect(node).connect(bus)
    }
    // Bruit filtré mobile, pour les frottements et les résonances de métal.
    function dust(delay,duration,from,to,gain,q=1,attack=.003) {
      const at = t+delay
      const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter()
      src.buffer = noise
      src.loop = true
      filter.type = 'bandpass'
      filter.frequency.setValueAtTime(from*pitch,at)
      filter.frequency.exponentialRampToValueAtTime(to*pitch,at+duration*.72)
      filter.Q.value = q
      src.connect(filter)
      envelope(filter,at,duration,gain,attack)
      src.start(at,random(0,2))
      src.stop(at+duration)
    }
    // Pulsation grave amortie. La hauteur chute dès l'impact.
    function thud(delay,duration,from,to,gain) {
      const at=t+delay
      const src=ctx.createOscillator()
      src.frequency.setValueAtTime(from*pitch,at)
      src.frequency.exponentialRampToValueAtTime(to*pitch,at+duration*.41)
      envelope(src,at,duration,gain,.005)
      src.start(at)
      src.stop(at+duration)
    }
    function metal(delay,force,scale=1) {
      dust(delay,.069,4700,1800,.61*force)
      for (const f of [1735,2679,4465]) {
        dust(delay,.44,f*scale,f*.98*scale,force*.39,49,.001)
      }
    }
    function sparks(delay,n,spread,force) {
      for (let i=0;i<n;i++) {
        const hz = random(1800,6300)
        dust(delay+Math.random()*spread,random(.034,.18),hz,hz*.63,force*random(.21,.68),random(2,11))
      }
    }
    switch (id) {
      case 'swing':
        dust(0,.36,440,144,.8,.75,.094)
        dust(.029,.264,2430,470,.37,1.4,.071)
        dust(.043,.31,1250,2630,.32,14,.052)
        break
      case 'hit':
        thud(0,.244,178,47,.49)
        dust(0,.195,1040,135,.96,.72)
        metal(.007,.76,.82)
        break
      case 'hurt':
        thud(0,.315,135,44,.38)
        dust(.003,.206,2640,249,.68,.78)
        dust(.032,.46,416,112,1.03,2,.054)
        break
      case 'dodge':
        dust(0,.55,603,155,.78,1,.124)
        dust(.016,.34,2640,652,.34,.82,.033)
        metal(.217,.21,.84)
        thud(.286,.194,110,49,.14)
        break
      case 'fire':
        dust(0,.735,531,85,1.43,.72,.045)
        dust(.023,.913,2126,366,.62,.63,.081)
        thud(.047,.542,146,31,.33)
        sparks(.089,8,.49,.39)
        break
      case 'ice':
        dust(0,.7,824,3482,.38,2,.099)
        dust(.021,.54,230,70,1.31,.61,.057)
        metal(.056,.78,1.31)
        sparks(.073,12,.415,.67)
        break
      case 'thunder':
        dust(0,.233,4540,610,.96,.8)
        dust(.021,.26,963,182,1.12,.61)
        for (const delay of [.013,.109,.273,.436]) {
          dust(delay,1.18,297,45,1.01,.72,.011+delay*.24)
          thud(delay,.82,random(74,119),31,.34-delay*.52)
        }
        break
      case 'potion':
        dust(0,.122,780,237,.54)
        dust(.048,.62,1750,4690,.19,1.52,.18)
        for (let i=0;i<6;i++) {
          const f=random(318,731)
          dust(.032+i*.053,.153,f,f*2.7,.48,11,.023)
        }
        break
      case 'kill':
        dust(0,.67,601,92,1.34,.85)
        thud(0,.489,98,34,.39)
        dust(.054,.62,1560,193,.46,2,.081)
        metal(.143,.23,.63)
        break
      case 'victory':
        thud(0,1.24,95,32,.53)
        dust(0,1.62,166,54,1.34,.84)
        metal(.078,.81,.42)
        dust(.08,2.24,361,3110,.53,2,.54)
        sparks(.32,15,1.078,.34)
        break
      case 'defeat':
        thud(0,1.13,115,24,.49)
        dust(0,1.68,574,73,1.02,1.32,.102)
        dust(.37,1.87,220,42,.98,2,.21)
        metal(.261,.41,.39)
        break
      case 'loot':
        metal(0,.53,1.22)
        metal(.068,.39,1.47)
        sparks(.015,4,.116,.26)
        break
      case 'equip':
        dust(0,.225,654,2926,.34,.81,.092)
        metal(.108,.65,.69)
        thud(.113,.171,153,65,.19)
        break
      case 'level':
        dust(0,.73,238,2630,.71,1.72,.197)
        metal(.202,.59,.85)
        thud(.204,.58,152,41,.25)
        sparks(.17,8,.404,.38)
        break
      case 'boss':
        // Grondement rauque en plusieurs rafales irrégulières.
        for (let i=0;i<10;i++) {
          const delay = .067*i+random(0,.018)
          const f = 1+Math.sin(i*.53)*.29
          dust(delay,.53,232*f,87,.91,2,.031)
          dust(delay,.28,497*f,238,.49,3,.021)
        }
        thud(.044,.77,109,32,.35)
        dust(.318,1.61,221,49,1.17,.64,.22)
        break
      case 'menu':
        dust(0,.076,1555,726,.36)
        thud(0,.108,173,79,.083)
        break
      case 'cast':
        dust(0,.629,344,1327,.84,2,.107)
        dust(.052,.39,1491,333,.42,1.45,.058)
        thud(.054,.34,91,43,.24)
        break
    }
  }
  return { unlock, play, enable }
}
