// Four Seasons Garden — the garden itself: plots, crops, water, seasons and coins.
// Pure rules: no drawing here, so the shot stager and the live game share one truth.
import {
  CROPS, CROP_ORDER, FIELD, GOAL_COINS, RAIN_CHANCE, SEASONS,
  SEASON_LENGTH_DAYS, STAGES, START_COINS, START_SEEDS, WATER_PER_DAY, YEAR_DAYS,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_PLANTED = 1;
export const EVENT_WATERED = 2;
export const EVENT_HARVESTED = 4;
export const EVENT_BOUGHT = 8;
export const EVENT_DAY = 16;
export const EVENT_YEAR_END = 32;

export function seasonOf(day) {
  const index = Math.floor((day - 1) / SEASON_LENGTH_DAYS) % SEASONS.length;
  return SEASONS[index];
}

export function seasonDayOf(day) {
  return ((day - 1) % SEASON_LENGTH_DAYS) + 1;
}

export function isFavoured(cropId, seasonId) {
  return CROPS[cropId].seasons.includes(seasonId);
}

/** Days of watering a plot needs to ripen: one day more outside a favoured season. */
export function daysNeeded(cropId, seasonId) {
  return CROPS[cropId].days + (isFavoured(cropId, seasonId) ? 0 : 1);
}

/** Growth per watered day: winter soil is cold, so crops grow half as fast. */
export function growthPerDay(seasonId) {
  return seasonId === 'winter' ? 0.5 : 1;
}

/** Which growth stage a plot shows, from its accumulated watered days. */
export function stageOf(plot, seasonId) {
  if (!plot.crop) return STAGES[0];
  const need = daysNeeded(plot.crop, seasonId);
  const fraction = Math.min(1, plot.progress / need);
  for (let i = STAGES.length - 1; i >= 0; i -= 1) {
    if (fraction >= STAGES[i].until - 0.001 || i === 0) {
      if (i === 0 && fraction > 0.01) continue;
      return STAGES[i];
    }
  }
  return STAGES[0];
}

export function isRipe(plot, seasonId) {
  return plot.crop !== null && plot.progress >= daysNeeded(plot.crop, seasonId);
}

export function plotCenter(col, row) {
  return {
    x: FIELD.x + col * (FIELD.plotWidth + FIELD.gapX) + FIELD.plotWidth / 2,
    y: FIELD.y + row * (FIELD.plotHeight + FIELD.gapY) + FIELD.plotHeight / 2,
  };
}

export function plotAtPoint(x, y) {
  for (let row = 0; row < FIELD.rows; row += 1) {
    for (let col = 0; col < FIELD.cols; col += 1) {
      const px = FIELD.x + col * (FIELD.plotWidth + FIELD.gapX);
      const py = FIELD.y + row * (FIELD.plotHeight + FIELD.gapY);
      if (x >= px && x <= px + FIELD.plotWidth && y >= py && y <= py + FIELD.plotHeight) {
        return { col, row };
      }
    }
  }
  return null;
}

export function nearestPlot(state, x, y, maxDistance) {
  let best = null;
  let bestDistance = maxDistance;
  for (let row = 0; row < FIELD.rows; row += 1) {
    for (let col = 0; col < FIELD.cols; col += 1) {
      const c = plotCenter(col, row);
      const d = Math.hypot(c.x - x, c.y - y);
      if (d < bestDistance) {
        bestDistance = d;
        best = { col, row };
      }
    }
  }
  return best;
}

function freshPlot() {
  return { tilled: false, crop: null, progress: 0, water: 0, sparkle: 0 };
}

export function createWorld(random) {
  const plots = [];
  for (let i = 0; i < FIELD.cols * FIELD.rows; i += 1) plots.push(freshPlot());
  const state = {
    day: 1,
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    plots,
    weatherToday: random.chance(RAIN_CHANCE) ? 'rain' : 'sun',
    weatherTomorrow: random.chance(RAIN_CHANCE) ? 'rain' : 'sun',
    selectedCrop: 'carrot',
    selectedTool: 'water',
    hoverPlot: null,
    activePlot: null,
    gardener: { x: FIELD.x + FIELD.plotWidth / 2, y: FIELD.y + FIELD.rows * (FIELD.plotHeight + FIELD.gapY) + 40, facing: 1, moving: false, walkPhase: 0 },
    particles: [],
    floats: [],
    message: '',
    messageUntil: 0,
    harvested: 0,
    earned: 0,
    earnedToday: 0,
    harvestedToday: 0,
    plantedCount: 0,
    wateredCount: 0,
    yearOver: false,
    won: false,
    best: 0,
    time: 0,
  };
  return state;
}

export function resetWorld(state, random) {
  const fresh = createWorld(random);
  fresh.best = state.best;
  Object.keys(fresh).forEach((key) => {
    state[key] = fresh[key];
  });
}

/** A short toast message above the garden. `now` is the world's clock in seconds. */
export function say(state, text, now) {
  state.message = text;
  state.messageUntil = now + 2.4;
}

export function addFloat(state, x, y, text, color) {
  state.floats.push({ x, y, text, color: color ?? '#fff7c4', life: 1.4, maxLife: 1.4 });
}

export function addDroplets(state, x, y, count, color) {
  for (let i = 0; i < count; i += 1) {
    state.particles.push({
      kind: 'drop',
      x: x + (Math.random() - 0.5) * 70,
      y: y - 10 - Math.random() * 26,
      vx: (Math.random() - 0.5) * 24,
      vy: 60 + Math.random() * 60,
      life: 0.7 + Math.random() * 0.3,
      maxLife: 1,
      color: color ?? '#5fb7ff',
      size: 2 + Math.random() * 2.5,
    });
  }
}

export function addSparkles(state, x, y, count, color) {
  for (let i = 0; i < count; i += 1) {
    state.particles.push({
      kind: 'spark',
      x: x + (Math.random() - 0.5) * 90,
      y: y + (Math.random() - 0.5) * 40,
      vx: (Math.random() - 0.5) * 16,
      vy: -14 - Math.random() * 22,
      life: 0.9 + Math.random() * 0.5,
      maxLife: 1.4,
      color: color ?? '#ffe066',
      size: 2 + Math.random() * 3,
    });
  }
}

export function addLeaves(state, x, y, count) {
  for (let i = 0; i < count; i += 1) {
    state.particles.push({
      kind: 'leaf',
      x: x + (Math.random() - 0.5) * 60,
      y: y - Math.random() * 20,
      vx: (Math.random() - 0.5) * 30,
      vy: 24 + Math.random() * 30,
      life: 1.2 + Math.random() * 0.6,
      maxLife: 1.8,
      color: ['#7bc96f', '#e8a13c', '#d95f4b'][Math.floor(Math.random() * 3)],
      size: 3 + Math.random() * 3,
    });
  }
}

/** Advance particles and floating texts by dt seconds. */
export function stepFx(state, dt) {
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const f of state.floats) {
    f.y -= 26 * dt;
    f.life -= dt;
  }
  state.floats = state.floats.filter((f) => f.life > 0);
  for (const plot of state.plots) {
    if (plot.sparkle > 0) plot.sparkle = Math.max(0, plot.sparkle - dt);
  }
}

