// Four Seasons Garden — tuning, crops and seasons.
// One clear job: every number the game balances on lives here.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;
export const STEP = 1 / 60;
export const BEST_KEY = 'four-seasons-garden-best';

// The garden: 4 beds across, 3 down. Plots are laid out in field coordinates.
export const FIELD = {
  x: 56,
  y: 108,
  cols: 4,
  rows: 3,
  plotWidth: 208,
  plotHeight: 128,
  gapX: 18,
  gapY: 16,
};

export const SEASON_LENGTH_DAYS = 8;
export const SEASONS = [
  { id: 'spring', name: 'Musim Semi', icon: 'flower', sky: ['#bfe8ff', '#e8f7d9'], grass: '#79c94f', grassDark: '#5da83c' },
  { id: 'summer', name: 'Musim Panas', icon: 'sun', sky: ['#8fd4ff', '#fff3c4'], grass: '#69b93f', grassDark: '#4f9c2e' },
  { id: 'autumn', name: 'Musim Gugur', icon: 'leaf', sky: ['#ffd9a0', '#ffeecf'], grass: '#a8a04a', grassDark: '#8a8440' },
  { id: 'winter', name: 'Musim Dingin', icon: 'snow', sky: ['#dfe9f5', '#f4f7fb'], grass: '#c9d6c2', grassDark: '#a9bfa4' },
];
export const YEAR_DAYS = SEASON_LENGTH_DAYS * SEASONS.length; // 32
export const GOAL_COINS = 1000;

// Crops: growthDays is the days of watering a plot needs to ripen in a favoured
// season; outside it the crop needs one day more. sell is the base price; a
// favoured season doubles it at harvest ("Panen Musim!").
export const CROPS = {
  carrot: {
    id: 'carrot', name: 'Wortel', days: 2, seedCost: 5, sell: 10,
    seasons: ['spring', 'autumn'], leaf: '#3f9e2e', fruit: '#ff8c2e',
    blurb: 'Cepat panen, cocok untuk awal musim.',
  },
  tomato: {
    id: 'tomato', name: 'Tomat', days: 3, seedCost: 12, sell: 22,
    seasons: ['summer'], leaf: '#2e7d32', fruit: '#e53935',
    blurb: 'Manis di musim panas, buahnya lebat.',
  },
  sunflower: {
    id: 'sunflower', name: 'Bunga Matahari', days: 4, seedCost: 14, sell: 26,
    seasons: ['summer'], leaf: '#4c9a2a', fruit: '#ffc233',
    blurb: 'Tinggi menjulang, mengikuti matahari.',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Labu', days: 5, seedCost: 20, sell: 48,
    seasons: ['autumn'], leaf: '#3d8b37', fruit: '#ff7b1c',
    blurb: 'Lambat tapi besar, raja musim gugur.',
  },
};
export const CROP_ORDER = ['carrot', 'tomato', 'sunflower', 'pumpkin'];

// Growth stages, as fractions of the days a crop needs.
export const STAGES = [
  { id: 'seed', name: 'Benih', until: 0.01 },
  { id: 'sprout', name: 'Kecambah', until: 0.3 },
  { id: 'growing', name: 'Tumbuh', until: 0.6 },
  { id: 'mature', name: 'Dewasa', until: 0.99 },
  { id: 'ripe', name: 'Siap Panen!', until: 1.0 },
];

export const TOOLS = {
  hoe: { id: 'hoe', name: 'Cangkul', key: '1', hint: 'Gali bedengan' },
  seeds: { id: 'seeds', name: 'Benih', key: '2', hint: 'Tanam benih' },
  water: { id: 'water', name: 'Ember Siram', key: '3', hint: 'Siram bedengan' },
  harvest: { id: 'harvest', name: 'Keranjang', key: '4', hint: 'Panen hasil' },
};
export const TOOL_ORDER = ['hoe', 'seeds', 'water', 'harvest'];

export const START_COINS = 40;
export const START_SEEDS = { carrot: 4, tomato: 2, sunflower: 1, pumpkin: 0 };
export const WATER_PER_DAY = 45;
export const RAIN_CHANCE = 0.28;
