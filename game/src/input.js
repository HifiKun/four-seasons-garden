// Keyboard and mouse input for Four Seasons Garden.
// One clear job: turn raw events into the game's small action vocabulary.
import { TOOLS, TOOL_ORDER } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SLEEP = 4;
export const ACTION_HELP = 8;
export const ACTION_MUTE = 16;
export const ACTION_BUY = 32;
export const ACTION_CYCLE_SEED = 64;
export const ACTION_CYCLE_TOOL = 128;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let click = null;
  let mouse = { x: 0, y: 0, inside: false };

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function onKeyDown(event) {
    if (event.repeat) {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
      return;
    }
    keys.add(event.key.toLowerCase());
    if (event.key === ' ') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (event.key === 'Enter') {
      actions |= ACTION_CONFIRM;
    } else if (event.key === 'Escape' || event.key.toLowerCase() === 'p') {
      actions |= ACTION_PAUSE;
    } else if (event.key.toLowerCase() === 't') {
      actions |= ACTION_SLEEP;
    } else if (event.key.toLowerCase() === 'h') {
      actions |= ACTION_HELP;
    } else if (event.key.toLowerCase() === 'm') {
      actions |= ACTION_MUTE;
    } else if (event.key.toLowerCase() === 'b') {
      actions |= ACTION_BUY;
    } else if (event.key.toLowerCase() === 'q') {
      actions |= ACTION_CYCLE_SEED;
    } else if (event.key.toLowerCase() === 'e') {
      actions |= ACTION_CYCLE_TOOL;
    } else if (['1', '2', '3', '4'].includes(event.key)) {
      actions |= ACTION_CYCLE_TOOL;
    }
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
  }

  function onKeyUp(event) {
    keys.delete(event.key.toLowerCase());
  }

  function onMouseMove(event) {
    mouse = { ...canvasPoint(event), inside: true };
  }

  function onMouseLeave() {
    mouse.inside = false;
  }

  function onClick(event) {
    click = canvasPoint(event);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mouseleave', onMouseLeave);
  canvas.addEventListener('click', onClick);

  return {
    /** Held movement direction: -1, 0 or 1 on each axis. */
    direction() {
      const left = keys.has('arrowleft') || keys.has('a');
      const right = keys.has('arrowright') || keys.has('d');
      const up = keys.has('arrowup') || keys.has('w');
      const down = keys.has('arrowdown') || keys.has('s');
      return {
        x: (right ? 1 : 0) - (left ? 1 : 0),
        y: (down ? 1 : 0) - (up ? 1 : 0),
      };
    },
    /** One-shot actions since the last take; clears them. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The number key (1-4) pressed since the last take, or null. */
    takeToolKey() {
      for (let i = 0; i < TOOL_ORDER.length; i += 1) {
        if (keys.has(String(i + 1))) {
          keys.delete(String(i + 1));
          return TOOLS[TOOL_ORDER[i]].id;
        }
      }
      return null;
    },
    /** The last click point in canvas coordinates, or null. */
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
    mouse() {
      return mouse;
    },
  };
}
