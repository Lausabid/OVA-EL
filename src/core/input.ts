// Entrada unificada: teclado, ratón/táctil (cámara) y joystick virtual.

class Input {
  keys = new Set<string>();
  joy = { x: 0, y: 0 };
  lookDX = 0;
  lookDY = 0;
  zoom = 0;
  private actionQ = false;
  touchBrake = false;
  /** Botón «Correr» táctil (se mantiene activo hasta volver a tocarlo) */
  touchRun = false;
  enabled = true;
  private attached = false;

  private isTyping(t: EventTarget | null) {
    const el = t as HTMLElement | null;
    return !!el && (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.isContentEditable);
  }

  private down = (e: KeyboardEvent) => {
    if (this.isTyping(e.target)) return;
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k) && this.enabled) e.preventDefault();
    if (!this.keys.has(k) && (k === 'e' || k === 'enter') && this.enabled && !(k === 'enter' && (e.target as HTMLElement)?.tagName === 'BUTTON')) {
      this.actionQ = true;
    }
    this.keys.add(k);
  };
  private up = (e: KeyboardEvent) => {
    this.keys.delete(e.key.toLowerCase());
  };
  private blur = () => {
    this.keys.clear();
    this.joy.x = 0;
    this.joy.y = 0;
  };

  attach() {
    if (this.attached) return;
    this.attached = true;
    window.addEventListener('keydown', this.down);
    window.addEventListener('keyup', this.up);
    window.addEventListener('blur', this.blur);
  }
  detach() {
    this.attached = false;
    window.removeEventListener('keydown', this.down);
    window.removeEventListener('keyup', this.up);
    window.removeEventListener('blur', this.blur);
    this.blur();
  }

  /** x derecha+, y adelante+ */
  move() {
    if (!this.enabled) return { x: 0, y: 0 };
    const k = this.keys;
    let x = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0);
    let y = (k.has('w') || k.has('arrowup') ? 1 : 0) - (k.has('s') || k.has('arrowdown') ? 1 : 0);
    x += this.joy.x;
    y += this.joy.y;
    const m = Math.hypot(x, y);
    if (m > 1) {
      x /= m;
      y /= m;
    }
    return { x, y };
  }

  get run() {
    // Shift, botón táctil, o joystick empujado casi al máximo
    return this.keys.has('shift') || this.touchRun || Math.hypot(this.joy.x, this.joy.y) > 0.9;
  }
  get brake() {
    return this.enabled && (this.keys.has(' ') || this.touchBrake);
  }
  pressAction() {
    if (this.enabled) this.actionQ = true;
  }
  consumeAction() {
    const a = this.actionQ;
    this.actionQ = false;
    return a && this.enabled;
  }
  consumeLook() {
    const r = { dx: this.lookDX, dy: this.lookDY, zoom: this.zoom };
    this.lookDX = 0;
    this.lookDY = 0;
    this.zoom = 0;
    return r;
  }
  clear() {
    this.actionQ = false;
    this.keys.clear();
    this.joy.x = 0;
    this.joy.y = 0;
    this.touchBrake = false;
  }
}

export const input = new Input();
