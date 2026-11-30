// Turns raw hand landmarks (21 points per hand, from MediaPipe) into a few intentions:
// move a cursor, pinch-drag, pinch-tap, two-hand zoom, and a wave.
// Pure logic with no DOM or camera, so it can be tested by feeding it landmark frames.

const WRIST = 0;
const THUMB_TIP = 4;
const INDEX_MCP = 5;
const INDEX_TIP = 8;
const MIDDLE_MCP = 9;
// [tip, pip] for index, middle, ring, pinky
const FINGERS = [[8, 6], [12, 10], [16, 14], [20, 18]];

// Pinch closes below PINCH_ON and only opens again above PINCH_OFF, so it can't flicker.
const PINCH_ON = 0.3;
const PINCH_OFF = 0.46;
const PINCH_CONFIRM_FRAMES = 2;
const DRAG_START_PX = 22;
const TAP_MAX_MS = 650;
// Closing the fingers nudges the cursor. For this long after a pinch starts that nudge is
// ignored, and a tap lands where the cursor was this long before the pinch (where you aimed).
const PINCH_SETTLE_MS = 150;
const AIM_LOOKBACK_MS = 180;

// The part of the camera frame that maps to the full screen, so edges are easy to reach.
const REACH = { x0: 0.16, x1: 0.84, y0: 0.14, y1: 0.8 };

const WAVE_WINDOW_MS = 1500;
const WAVE_MIN_SWING = 0.045;
const WAVE_REVERSALS = 3;
const WAVE_COOLDOWN_MS = 2600;

const clamp01 = (v) => Math.min(1, Math.max(0, v));

/** One Euro filter: steady when the hand is still, responsive when it moves fast. */
export class OneEuroFilter {
  constructor({ minCutoff = 1.2, beta = 5, dCutoff = 1 } = {}) {
    this.minCutoff = minCutoff;
    this.beta = beta;
    this.dCutoff = dCutoff;
    this.reset();
  }

  reset() {
    this.x = null;
    this.dx = 0;
    this.t = null;
  }

  static alpha(cutoff, dt) {
    const tau = 1 / (2 * Math.PI * cutoff);
    return 1 / (1 + tau / dt);
  }

  filter(value, tMs) {
    if (this.x === null) {
      this.x = value;
      this.t = tMs;
      return value;
    }
    const dt = Math.max(0.001, (tMs - this.t) / 1000);
    this.t = tMs;
    const rawDx = (value - this.x) / dt;
    this.dx += OneEuroFilter.alpha(this.dCutoff, dt) * (rawDx - this.dx);
    const cutoff = this.minCutoff + this.beta * Math.abs(this.dx);
    this.x += OneEuroFilter.alpha(cutoff, dt) * (value - this.x);
    return this.x;
  }
}

function dist(a, b, aspect) {
  return Math.hypot((a.x - b.x) * aspect, a.y - b.y);
}

/** Thumb-to-index gap relative to hand size, so it reads the same near or far from the camera. */
export function pinchRatio(lm, aspect = 4 / 3) {
  const palm = dist(lm[WRIST], lm[INDEX_MCP], aspect) || 1e-6;
  return dist(lm[THUMB_TIP], lm[INDEX_TIP], aspect) / palm;
}

export function isOpenPalm(lm, aspect = 4 / 3) {
  return FINGERS.every(
    ([tip, pip]) => dist(lm[tip], lm[WRIST], aspect) > dist(lm[pip], lm[WRIST], aspect) * 1.12
  );
}

class HandState {
  constructor() {
    this.fx = new OneEuroFilter();
    this.fy = new OneEuroFilter();
    this.pinching = false;
    this.confirm = 0;
  }

  update(lm, tMs, aspect, view) {
    // The cursor follows the knuckles, not the fingertips: knuckles stay put while the fingers
    // close into a pinch, so a tap lands where it was aimed. x is flipped so it acts like a mirror.
    const mx = 1 - (lm[INDEX_MCP].x + lm[MIDDLE_MCP].x) / 2;
    const my = (lm[INDEX_MCP].y + lm[MIDDLE_MCP].y) / 2;
    const nx = clamp01((mx - REACH.x0) / (REACH.x1 - REACH.x0));
    const ny = clamp01((my - REACH.y0) / (REACH.y1 - REACH.y0));
    this.x = this.fx.filter(nx, tMs) * view.width;
    this.y = this.fy.filter(ny, tMs) * view.height;

    const ratio = pinchRatio(lm, aspect);
    const wants = this.pinching ? ratio < PINCH_OFF : ratio < PINCH_ON;
    if (wants !== this.pinching) {
      this.confirm += 1;
      if (this.confirm >= PINCH_CONFIRM_FRAMES) {
        this.pinching = wants;
        this.confirm = 0;
      }
    } else {
      this.confirm = 0;
    }
    this.open = !this.pinching && isOpenPalm(lm, aspect);
    this.palmX = 1 - lm[MIDDLE_MCP].x;
  }
}

/**
 * Feed it one frame at a time with `update(hands, tMs, view)`:
 *   hands: array of landmark arrays (0, 1 or 2 hands), each landmark { x, y } in 0–1 camera space
 *   view:  { width, height } of the screen area the cursor moves over
 * It returns the list of things that happened this frame:
 *   { type: 'cursor', x, y, pinching, visible }
 *   { type: 'drag', dx, dy }                 pinch held and moved
 *   { type: 'release', vx, vy }              drag let go, velocity in px/ms (for inertia)
 *   { type: 'tap', x, y }                    quick pinch without moving
 *   { type: 'zoom', delta }                  two pinching hands moved apart (+) or together (−)
 *   { type: 'wave' }                         open palm waved side to side
 */