function plotIndex(col, row) {
  return row * FIELD.cols + col;
}

/**
 * Use the current tool on a plot. Returns an event bitmask and says what happened.
 * The rules: hoe tills untilled soil, seeds plant on tilled empty soil, water soaks
 * a planted plot, harvest picks a ripe crop for coins.
 */
export function applyTool(state, col, row, now) {
  const plot = state.plots[plotIndex(col, row)];
  const center = plotCenter(col, row);
  const season = seasonOf(state.day);
  const tool = state.selectedTool;
  state.activePlot = { col, row };

  if (tool === 'hoe') {
    if (plot.tilled) {
      say(state, 'Bedengan ini sudah digali.', now);
      return EVENT_NONE;
    }
    if (plot.crop) {
      say(state, 'Sudah ada tanaman di sini.', now);
      return EVENT_NONE;
    }
    plot.tilled = true;
    plot.water = 20;
    addLeaves(state, center.x, center.y + 20, 6);
    say(state, 'Bedengan siap ditanami!', now);
    return EVENT_NONE;
  }

  if (tool === 'seeds') {
    const cropId = state.selectedCrop;
    const crop = CROPS[cropId];
    if (!plot.tilled) {
      say(state, 'Gali dulu bedengannya dengan cangkul.', now);
      return EVENT_NONE;
    }
    if (plot.crop) {
      say(state, 'Bedengan ini sudah ditanami.', now);
      return EVENT_NONE;
    }
    if (state.seeds[cropId] <= 0) {
      say(state, `Benih ${crop.name} habis — beli di toko (B).`, now);
      return EVENT_NONE;
    }
    state.seeds[cropId] -= 1;
    plot.crop = cropId;
    plot.progress = 0;
    plot.water = Math.max(plot.water, 30);
    plot.sparkle = 1.2;
    state.plantedCount += 1;
    addSparkles(state, center.x, center.y, 8, '#b8f5a0');
    say(state, `${crop.name} ditanam — siram supaya tumbuh.`, now);
    return EVENT_PLANTED;
  }

  if (tool === 'water') {
    if (!plot.tilled) {
      say(state, 'Tidak ada yang perlu disiram di sini.', now);
      return EVENT_NONE;
    }
    if (plot.water >= 95) {
      say(state, 'Tanahnya sudah basah.', now);
      return EVENT_NONE;
    }
    plot.water = 100;
    state.wateredCount += 1;
    addDroplets(state, center.x, center.y - 10, 14);
    say(state, 'Disiram! Tanaman tumbuh semalaman.', now);
    return EVENT_WATERED;
  }

  // harvest
  if (!plot.crop) {
    say(state, 'Tidak ada yang bisa dipanen.', now);
    return EVENT_NONE;
  }
  if (!isRipe(plot, season.id)) {
    const stage = stageOf(plot, season.id);
    say(state, `${CROPS[plot.crop].name} masih ${stage.name.toLowerCase()} — sabar ya.`, now);
    return EVENT_NONE;
  }
  const crop = CROPS[plot.crop];
  const bonus = isFavoured(plot.crop, season.id);
  const price = crop.sell * (bonus ? 2 : 1);
  state.coins += price;
  state.earned += price;
  state.earnedToday += price;
  state.harvested += 1;
  state.harvestedToday += 1;
  addFloat(state, center.x, center.y - 30, `+${price} koin${bonus ? ' ★' : ''}`, bonus ? '#ffd94d' : '#fff7c4');
  addSparkles(state, center.x, center.y, 12, '#ffe066');
  say(state, bonus ? `Panen Musim! ${crop.name} laku ${price} koin!` : `${crop.name} dipanen — +${price} koin.`, now);
  state.plots[plotIndex(col, row)] = { ...freshPlot(), tilled: true, water: 25 };
  return EVENT_HARVESTED;
}

