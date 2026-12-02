// The screenshot scenes behind ?shot=garden|title|harvest|autumn.
// Each one plays the real rules forward from a fresh garden for a fixed number
// of days, steered by a small autopilot (water what is thirsty, harvest what is
// ripe, replant what is empty), so the frame is what a real game looks like and
// the same seed always gives the same frame.
import { CROPS, CROP_ORDER, FIELD, START_SEEDS } from './config.js';
import {
  applyTool, buySeed, endDay, isRipe, plotCenter, resetWorld, seasonOf,
  addDroplets, addFloat, addSparkles,
} from './world.js';
import { SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Till every untilled plot, then water, harvest and replant by the rules. */
function autoDay(state, random, options = {}) {
  const now = state.time;
  for (let row = 0; row < FIELD.rows; row += 1) {
    for (let col = 0; col < FIELD.cols; col += 1) {
      const plot = state.plots[row * FIELD.cols + col];
      if (!plot.tilled) {
        state.selectedTool = 'hoe';
        applyTool(state, col, row, now);
      }
    }
  }
  if (options.harvest !== false) {
    for (let row = 0; row < FIELD.rows; row += 1) {
      for (let col = 0; col < FIELD.cols; col += 1) {
        const plot = state.plots[row * FIELD.cols + col];
        if (plot.crop && isRipe(plot, seasonOf(state.day).id)) {
          state.selectedTool = 'harvest';
          applyTool(state, col, row, now);
        }
      }
    }
  }
  let cropIndex = 0;
  for (let row = 0; row < FIELD.rows; row += 1) {
    for (let col = 0; col < FIELD.cols; col += 1) {
      const plot = state.plots[row * FIELD.cols + col];
      if (plot.tilled && !plot.crop) {
        const cropId = CROP_ORDER[cropIndex % CROP_ORDER.length];
        cropIndex += 1;
        if (state.seeds[cropId] <= 0) buySeed(state, cropId, now);
        state.selectedCrop = cropId;
        state.selectedTool = 'seeds';
        applyTool(state, col, row, now);
      }
    }
  }
  for (let row = 0; row < FIELD.rows; row += 1) {
    for (let col = 0; col < FIELD.cols; col += 1) {
      const plot = state.plots[row * FIELD.cols + col];
      if (plot.crop && plot.water < 70) {
        state.selectedTool = 'water';
        applyTool(state, col, row, now);
      }
    }
  }
}

function advanceDays(state, random, days, options = {}) {
  for (let i = 0; i < days; i += 1) {
    autoDay(state, random, options);
    endDay(state, random);
  }
  state.particles = [];
  state.floats = [];
}

/** Days of watering without harvesting, so ripe crops pile up for the camera. */
function ripenDays(state, random, days) {
  for (let i = 0; i < days; i += 1) {
    autoDay(state, random, { harvest: false });
    endDay(state, random);
  }
  state.particles = [];
  state.floats = [];
}

/** Park the gardener beside a plot, holding a tool, for the camera. */
function poseGardener(state, col, row, tool) {
  const c = plotCenter(col, row);
  state.gardener.x = c.x + 130;
  state.gardener.y = c.y + 66;
  state.gardener.facing = -1;
  state.gardener.moving = false;
  state.selectedTool = tool;
  state.activePlot = { col, row };
  state.hoverPlot = { col, row };
}

function firstRipePlot(state) {
  for (let row = 0; row < FIELD.rows; row += 1) {
    for (let col = 0; col < FIELD.cols; col += 1) {
      const plot = state.plots[row * FIELD.cols + col];
      if (plot.crop && isRipe(plot, seasonOf(state.day).id)) return { col, row, plot };
    }
  }
  return null;
}

/**
 * Set `state` to the named scene and return the screen to draw over it.
 * garden: a lush summer garden, crops at every stage, can in hand (the cover).
 * title: a young spring garden behind the title screen.
 * harvest: a ripe pumpkin about to be picked, basket in hand.
 * autumn: an autumn garden heavy with pumpkins and sunflowers.
 */
export function stageShot(name, state, random) {
  resetWorld(state, random);
  state.seeds = { ...START_SEEDS, carrot: 6, tomato: 4, sunflower: 3, pumpkin: 2 };
  if (name === 'title') {
    advanceDays(state, random, 2);
    poseGardener(state, 1, 1, 'seeds');
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'harvest') {
    advanceDays(state, random, 6);
    const ripe = firstRipePlot(state);
    if (ripe) {
      poseGardener(state, ripe.col, ripe.row, 'harvest');
      const c = plotCenter(ripe.col, ripe.row);
      addSparkles(state, c.x, c.y - 20, 14, '#ffe066');
      const crop = CROPS[ripe.plot.crop];
      addFloat(state, c.x, c.y - 40, `+${crop.sell * 2} koin ★`, '#ffd94d');
      state.coins += 120;
    } else {
      poseGardener(state, 1, 1, 'harvest');
    }
    return { screen: SCREEN_PLAY, best: state.coins };
  }
  if (name === 'autumn') {
    advanceDays(state, random, 17);
    ripenDays(state, random, 3);
    poseGardener(state, 2, 1, 'water');
    const c = plotCenter(2, 1);
    addDroplets(state, c.x, c.y - 10, 12);
    return { screen: SCREEN_PLAY, best: state.coins };
  }
  // garden (the cover): a full summer garden on day 14.
  advanceDays(state, random, 10);
  ripenDays(state, random, 3);
  poseGardener(state, 1, 1, 'water');
  const c = plotCenter(1, 1);
  addDroplets(state, c.x, c.y - 10, 12);
  return { screen: SCREEN_PLAY, best: state.coins };
}
