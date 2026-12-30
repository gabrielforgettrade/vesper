// Le mode photo garde la caméra de jeu. Seul son cadrage change pendant
// la pause. Aucun pas de simulation, de combat ou de génération de butin.
export function installerPhoto(engine) {
  const rig = engine.get('camera');
  let active = false;
  function change(on) {
    if (on && (engine.paused || !rig?.thirdPerson || document.querySelector('dialog[open]'))) return;
    active = on;
    engine.input.reset();
    engine.paused = on;
    if (engine.ecoActive || engine.photoHD) {
      engine.photoHD = on;
      engine._onResize();
    }
    engine.renderPipeline?.passes?.motionBlur?.reset();
    engine._pauseFrame = false;
    document.documentElement.classList.toggle('vv-photo',on);
    document.documentElement.classList.remove('vv-photo-hud');
  }
  function key(event) {
    if (!active && event.code !== 'F2') return;
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.code === 'Tab' && !active) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.repeat) return;
    if (event.code === 'F2' || event.code === 'Escape') return change(!active);
    if (event.code === 'KeyH') {
      document.documentElement.classList.toggle('vv-photo-hud');
      return;
    }
    if (rig.framePhoto(event.code, event.shiftKey)) {
      // Aucun intervalle de simulation entre deux recadrages.
      engine.renderPipeline?.passes?.motionBlur?.reset();
      engine._pauseFrame = false;
    }
  }
  window.addEventListener('keydown',key,true);
  return {
    open: () => change(true),
    dispose() { if (active) change(false); window.removeEventListener('keydown',key,true); },
  };
}
