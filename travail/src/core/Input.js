import * as THREE from 'three';

/**
 * Pointer + keyboard state. Ground-plane raycast is cached per frame.
 * In headless/screenshot mode the harness can inject synthetic state so
 * scenarios can pose the game without a real user.
 *
 * The left mouse button is special, and this module is where that lives
 * ------------------------------------------------------------------------
 * In an isometric ARPG the left button carries TWO orders that the player
 * distinguishes purely by what the cursor is over: press over a body and it
 * means "attack that", press over open floor and it means "walk there". Those
 * two readings used to be resolved independently by two modules that never
 * spoke — `CombatSystem` took every `mouse0` as the basic-attack bind, `Hero`
 * took every `down(0)` as a destination — so a click on empty floor produced
 * both intents at once and the attack won, because an attack animation locks
 * locomotion. Holding the button to run made it permanent: the combo re-armed
 * every frame the button was down and the hero never took a step.
 *
 * Binding is an input concern, so the resolution lives here, once, and every
 * consumer keeps reading the API it already read:
 *
 *   `justPressed('mouse0')` / `down(0)`  the LMB *action* bind — true only when
 *                                        the click resolved to a target
 *   `moveOrder()`                        true while LMB is held over open floor
 *   `rawJustPressed` / `rawDown`         the physical button, unresolved
 *
 * Deciding what counts as a target needs game knowledge that core must not
 * import, so the game installs a resolver with `setPickProvider`. With no
 * provider (or a throwing one) the order falls back to `attack`, which is
 * byte-for-byte the pre-resolution behaviour — a missing provider must never
 * silently disarm the attack button.
 */
export class Input {
  constructor(engine, dom) {
    this.engine = engine;
    this.dom = dom;
    this.mouse = {
      x: 0, y: 0,
      ndc: new THREE.Vector2(),
      worldGround: new THREE.Vector3(),
      moved: false,
      blocked: false,
    };
    this.buttons = new Set();
    this.keys = new Set();
    this._justPressed = new Set();
    this._justReleased = new Set();
    this.wheel = 0;
    // Déplacement en pixels depuis la dernière image, indépendant du point visé.
    this.orbit = new THREE.Vector2();
    this._drag = null;
    this._pointerId = null;
    this.enabled = true;

    /**
     * Has a human touched the controls at any point this session? Latched, and
     * set ONLY from the real DOM listeners below — never from `inject()`. That
     * distinction is the whole point: anything mid-performance (the hero's
     * scenario script, the combat director's posing) can hand the body back the
     * instant a player takes over, while the screenshot harness — which never
     * dispatches an event — keeps its posed frames bit-identical.
     */
    this.userActed = false;

    /**
     * The left button's meaning this frame: 'attack' over a body, 'move' over
     * open floor, 'none' while the button is up. Resolved in `update()`.
     */
    this.order = 'none';
    /** What the resolver found under the cursor, for consumers that want it. */
    this.pickEntity = null;
    this.hoverEntity = null;
    this._pickProvider = null;

    this._plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this._ray = new THREE.Raycaster();
    this._bind();
  }

