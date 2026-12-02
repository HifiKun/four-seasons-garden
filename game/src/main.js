// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps, and the renderer paints what is there. The game moves between
// five screens: title, play, paused, night (the day's summary) and year-end.
//
// ?seed=N fixes the weather and the garden. ?shot=garden|title|harvest|autumn
// (with &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { BEST_KEY, CROP_ORDER, STEP, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { createRandom } from './random.js';
import { createSoundBank } from './audio.js';
import {
  EVENT_BOUGHT, EVENT_DAY, EVENT_HARVESTED, EVENT_PLANTED, EVENT_WATERED, EVENT_YEAR_END,
  applyTool, buySeed, createWorld, endDay, nearestPlot, plotAtPoint, plotCenter, resetWorld, say, stepFx,
} from './world.js';
import {
  ACTION_BUY, ACTION_CONFIRM, ACTION_CYCLE_SEED, ACTION_CYCLE_TOOL, ACTION_HELP,
  ACTION_MUTE, ACTION_PAUSE, ACTION_SLEEP, createInput,
} from './input.js';
import { createRenderer, hitZones, SCREEN_NIGHT, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_YEAR_END } from './render.js';
import { stageShot } from './shots.js';

const GARDENER_SPEED = 300;
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
// The packaged game may carry a seed baked in by main.ts (window.GARDEN_CONFIG);
// it applies only when the player did not pass ?seed=, and a dev copy served
// straight from the repository has none, so it falls back to a random seed.
const packagedSeed = Number.isInteger(window.GARDEN_CONFIG?.seed) ? window.GARDEN_CONFIG.seed : null;
const seed = Number.isInteger(seedParam) ? seedParam : (packagedSeed ?? Math.floor(Math.random() * 4294967296));

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const world = createWorld(random);
const renderer = createRenderer(canvas);
const sounds = createSoundBank();
const view = { watering: false, helpOpen: false, nightSummary: null };
let wateringUntil = 0;

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function playEventSound(events) {
  if (events & EVENT_HARVESTED) {
    sounds.harvest();
    sounds.coin();
  } else if (events & EVENT_PLANTED) sounds.plant();
  else if (events & EVENT_WATERED) sounds.water();
  else if (events & EVENT_BOUGHT) sounds.coin();
  else if (events & EVENT_DAY) sounds.day();
  else if (events & EVENT_YEAR_END) sounds.day();
}

