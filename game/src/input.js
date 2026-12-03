// Keyboard and pointer state. Movement keys and the pointer are polled by
// the game loop; one-shot actions (start, boost, pause, mute, restart) are
// events the caller subscribes to. `toField` converts client coordinates
// into field units, so this file never knows how the canvas is scaled.
// The mouse steers: holding the pointer left or right of the car pulls it
// that way, so the game is playable with keyboard alone or mouse alone.

const MOVE_KEYS = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
  KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down',
};

export class Input {
  constructor(canvas, toField) {
    this.held = { left: false, right: false, up: false, down: false };
    this.boostQueued = false; // set on Space keydown, eaten by the loop
    this.pointer = null;      // {x, y} in field units, or null until the mouse moves
    this.onStart = null;
    this.onBoost = null;
    this.onPause = null;
    this.onMute = null;
    this.onRestart = null;

    window.addEventListener('keydown', (event) => this.key(event, true));
    window.addEventListener('keyup', (event) => this.key(event, false));
    canvas.addEventListener('pointermove', (event) => {
      this.pointer = toField(event.clientX, event.clientY);
    });
    canvas.addEventListener('pointerdown', (event) => {
      this.pointer = toField(event.clientX, event.clientY);
      if (this.onStart) this.onStart();
    });
    canvas.addEventListener('pointerleave', () => { this.pointer = null; });
  }

  key(event, down) {
    const move = MOVE_KEYS[event.code];
    if (move) {
      this.held[move] = down;
      event.preventDefault();
      return;
    }
    if (event.code === 'Space') {
      if (down) {
        this.boostQueued = true;
        if (this.onBoost) this.onBoost();
        if (this.onStart) this.onStart();
      }
      event.preventDefault();
      return;
    }
    if (!down) return;
    if (event.code === 'Enter') { if (this.onStart) this.onStart(); }
    else if (event.code === 'KeyP') { if (this.onPause) this.onPause(); }
    else if (event.code === 'KeyM') { if (this.onMute) this.onMute(); }
    else if (event.code === 'KeyR') { if (this.onRestart) this.onRestart(); }
  }

  /** -1, 0 or 1 on each axis from the held movement keys. */
  axis() {
    return {
      x: (this.held.right ? 1 : 0) - (this.held.left ? 1 : 0),
      y: (this.held.down ? 1 : 0) - (this.held.up ? 1 : 0),
    };
  }

  /** True once per Space press; the world eats it when it fires a boost. */
  eatBoost() {
    const queued = this.boostQueued;
    this.boostQueued = false;
    return queued;
  }
}