/** Buy one seed of the selected crop, if the garden can afford it. */
export function buySeed(state, cropId, now) {
  const crop = CROPS[cropId];
  if (state.coins < crop.seedCost) {
    say(state, `Koin kurang — ${crop.name} seharga ${crop.seedCost}.`, now);
    return EVENT_NONE;
  }
  state.coins -= crop.seedCost;
  state.seeds[cropId] += 1;
  say(state, `Beli 1 benih ${crop.name} (${crop.seedCost} koin).`, now);
  return EVENT_BOUGHT;
}

/**
 * End the day: watered crops grow, water dries, rain soaks the garden, and the
 * calendar turns. Returns a summary for the night panel.
 */
export function endDay(state, random) {
  const season = seasonOf(state.day);
  const rained = state.weatherTomorrow === 'rain';
  let grew = 0;
  let thirsty = 0;
  for (const plot of state.plots) {
    if (!plot.crop) continue;
    if (plot.water > 0 || rained) {
      const before = plot.progress;
      plot.progress += growthPerDay(season.id);
      if (plot.progress > before) grew += 1;
    } else {
      thirsty += 1;
    }
    plot.water = rained ? 100 : Math.max(0, plot.water - WATER_PER_DAY);
  }
  const summary = {
    day: state.day,
    season: season.name,
    harvestedToday: state.harvestedToday,
    earnedToday: state.earnedToday,
    grew,
    thirsty,
    rained,
    coins: state.coins,
  };
  state.earnedToday = 0;
  state.harvestedToday = 0;
  state.day += 1;
  state.weatherToday = state.weatherTomorrow;
  state.weatherTomorrow = random.chance(RAIN_CHANCE) ? 'rain' : 'sun';
  if (state.day > YEAR_DAYS) {
    state.yearOver = true;
    state.won = state.coins >= GOAL_COINS;
    if (state.coins > state.best) state.best = state.coins;
  }
  return summary;
}

/** Coins still needed to reach the year's goal. */
export function coinsToGoal(state) {
  return Math.max(0, GOAL_COINS - state.coins);
}

export { CROP_ORDER };