export class HandInterpreter {
  constructor({ aspect = 4 / 3 } = {}) {
    this.aspect = aspect;
    this.hands = [new HandState(), new HandState()];
    this.resetGesture();
    this.waveTrail = [];
    this.lastWaveAt = -Infinity;
    this.visible = false;
  }

  resetGesture() {
    this.pinch = null; // { aimX, aimY, startX, startY, startT, lastX, lastY, lastT, dragging, vx, vy }
    this.zoomDist = null;
    this.trail = []; // recent cursor positions, to recover where a tap was aimed
  }

  update(hands, tMs, view) {
    const events = [];
    const count = Math.min(hands.length, 2);

    if (count === 0) {
      if (this.pinch?.dragging) events.push({ type: 'release', vx: 0, vy: 0 });
      if (this.visible) events.push({ type: 'cursor', x: 0, y: 0, pinching: false, visible: false });
      this.visible = false;
      this.resetGesture();
      this.waveTrail = [];
      this.hands.forEach((h) => {
        h.fx.reset();
        h.fy.reset();
        h.pinching = false;
        h.confirm = 0;
      });
      return events;
    }

    for (let i = 0; i < count; i += 1) this.hands[i].update(hands[i], tMs, this.aspect, view);
    const main = this.hands[0];
    this.visible = true;

    // Two pinching hands: zoom by how far apart they are.
    if (count === 2 && this.hands[0].pinching && this.hands[1].pinching) {
      const other = this.hands[1];
      const d = Math.hypot(main.x - other.x, main.y - other.y);
      if (this.pinch?.dragging) events.push({ type: 'release', vx: 0, vy: 0 });
      this.pinch = null;
      if (this.zoomDist && d > 20) events.push({ type: 'zoom', delta: Math.log2(d / this.zoomDist) });
      this.zoomDist = d;
      events.push({ type: 'cursor', x: (main.x + other.x) / 2, y: (main.y + other.y) / 2, pinching: true, visible: true, zooming: true });
      return events;
    }
    this.zoomDist = null;

    events.push({ type: 'cursor', x: main.x, y: main.y, pinching: main.pinching, visible: true });

    if (!main.pinching) {
      this.trail.push({ t: tMs, x: main.x, y: main.y });
      while (this.trail.length > 1 && tMs - this.trail[0].t > AIM_LOOKBACK_MS * 2) this.trail.shift();
    }

    if (main.pinching) {
      if (!this.pinch) {
        const aim =
          [...this.trail].reverse().find((s) => tMs - s.t >= AIM_LOOKBACK_MS) || this.trail[0] || main;
        this.pinch = {
          aimX: aim.x, aimY: aim.y,
          startX: main.x, startY: main.y, startT: tMs,
          lastX: main.x, lastY: main.y, lastT: tMs,
          dragging: false, vx: 0, vy: 0,
        };
      } else {
        const p = this.pinch;
        if (!p.dragging && tMs - p.startT < PINCH_SETTLE_MS) {
          // Still settling: follow the cursor so the closing motion doesn't count as a drag.
          p.startX = main.x;
          p.startY = main.y;
        } else if (!p.dragging && Math.hypot(main.x - p.startX, main.y - p.startY) > DRAG_START_PX) {
          p.dragging = true;
        }
        if (p.dragging) {
          const dx = main.x - p.lastX;
          const dy = main.y - p.lastY;
          const dt = Math.max(1, tMs - p.lastT);
          // Smoothed velocity so the globe keeps the speed of the throw, not of the last frame.
          p.vx += 0.35 * (dx / dt - p.vx);
          p.vy += 0.35 * (dy / dt - p.vy);
          if (dx || dy) events.push({ type: 'drag', dx, dy });
        }
        p.lastX = main.x;
        p.lastY = main.y;
        p.lastT = tMs;
      }
    } else if (this.pinch) {
      const p = this.pinch;
      if (p.dragging) events.push({ type: 'release', vx: p.vx, vy: p.vy });
      else if (tMs - p.startT <= TAP_MAX_MS) events.push({ type: 'tap', x: p.aimX, y: p.aimY });
      this.pinch = null;
    }

    // Wave: an open palm that swings side to side a few times.
    if (count === 1 && main.open) {
      this.waveTrail.push({ t: tMs, x: main.palmX });
      while (this.waveTrail.length && tMs - this.waveTrail[0].t > WAVE_WINDOW_MS) this.waveTrail.shift();
      if (tMs - this.lastWaveAt > WAVE_COOLDOWN_MS && countReversals(this.waveTrail) >= WAVE_REVERSALS) {
        this.lastWaveAt = tMs;
        this.waveTrail = [];
        events.push({ type: 'wave' });
      }
    } else {
      this.waveTrail = [];
    }

    return events;
  }
}

// How many times the palm changed direction, counting only swings wider than WAVE_MIN_SWING.
function countReversals(trail) {
  if (trail.length < 3) return 0;
  let reversals = 0;
  let direction = 0;
  let pivot = trail[0].x;
  for (let i = 1; i < trail.length; i += 1) {
    const x = trail[i].x;
    if (direction >= 0 && x < pivot - WAVE_MIN_SWING) {
      if (direction > 0) reversals += 1;
      direction = -1;
      pivot = x;
    } else if (direction <= 0 && x > pivot + WAVE_MIN_SWING) {
      if (direction < 0) reversals += 1;
      direction = 1;
      pivot = x;
    } else if ((direction > 0 && x > pivot) || (direction < 0 && x < pivot)) {
      pivot = x;
    }
  }
  return reversals;
}