  _bind() {
    const d = this.dom;
    const inactive = () => !this.enabled || this.engine.paused;
    const set = (e) => {
      const r = d.getBoundingClientRect();
      if (!r.width || !r.height) return;
      this.mouse.x = e.clientX - r.left;
      this.mouse.y = e.clientY - r.top;
      this.mouse.ndc.set((this.mouse.x / r.width) * 2 - 1, -(this.mouse.y / r.height) * 2 + 1);
      this.mouse.moved = true;
    };
    // Le clic droit reste disponible pour Tourbillon. Le bouton central est
    // capturé pendant la rotation, même si le curseur quitte le canevas.
    const canOrbit = () => this.engine.vesperLive && !this.engine.headless
      && this.engine.get('camera')?.thirdPerson;
    d.addEventListener('mousedown', (e) => {
      if (e.button === 1 && canOrbit()) e.preventDefault();
    });
    d.addEventListener('pointermove', (e) => {
      if (inactive() || (this._pointerId !== null && e.pointerId !== this._pointerId)) return;
      const drag = this._drag;
      if (drag && drag.id === e.pointerId) {
        if (!(e.buttons & 4) || !canOrbit()) { this._drag = null; return; }
        this.orbit.x += e.clientX - drag.x;
        this.orbit.y += e.clientY - drag.y;
        drag.x = e.clientX;
        drag.y = e.clientY;
        return;
      }
      set(e);
    });
    d.addEventListener('pointerdown', (e) => {
      if (inactive() || (this._pointerId !== null && e.pointerId !== this._pointerId)) return;
      this._pointerId = e.pointerId;
      if (e.button === 1 && canOrbit()) {
        this._drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
        this.userActed = true;
        d.setPointerCapture?.(e.pointerId);
        e.preventDefault();
        return;
      }
      set(e);
      this.buttons.add(e.button);
      this._justPressed.add(`mouse${e.button}`);
      this.userActed = true;
      d.setPointerCapture?.(e.pointerId);
    });
    d.addEventListener('pointerup', (e) => {
      if (this._pointerId !== e.pointerId) return;
      this._pointerId = null;
      if (this._drag) {
        this._drag = null;
        if (!inactive()) set(e);
      }
      // Le navigateur ne transmet pointerup qu’au dernier bouton libéré.
      for (const btn of this.buttons) if (!inactive()) this._justReleased.add('mouse' + btn);
      this.buttons.clear();
    });
    const cancel = e => {
      if (this._pointerId !== e.pointerId) return;
      this._pointerId = null;
      for (const btn of this.buttons) this._justPressed.delete('mouse' + btn);
      this.buttons.clear();
      this._drag = null;
      this.orbit.set(0, 0);
    };
    d.addEventListener('pointercancel', cancel);
    d.addEventListener('lostpointercapture', cancel);
    d.addEventListener('contextmenu', (e) => e.preventDefault());
    d.addEventListener('wheel', (e) => {
      if (inactive() || e.ctrlKey || e.metaKey) return;
      this.wheel += Math.sign(e.deltaY);
      this.userActed = true;
      e.preventDefault();
    }, { passive: false });
    addEventListener('keydown', (e) => {
      const k = e.code;
      const live = this.engine.vesperLive;
      const alt = k === 'AltLeft' || k === 'AltRight';
      if (inactive() || e.ctrlKey || e.metaKey || (e.altKey && !(live && alt)) || e.repeat || e.isComposing) return;
      if (live && (k === 'Tab' || e.target?.closest?.('input,select,textarea,[contenteditable],dialog') ||
          ((k === 'Space' || k === 'Enter') && e.target?.closest?.('button,summary,a[href]')))) return;
      if (!this.keys.has(k)) this._justPressed.add(k);
      this.keys.add(k);
      this.userActed = true;
      if (k.startsWith('Arrow') || ['Tab', 'Space', 'KeyI', 'KeyC', 'KeyS'].includes(k) ||
          (live && (k === 'PageUp' || k === 'PageDown'))) e.preventDefault();
    });
    addEventListener('keyup', (e) => {
      // Une touche pressée dans un dialogue n’a jamais été armée par le jeu.
      const armed = this.keys.delete(e.code);
      if (!this.engine.vesperLive || (armed && !inactive())) this._justReleased.add(e.code);
    });
    addEventListener('blur', () => this.reset());
  }

  /** Abandonne les commandes en cours sans relancer les poses de scénario. */
  reset(interrupt = true) {
    const id = this._pointerId;
    this._pointerId = null;
    if (id !== null && this.dom.hasPointerCapture?.(id)) this.dom.releasePointerCapture(id);
    this.keys.clear();
    this.buttons.clear();
    this._drag = null;
    this.order = 'none';
    this.pickEntity = this.hoverEntity = null;
    this.mouse.blocked = false;
    this.endFrame();
    if (interrupt && this.engine.vesperLive) this.engine.bus.emit('vesper:interrupt');
  }

  /**
   * Button 0 reports the LMB *action* bind, so it is false while the click is a
   * move order — see the class header. Every other button is the raw device.
   */
  down(btn = 0) { return btn === 0 ? this.order === 'attack' && this.buttons.has(0) : this.buttons.has(btn); }
  pressed(code) { return this.keys.has(code); }
  justPressed(code) {
    if (code === 'mouse0' && this.order !== 'attack') return false;
    return this._justPressed.has(code);
  }
  justReleased(code) { return this._justReleased.has(code); }

