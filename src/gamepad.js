export class GamepadController {
  constructor(callbacks) {
    this.cb = callbacks;
    this.connected = false;
    this.padName = '';
    this.prevButtons = [];
    this.stickLatchedX = 0; // -1, 0, or 1 so flicking stick changes 1 lane cleanly
    // Continuous analog state for 360° Free World roaming!
    this.moveX = 0;
    this.moveY = 0;
    this.camX = 0;
    this.sprintHeld = false;

    window.addEventListener('gamepadconnected', (e) => {
      this.connected = true;
      this.padName = e.gamepad.id || 'Controller';
      if (this.cb.onConnectionChange) this.cb.onConnectionChange(true, this.padName);
      this.rumble(120, 0.25, 0.45);
    });

    window.addEventListener('gamepaddisconnected', () => {
      const stillActive = this._getActivePad();
      this.connected = Boolean(stillActive);
      if (this.cb.onConnectionChange) this.cb.onConnectionChange(this.connected, stillActive?.id || '');
    });
  }

  _getActivePad() {
    if (!navigator.getGamepads) return null;
    const pads = navigator.getGamepads();
    for (let i = 0; i < pads.length; i++) {
      if (pads[i] && pads[i].connected) return pads[i];
    }
    return null;
  }

  rumble(duration = 120, weakMagnitude = 0.35, strongMagnitude = 0.25) {
    const pad = this._getActivePad();
    if (!pad) return;
    const act = pad.vibrationActuator;
    if (act && typeof act.playEffect === 'function') {
      act.playEffect('dual-rumble', {
        startDelay: 0,
        duration,
        weakMagnitude: Math.min(1, weakMagnitude),
        strongMagnitude: Math.min(1, strongMagnitude),
      }).catch(() => {});
    }
  }

  _justPressed(pad, idx) {
    const cur = Boolean(pad.buttons[idx]?.pressed || (pad.buttons[idx]?.value ?? 0) > 0.5);
    const prev = Boolean(this.prevButtons[idx]);
    return cur && !prev;
  }

  poll() {
    const pad = this._getActivePad();
    if (!pad) {
      this.moveX = 0;
      this.moveY = 0;
      this.camX = 0;
      this.sprintHeld = false;
      if (this.connected) {
        this.connected = false;
        if (this.cb.onConnectionChange) this.cb.onConnectionChange(false, '');
      }
      return;
    }

    if (!this.connected) {
      this.connected = true;
      this.padName = pad.id || 'Controller';
      if (this.cb.onConnectionChange) this.cb.onConnectionChange(true, this.padName);
    }

    // Unlock audio on any button press
    const anyPressed = pad.buttons.some((b) => b.pressed);
    if (anyPressed && this.cb.onAnyInput) this.cb.onAnyInput();

    // Continuous analog sticks + D-pad for Free World 360° roaming!
    const rawLX = pad.axes[0] ?? 0;
    const rawLY = pad.axes[1] ?? 0;
    const rawRX = pad.axes[2] ?? 0;
    const dLeftHeld = Boolean(pad.buttons[14]?.pressed);
    const dRightHeld = Boolean(pad.buttons[15]?.pressed);
    const dUpHeld = Boolean(pad.buttons[12]?.pressed);
    const dDownHeld = Boolean(pad.buttons[13]?.pressed);

    let mx = Math.abs(rawLX) > 0.16 ? rawLX : 0;
    let my = Math.abs(rawLY) > 0.16 ? rawLY : 0;
    if (dLeftHeld) mx = -1;
    else if (dRightHeld) mx = 1;
    if (dUpHeld) my = -1;
    else if (dDownHeld) my = 1;

    this.moveX = mx;
    this.moveY = my;
    this.camX = Math.abs(rawRX) > 0.16 ? rawRX : 0;
    this.sprintHeld = Boolean(
      pad.buttons[7]?.pressed ||
      (pad.buttons[7]?.value ?? 0) > 0.35
    );

    // Horizontal edge input for Runner lane switching & menus
    const axX = rawLX;
    let stickEdge = 0;
    if (axX < -0.5 && this.stickLatchedX !== -1) {
      this.stickLatchedX = -1;
      stickEdge = -1;
    } else if (axX > 0.5 && this.stickLatchedX !== 1) {
      this.stickLatchedX = 1;
      stickEdge = 1;
    } else if (Math.abs(axX) < 0.24) {
      this.stickLatchedX = 0;
    }

    const leftPressed = this._justPressed(pad, 14) || stickEdge === -1;
    const rightPressed = this._justPressed(pad, 15) || stickEdge === 1;

    // Handle BOTH W3C 'standard' mapping AND Linux raw DualSense/DS4 evdev mapping!
    const isStandard = pad.mapping === 'standard';
    const crossIdx = isStandard ? 0 : 1;
    const circleIdx = isStandard ? 1 : 2;
    const squareIdx = isStandard ? 2 : 0;
    const triangleIdx = 3;

    const cross = this._justPressed(pad, crossIdx);
    const circle = this._justPressed(pad, circleIdx);
    const square = this._justPressed(pad, squareIdx);
    const triangle = this._justPressed(pad, triangleIdx);
    const l1 = this._justPressed(pad, 4);
    const r1 = this._justPressed(pad, 5);
    const l2 = this._justPressed(pad, 6);
    const r2 = this._justPressed(pad, 7);
    const options = this._justPressed(pad, 9) || this._justPressed(pad, 8);
    const dUp = this._justPressed(pad, 12);
    const dDown = this._justPressed(pad, 13);

    // Save button states for next frame edge-detection
    this.prevButtons = pad.buttons.map((b) => Boolean(b.pressed || b.value > 0.5));

    if (leftPressed && this.cb.onLeft) this.cb.onLeft();
    if (rightPressed && this.cb.onRight) this.cb.onRight();
    if ((cross || dUp) && this.cb.onJumpOrConfirm) this.cb.onJumpOrConfirm(cross);
    if (circle && this.cb.onBack) this.cb.onBack();
    if ((square || dDown) && this.cb.onSquareOrDown) this.cb.onSquareOrDown(square);
    if (triangle && this.cb.onTriangle) this.cb.onTriangle();
    if (l1 && this.cb.onPrevSlot) this.cb.onPrevSlot();
    if (r1 && this.cb.onNextSlot) this.cb.onNextSlot();
    if ((r2 || l2) && this.cb.onTrigger) this.cb.onTrigger(r2, l2);
    if (options && this.cb.onMenu) this.cb.onMenu();
  }
}