function runShot(name) {
  const scene = stageShot(name, world, random);
  world.best = scene.best;
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen, scene.best, view);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    resetWorld(world, random);
    world.best = best;
    screen = SCREEN_PLAY;
    announce('Berkebun! Gali bedengan dengan cangkul, tanam benih, siram, panen.');
  }

  function sleep() {
    const summary = endDay(world, random);
    view.nightSummary = summary;
    if (summary.rained) sounds.rain();
    else sounds.day();
    if (world.yearOver) {
      screen = SCREEN_YEAR_END;
      if (world.coins > best) {
        best = world.coins;
        saveBest(best);
      }
      announce(world.won ? 'Panen raya! Kamu menang!' : 'Musim berakhir.');
    } else {
      screen = SCREEN_NIGHT;
      announce(`Malam hari ke-${summary.day}. Panen ${summary.harvestedToday}, +${summary.earnedToday} koin.`);
    }
  }

  function useToolAt(col, row) {
    // Face the bed being worked, so the gardener reads as tending it.
    const center = plotCenter(col, row);
    if (center.x < world.gardener.x - 4) world.gardener.facing = -1;
    else if (center.x > world.gardener.x + 4) world.gardener.facing = 1;
    const events = applyTool(world, col, row, world.time);
    if (events & EVENT_WATERED) {
      view.watering = true;
      wateringUntil = world.time + 0.5;
    }
    if (events === 0) sounds.error();
    else playEventSound(events);
  }

  function handleClick(point) {
    if (!point) return;
    sounds.unlock();
    const zones = hitZones();
    if (screen === SCREEN_TITLE) {
      startGame();
      return;
    }
    if (screen === SCREEN_NIGHT) {
      screen = world.yearOver ? SCREEN_YEAR_END : SCREEN_PLAY;
      return;
    }
    if (screen === SCREEN_YEAR_END) {
      screen = SCREEN_TITLE;
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    // seed cards
    for (const card of zones.seedCards) {
      if (point.x >= card.x && point.x <= card.x + card.w && point.y >= card.y && point.y <= card.y + card.h) {
        world.selectedCrop = card.cropId;
        world.selectedTool = 'seeds';
        sounds.click();
        return;
      }
    }
    // tool buttons
    for (const button of zones.toolButtons) {
      if (point.x >= button.x && point.x <= button.x + button.w && point.y >= button.y && point.y <= button.y + button.h) {
        world.selectedTool = button.toolId;
        sounds.click();
        return;
      }
    }
    // sleep button
    if (zones.sleep && point.x >= zones.sleep.x && point.x <= zones.sleep.x + zones.sleep.w
      && point.y >= zones.sleep.y && point.y <= zones.sleep.y + zones.sleep.h) {
      sleep();
      return;
    }
    // a plot
    const plot = plotAtPoint(point.x, point.y);
    if (plot) {
      world.gardener.x = point.x;
      world.gardener.y = point.y + 40;
      useToolAt(plot.col, plot.row);
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = sounds.toggleMute();
      say(world, muted ? 'Suara dimatikan.' : 'Suara dinyalakan.', world.time);
    }
    if (actions & ACTION_HELP) {
      view.helpOpen = !view.helpOpen;
      sounds.click();
      return;
    }
    if (view.helpOpen) return;
    if (actions & ACTION_PAUSE && (screen === SCREEN_PLAY || screen === SCREEN_PAUSED)) {
      screen = screen === SCREEN_PLAY ? SCREEN_PAUSED : SCREEN_PLAY;
      announce(screen === SCREEN_PAUSED ? 'Jeda.' : 'Lanjut berkebun.');
      return;
    }
    if (actions & ACTION_SLEEP && screen === SCREEN_PLAY) {
      sleep();
      return;
    }
    if (actions & ACTION_BUY && screen === SCREEN_PLAY) {
      const events = buySeed(world, world.selectedCrop, world.time);
      if (events === 0) sounds.error();
      else playEventSound(events);
      return;
    }
    if (actions & ACTION_CYCLE_SEED && screen === SCREEN_PLAY) {
      const index = CROP_ORDER.indexOf(world.selectedCrop);
      world.selectedCrop = CROP_ORDER[(index + 1) % CROP_ORDER.length];
      world.selectedTool = 'seeds';
      sounds.click();
      return;
    }
    if (actions & ACTION_CYCLE_TOOL && screen === SCREEN_PLAY) {
      const toolKey = input.takeToolKey();
      if (toolKey) {
        world.selectedTool = toolKey;
        sounds.click();
      }
      return;
    }
    if (actions & ACTION_CONFIRM) {
      sounds.unlock();
      if (screen === SCREEN_TITLE) startGame();
      else if (screen === SCREEN_NIGHT) screen = world.yearOver ? SCREEN_YEAR_END : SCREEN_PLAY;
      else if (screen === SCREEN_YEAR_END) screen = SCREEN_TITLE;
      else if (screen === SCREEN_PLAY) {
        const near = nearestPlot(world, world.gardener.x, world.gardener.y, 150);
        if (near) useToolAt(near.col, near.row);
      }
    }
  }

  function moveGardener(dt) {
    const dir = input.direction();
    const g = world.gardener;
    const moving = dir.x !== 0 || dir.y !== 0;
    g.moving = moving;
    if (moving) {
      const length = Math.hypot(dir.x, dir.y) || 1;
      g.x = Math.max(40, Math.min(950, g.x + (dir.x / length) * GARDENER_SPEED * dt));
      g.y = Math.max(96, Math.min(548, g.y + (dir.y / length) * GARDENER_SPEED * dt));
      if (dir.x !== 0) g.facing = dir.x > 0 ? 1 : -1;
      g.walkPhase += dt * 11;
    }
  }

  function step() {
    world.time += STEP;
    if (world.time > wateringUntil) view.watering = false;
    stepFx(world, STEP);
    if (screen === SCREEN_PLAY) moveGardener(STEP);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleClick(input.takeClick());
    handleActions();
    const mouse = input.mouse();
    if (mouse.inside && screen === SCREEN_PLAY) {
      world.hoverPlot = plotAtPoint(mouse.x, mouse.y);
    } else {
      world.hoverPlot = null;
    }
    while (accumulator >= STEP) {
      step();
      accumulator -= STEP;
    }
    renderer.draw(world, screen, best, view);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Jeda.');
    }
  });

  announce('Taman Empat Musim. Tekan Spasi atau klik untuk mulai.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