  /* ------------------------------------------------- resolved left-click order */

  /** True while the left button is held over open floor: walk there. */
  moveOrder() { return this.order === 'move'; }

  /** The physical button, unresolved. For interactions that are not orders. */
  rawDown(btn = 0) { return this.buttons.has(btn); }
  rawJustPressed(code) { return this._justPressed.has(code); }

  /**
   * En mode Vesper, le survol et le clic partagent le même rayon et la
   * première obstruction. Les scènes de référence ne sondent que le clic.
   */
  setPickProvider(fn) { this._pickProvider = typeof fn === 'function' ? fn : null; }

  /** Synthetic injection for deterministic scenarios. */
  inject({ ndc, buttons, keys } = {}) {
    if (ndc) this.mouse.ndc.set(ndc[0], ndc[1]);
    if (buttons) { this.buttons.clear(); buttons.forEach((b) => this.buttons.add(b)); }
    if (keys) { this.keys.clear(); keys.forEach((k) => this.keys.add(k)); }
  }

  update() {
    // Le chargement d’une zone peut stabiliser plusieurs images en pause.
    // L'interruption a déjà été annoncée à l’ouverture du dialogue.
    if (!this.enabled || this.engine.paused) { this.reset(false); return; }
    this._ray.setFromCamera(this.mouse.ndc, this.engine.camera);
    const ray = this._ray.ray;
    const ground = this.mouse.worldGround;
    const hit = ray.intersectPlane(this._plane, ground);
    if (!hit) ray.at(40, ground);
    const close = this.engine.vesperLive && this.engine.get('camera')?.thirdPerson;
    // Limiter la portée avant d’interroger le monde physique. Le plan du
    // sol peut être derrière un mur, ou ne jamais croiser un rayon rasant.
    let depth = Infinity;
    this.mouse.blocked = false;
    if (close) {
      depth = hit ? Math.min(32, ground.distanceTo(ray.origin)) : 32;
      ray.at(depth, ground);
      const o = ray.origin;
      const room = this.engine.get('physics')?.travelFraction?.(o.x, o.y, o.z, ground.x, ground.y, ground.z) ?? 1;
      depth *= room;
      this.mouse.blocked = !hit || room < 1;
      ray.at(depth, ground);
      ground.y = -this._plane.constant;
    }
    this._resolveOrder(depth);
    if (this.engine.vesperLive) {
      if (this.mouse.blocked && this.order === 'move') this.order = 'none';
      if (this.hoverEntity?.position) ground.copy(this.hoverEntity.position);
    }
  }

  /**
   * Classify the left button into an order. Runs before any module updates (the
   * engine ticks `input.update()` first), so every consumer in the frame reads
   * one consistent answer instead of each re-deciding what the click meant.
   */
  _resolveOrder(depth) {
    const active = this.buttons.has(0) || this._justPressed.has('mouse0');
    this.hoverEntity = this.pickEntity = null;
    this.order = 'none';
    if (!active && !this.engine.vesperLive) return;
    let kind = null;
    let entity = null;
    if (this._pickProvider) {
      try {
        const r = this._pickProvider(this._ray.ray, this.mouse.worldGround, depth);
        if (r) { kind = r.kind ?? null; entity = r.entity ?? null; }
      } catch { kind = null; entity = null; }
    }
    if (kind === 'blocked') { this.mouse.blocked = true; return; }
    if (kind === 'attack') this.hoverEntity = entity;
    if (!active) return;
    // Unresolved means "no provider, or the provider failed": fall back to the
    // attack bind, which is exactly how this button behaved before orders
    // existed. Failing the other way would silently disarm the LMB.
    this.order = kind === 'ground' ? 'move' : 'attack';
    this.pickEntity = this.order === 'attack' ? entity : null;
  }

  endFrame() {
    this._justPressed.clear();
    this._justReleased.clear();
    this.wheel = 0;
    this.orbit.set(0, 0);
    this.mouse.moved = false;
  }

  /** Set the ground plane height for the raycast (terrain follows the hero). */
  setGroundHeight(y) { this._plane.constant = -y; }
}
