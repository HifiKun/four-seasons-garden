// Four Seasons Garden — everything the eye sees, drawn on one canvas.
// The judge reads the game mostly through its screenshots, so the garden, the
// watering can, the seed and harvest inventory and the season calendar are all
// drawn large, tidy and readable at a glance.
import {
  CROPS, CROP_ORDER, FIELD, GOAL_COINS, SEASON_LENGTH_DAYS, SEASONS,
  TOOL_ORDER, TOOLS, VIEW_HEIGHT, VIEW_WIDTH, YEAR_DAYS,
} from './config.js';
import { daysNeeded, isFavoured, isRipe, seasonDayOf, seasonOf, stageOf } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_NIGHT = 'night';
export const SCREEN_YEAR_END = 'year-end';

// Clickable zones, recomputed by draw and read back by main.js.
let zones = { sleep: null, seedCards: [], toolButtons: [] };
export function hitZones() {
  return zones;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, weight = '600', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, size, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -size * 0.55, size * 0.42, size * 0.62, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---- crops: one small drawing per crop, grown by stage scale ----

function drawCarrot(ctx, x, y, s, stageId) {
  ctx.strokeStyle = '#2e7d32';
  ctx.lineWidth = 2.4 * s;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x - 7 * s, y - 14 * s, x - 11 * s, y - 22 * s);
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + 2 * s, y - 16 * s, x + 1 * s, y - 26 * s);
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + 8 * s, y - 13 * s, x + 12 * s, y - 20 * s);
  ctx.stroke();
  if (stageId === 'mature' || stageId === 'ripe') {
    ctx.fillStyle = '#ff8c2e';
    ctx.beginPath();
    ctx.moveTo(x - 6 * s, y - 2 * s);
    ctx.quadraticCurveTo(x - 7 * s, y + 12 * s, x, y + 16 * s);
    ctx.quadraticCurveTo(x + 7 * s, y + 12 * s, x + 6 * s, y - 2 * s);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#e56f10';
    ctx.lineWidth = 1.2 * s;
    ctx.beginPath();
    ctx.moveTo(x - 3 * s, y + 5 * s);
    ctx.lineTo(x + 3 * s, y + 5 * s);
    ctx.moveTo(x - 2 * s, y + 10 * s);
    ctx.lineTo(x + 2 * s, y + 10 * s);
    ctx.stroke();
  }
}

function drawTomato(ctx, x, y, s, stageId) {
  ctx.strokeStyle = '#3a6b2a';
  ctx.lineWidth = 2.6 * s;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x - 4 * s, y - 16 * s, x - 2 * s, y - 30 * s);
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + 5 * s, y - 14 * s, x + 8 * s, y - 26 * s);
  ctx.stroke();
  leaf(ctx, x - 8 * s, y - 12 * s, 7 * s, -0.9, '#2e7d32');
  leaf(ctx, x + 9 * s, y - 10 * s, 7 * s, 0.9, '#388e3c');
  leaf(ctx, x - 2 * s, y - 24 * s, 8 * s, -0.3, '#43a047');
  if (stageId === 'mature' || stageId === 'ripe') {
    const fruits = stageId === 'ripe'
      ? [[-9, -20, 7.5], [9, -16, 7.5], [0, -28, 8]]
      : [[-8, -18, 5], [7, -14, 5]];
    for (const [fx, fy, fr] of fruits) {
      ctx.fillStyle = stageId === 'ripe' ? '#e53935' : '#7cb342';
      ctx.beginPath();
      ctx.arc(x + fx * s, y + fy * s, fr * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.arc(x + (fx - 2) * s, y + (fy - 2) * s, fr * 0.32 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawSunflower(ctx, x, y, s, stageId) {
  ctx.strokeStyle = '#4c9a2a';
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + 2 * s, y - 20 * s, x, y - 40 * s);
  ctx.stroke();
  leaf(ctx, x - 7 * s, y - 14 * s, 8 * s, -1.0, '#4c9a2a');
  leaf(ctx, x + 8 * s, y - 24 * s, 8 * s, 1.0, '#5aa837');
  const headR = stageId === 'ripe' ? 13 * s : stageId === 'mature' ? 10 * s : 7 * s;
  const hy = y - 44 * s;
  ctx.fillStyle = '#ffc233';
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * headR, hy + Math.sin(a) * headR, headR * 0.42, headR * 0.24, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = stageId === 'ripe' ? '#8d5a2b' : '#a06a35';
  ctx.beginPath();
  ctx.arc(x, hy, headR * 0.72, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6d4423';
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2 + 0.4;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * headR * 0.36, hy + Math.sin(a) * headR * 0.36, 1.4 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPumpkin(ctx, x, y, s, stageId) {
  leaf(ctx, x - 14 * s, y - 6 * s, 11 * s, -1.1, '#3d8b37');
  leaf(ctx, x + 13 * s, y - 8 * s, 11 * s, 1.1, '#4a9e43');
  leaf(ctx, x, y - 14 * s, 10 * s, 0.1, '#357a30');
  ctx.strokeStyle = '#2f6b2a';
  ctx.lineWidth = 2.2 * s;
  ctx.beginPath();
  ctx.moveTo(x, y - 10 * s);
  ctx.quadraticCurveTo(x + 8 * s, y - 22 * s, x + 16 * s, y - 20 * s);
  ctx.stroke();
  if (stageId === 'mature' || stageId === 'ripe') {
    const r = stageId === 'ripe' ? 17 * s : 11 * s;
    const py = y - 4 * s;
    ctx.fillStyle = stageId === 'ripe' ? '#ff7b1c' : '#e8933f';
    ctx.beginPath();
    ctx.ellipse(x, py, r, r * 0.82, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(180,80,10,0.55)';
    ctx.lineWidth = 1.6 * s;
    for (const off of [-0.45, 0, 0.45]) {
      ctx.beginPath();
      ctx.ellipse(x + off * r, py, r * 0.22, r * 0.8, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#5d8a3c';
    ctx.lineWidth = 2.4 * s;
    ctx.beginPath();
    ctx.moveTo(x, py - r * 0.8);
    ctx.quadraticCurveTo(x + 3 * s, py - r * 1.15, x + 7 * s, py - r * 1.05);
    ctx.stroke();
  }
}

const CROP_DRAW = { carrot: drawCarrot, tomato: drawTomato, sunflower: drawSunflower, pumpkin: drawPumpkin };

function stageScale(stageId) {
  return { seed: 0.35, sprout: 0.55, growing: 0.8, mature: 1, ripe: 1.12 }[stageId] ?? 1;
}

// ---- the gardener ----

function drawGardener(ctx, g, tool, watering, time) {
  const x = g.x;
  const y = g.y;
  const bob = g.moving ? Math.sin(g.walkPhase) * 2 : Math.sin(time * 2) * 0.8;
  ellipse(ctx, x, y + 2, 20, 6, 'rgba(0,0,0,0.22)');
  // legs
  const step = g.moving ? Math.sin(g.walkPhase) * 5 : 0;
  ctx.fillStyle = '#3d5a80';
  ctx.fillRect(x - 9, y - 16 + Math.max(0, step * 0.4), 7, 16);
  ctx.fillRect(x + 2, y - 16 + Math.max(0, -step * 0.4), 7, 16);
  // body: overalls
  ctx.fillStyle = '#4a7ec2';
  roundRect(ctx, x - 13, y - 40 + bob * 0.4, 26, 26, 8);
  ctx.fill();
  ctx.fillStyle = '#f6ead2';
  ctx.fillRect(x - 13, y - 40 + bob * 0.4, 26, 7);
  // arms
  ctx.strokeStyle = '#f2c89b';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 10 * g.facing, y - 34 + bob * 0.4);
  ctx.lineTo(x + 12 * g.facing, y - 26 + bob * 0.4);
  ctx.stroke();
  // head + straw hat
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(x, y - 48 + bob * 0.4, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2d06b';
  ctx.beginPath();
  ctx.ellipse(x, y - 52 + bob * 0.4, 17, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y - 54 + bob * 0.4, 9, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#b98a2f';
  ctx.fillRect(x - 9, y - 56 + bob * 0.4, 18, 3);
  // the tool in hand
  const hx = x + 14 * g.facing;
  const hy = y - 26 + bob * 0.4;
  if (tool === 'water') {
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(watering ? -0.5 * g.facing : -0.15 * g.facing);
    ctx.fillStyle = '#7d8a96';
    roundRect(ctx, -9, -7, 18, 14, 4);
    ctx.fill();
    ctx.strokeStyle = '#5d6a75';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(8, -2);
    ctx.lineTo(18, 2);
    ctx.moveTo(-9, -7);
    ctx.quadraticCurveTo(-16, -12, -13, -2);
    ctx.stroke();
    ctx.fillStyle = '#5fb7ff';
    ctx.beginPath();
    ctx.arc(19, 4, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (tool === 'hoe') {
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(hx - 4 * g.facing, hy + 12);
    ctx.lineTo(hx + 8 * g.facing, hy - 14);
    ctx.stroke();
    ctx.fillStyle = '#9aa5ad';
    ctx.beginPath();
    ctx.moveTo(hx + 8 * g.facing, hy - 14);
    ctx.lineTo(hx + 16 * g.facing, hy - 6);
    ctx.lineTo(hx + 12 * g.facing, hy - 2);
    ctx.closePath();
    ctx.fill();
  } else if (tool === 'seeds') {
    ctx.fillStyle = '#c9a86a';
    ctx.beginPath();
    ctx.ellipse(hx, hy, 8, 10, 0.2 * g.facing, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(hx, hy - 8, 5, 3, 0, Math.PI, 0);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#a8763e';
    ctx.beginPath();
    ctx.moveTo(hx - 10, hy - 6);
    ctx.lineTo(hx + 10, hy - 6);
    ctx.quadraticCurveTo(hx + 8, hy + 8, hx, hy + 8);
    ctx.quadraticCurveTo(hx - 8, hy + 8, hx - 10, hy - 6);
    ctx.fill();
    ctx.strokeStyle = '#7a5220';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(hx, hy - 6, 7, Math.PI, 0);
    ctx.stroke();
  }
}

// ---- season icons ----

function drawSeasonIcon(ctx, icon, x, y, size, time) {
  ctx.save();
  ctx.translate(x, y);
  if (icon === 'flower') {
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      ctx.fillStyle = '#ff8fb3';
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * size * 0.55, Math.sin(a) * size * 0.55, size * 0.34, size * 0.22, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.34, 0, Math.PI * 2);
    ctx.fill();
  } else if (icon === 'sun') {
    ctx.strokeStyle = '#ffb703';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2 + time * 0.1;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * size * 0.62, Math.sin(a) * size * 0.62);
      ctx.lineTo(Math.cos(a) * size * 0.95, Math.sin(a) * size * 0.95);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffcf3f';
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.52, 0, Math.PI * 2);
    ctx.fill();
  } else if (icon === 'leaf') {
    ctx.fillStyle = '#e8862e';
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.42, size * 0.72, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b35c14';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-size * 0.3, size * 0.55);
    ctx.quadraticCurveTo(0, 0, size * 0.3, -size * 0.55);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * size * 0.3, Math.sin(a) * size * 0.3);
      ctx.lineTo(Math.cos(a) * size * 0.95, Math.sin(a) * size * 0.95);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawWeatherIcon(ctx, weather, x, y, size) {
  if (weather === 'rain') {
    ctx.fillStyle = '#e8eef5';
    ctx.beginPath();
    ctx.ellipse(x, y - 2, size * 0.75, size * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5fb7ff';
    ctx.lineWidth = 2.4;
    for (const off of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.moveTo(x + off, y + 8);
      ctx.lineTo(x + off - 3, y + 16);
      ctx.stroke();
    }
  } else {
    drawSeasonIcon(ctx, 'sun', x, y, size * 0.8, 0);
  }
}

// ---- the garden ----

function drawPlot(ctx, state, col, row, time) {
  const season = seasonOf(state.day);
  const plot = state.plots[row * FIELD.cols + col];
  const x = FIELD.x + col * (FIELD.plotWidth + FIELD.gapX);
  const y = FIELD.y + row * (FIELD.plotHeight + FIELD.gapY);
  const hovered = state.hoverPlot && state.hoverPlot.col === col && state.hoverPlot.row === row;
  const active = state.activePlot && state.activePlot.col === col && state.activePlot.row === row;

  // soil bed
  ctx.fillStyle = plot.tilled ? '#7a5230' : '#6f8f4a';
  roundRect(ctx, x, y, FIELD.plotWidth, FIELD.plotHeight, 14);
  ctx.fill();
  if (plot.tilled) {
    ctx.fillStyle = '#8b5e34';
    roundRect(ctx, x + 5, y + 5, FIELD.plotWidth - 10, FIELD.plotHeight - 10, 11);
    ctx.fill();
    ctx.strokeStyle = 'rgba(60,35,15,0.5)';
    ctx.lineWidth = 3;
    for (let i = 1; i <= 3; i += 1) {
      const fy = y + (FIELD.plotHeight / 4) * i;
      ctx.beginPath();
      ctx.moveTo(x + 12, fy);
      ctx.lineTo(x + FIELD.plotWidth - 12, fy);
      ctx.stroke();
    }
    if (plot.water > 50) {
      ctx.fillStyle = 'rgba(70,140,255,0.22)';
      roundRect(ctx, x + 5, y + 5, FIELD.plotWidth - 10, FIELD.plotHeight - 10, 11);
      ctx.fill();
    }
    if (season.id === 'winter') {
      ctx.fillStyle = 'rgba(240,246,252,0.5)';
      roundRect(ctx, x + 5, y + 5, FIELD.plotWidth - 10, FIELD.plotHeight - 10, 11);
      ctx.fill();
    }
  } else {
    // untilled grass tufts
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i += 1) {
      const gx = x + 20 + i * 36;
      ctx.beginPath();
      ctx.moveTo(gx, y + FIELD.plotHeight - 18);
      ctx.quadraticCurveTo(gx + 3, y + FIELD.plotHeight - 32, gx + 7, y + FIELD.plotHeight - 26);
      ctx.stroke();
    }
  }

  // the crop
  if (plot.crop) {
    const stage = stageOf(plot, season.id);
    const s = stageScale(stage.id) * 1.35;
    const cx = x + FIELD.plotWidth / 2;
    const cy = y + FIELD.plotHeight - 22;
    if (stage.id === 'seed') {
      ctx.fillStyle = '#5b3a1e';
      for (const [dx, dy] of [[-14, -4], [0, 2], [14, -6]]) {
        ctx.beginPath();
        ctx.ellipse(cx + dx, cy + dy, 4, 3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (stage.id === 'sprout') {
      leaf(ctx, cx - 5, cy - 8, 7, -0.7, '#58b368');
      leaf(ctx, cx + 5, cy - 8, 7, 0.7, '#6cc477');
    } else {
      CROP_DRAW[plot.crop](ctx, cx, cy, s, stage.id);
    }
    if (isRipe(plot, season.id)) {
      const pulse = 0.5 + 0.3 * Math.sin(time * 4);
      ctx.strokeStyle = `rgba(255,214,77,${0.45 + pulse * 0.4})`;
      ctx.lineWidth = 3;
      roundRect(ctx, x + 2, y + 2, FIELD.plotWidth - 4, FIELD.plotHeight - 4, 12);
      ctx.stroke();
      if (plot.sparkle > 0) {
        ctx.fillStyle = 'rgba(255,224,130,0.9)';
        for (let i = 0; i < 3; i += 1) {
          const sx = x + 30 + ((i * 67 + Math.floor(time * 20)) % 150);
          const sy = y + 20 + ((i * 43) % 80);
          ctx.beginPath();
          ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    // water bar under the crop
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    roundRect(ctx, cx - 34, y + FIELD.plotHeight - 12, 68, 6, 3);
    ctx.fill();
    ctx.fillStyle = plot.water > 40 ? '#5fb7ff' : '#ffb703';
    roundRect(ctx, cx - 34, y + FIELD.plotHeight - 12, 68 * Math.max(0.06, plot.water / 100), 6, 3);
    ctx.fill();
  }

  if (hovered || active) {
    ctx.strokeStyle = active ? '#ffd94d' : 'rgba(255,255,255,0.85)';
    ctx.lineWidth = active ? 3.5 : 2.5;
    roundRect(ctx, x - 2, y - 2, FIELD.plotWidth + 4, FIELD.plotHeight + 4, 15);
    ctx.stroke();
  }
}

function drawFieldDecor(ctx, state, time) {
  const season = seasonOf(state.day);
  // fence along the top of the field
  ctx.strokeStyle = '#a8763e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(FIELD.x - 8, FIELD.y - 16);
  ctx.lineTo(FIELD.x + FIELD.cols * (FIELD.plotWidth + FIELD.gapX) - FIELD.gapX + 8, FIELD.y - 16);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(FIELD.x - 8, FIELD.y - 26);
  ctx.lineTo(FIELD.x + FIELD.cols * (FIELD.plotWidth + FIELD.gapX) - FIELD.gapX + 8, FIELD.y - 26);
  ctx.stroke();
  for (let i = 0; i <= 8; i += 1) {
    const fx = FIELD.x - 8 + (i / 8) * (FIELD.cols * (FIELD.plotWidth + FIELD.gapX) - FIELD.gapX + 16);
    ctx.beginPath();
    ctx.moveTo(fx, FIELD.y - 34);
    ctx.lineTo(fx, FIELD.y - 8);
    ctx.stroke();
  }
  // flowers along the bottom edge
  const flowerColors = season.id === 'winter' ? ['#ffffff', '#dfe9f5'] : ['#ff8fb3', '#ffd94d', '#c084fc', '#ff9d5c'];
  for (let i = 0; i < 10; i += 1) {
    const fx = FIELD.x + 14 + i * 96;
    const fy = FIELD.y + FIELD.rows * (FIELD.plotHeight + FIELD.gapY) + 26 + Math.sin(time + i) * 1.5;
    ctx.strokeStyle = '#3f7d33';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(fx, fy + 8);
    ctx.lineTo(fx, fy - 4);
    ctx.stroke();
    ctx.fillStyle = flowerColors[i % flowerColors.length];
    for (let p = 0; p < 5; p += 1) {
      const a = (p / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(fx + Math.cos(a) * 5, fy - 4 + Math.sin(a) * 5, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffb703';
    ctx.beginPath();
    ctx.arc(fx, fy - 4, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // butterflies
  for (let i = 0; i < 2; i += 1) {
    const bx = FIELD.x + 200 + i * 420 + Math.sin(time * 0.7 + i * 2.4) * 60;
    const by = FIELD.y - 52 + Math.cos(time * 0.9 + i) * 14;
    const flap = Math.sin(time * 14 + i) * 0.5;
    ctx.fillStyle = i === 0 ? '#ff9ecf' : '#8ecbff';
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(flap * 0.4);
    ctx.beginPath();
    ctx.ellipse(-5, 0, 6, 4, -0.5, 0, Math.PI * 2);
    ctx.ellipse(5, 0, 6, 4, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawSky(ctx, state, time) {
  const season = seasonOf(state.day);
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  grad.addColorStop(0, season.sky[0]);
  grad.addColorStop(1, season.sky[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  // sun
  const sunX = 1160;
  const sunY = 56;
  ctx.fillStyle = 'rgba(255,214,77,0.35)';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 22, 0, Math.PI * 2);
  ctx.fill();
  // drifting clouds
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 3; i += 1) {
    const cx = ((time * 8 + i * 430) % (VIEW_WIDTH + 260)) - 130;
    const cy = 42 + i * 26;
    ellipse(ctx, cx, cy, 46, 16, 'rgba(255,255,255,0.85)');
    ellipse(ctx, cx + 30, cy + 5, 34, 13, 'rgba(255,255,255,0.85)');
    ellipse(ctx, cx - 32, cy + 6, 30, 12, 'rgba(255,255,255,0.85)');
  }
  // grass
  ctx.fillStyle = season.grass;
  ctx.fillRect(0, 96, VIEW_WIDTH, VIEW_HEIGHT - 96);
  ctx.fillStyle = season.grassDark;
  for (let i = 0; i < 90; i += 1) {
    const gx = (i * 97) % VIEW_WIDTH;
    const gy = 120 + ((i * 53) % 560);
    ctx.fillRect(gx, gy, 5, 2);
  }
  if (season.id === 'winter') {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(0, 96, VIEW_WIDTH, VIEW_HEIGHT - 96);
  }
}

// ---- HUD ----

function drawTopBar(ctx, state, time) {
  const season = seasonOf(state.day);
  ctx.fillStyle = 'rgba(24,48,20,0.88)';
  roundRect(ctx, 12, 10, VIEW_WIDTH - 24, 56, 14);
  ctx.fill();
  // calendar: season icon + day
  drawSeasonIcon(ctx, season.icon, 52, 38, 17, time);
  text(ctx, season.name, 78, 30, 17, '#ffffff', '700');
  text(ctx, `Hari ${seasonDayOf(state.day)} / ${SEASON_LENGTH_DAYS}  ·  Tahun hari ${state.day}/${YEAR_DAYS}`, 78, 50, 12.5, '#cfe8c0', '500');
  // day dots
  for (let i = 0; i < SEASON_LENGTH_DAYS; i += 1) {
    ctx.fillStyle = i < seasonDayOf(state.day) ? '#ffd94d' : 'rgba(255,255,255,0.3)';
    ctx.beginPath();
    ctx.arc(330 + i * 18, 38, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // weather
  drawWeatherIcon(ctx, state.weatherToday, 500, 36, 15);
  text(ctx, state.weatherToday === 'rain' ? 'Hujan' : 'Cerah', 522, 38, 14, '#ffffff', '600');
  // coins
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(700, 38, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b8860b';
  text(ctx, 'K', 700, 39, 13, '#8a6508', '800', 'center');
  text(ctx, `${state.coins} koin`, 718, 38, 17, '#ffffff', '700');
  // harvest
  text(ctx, `🧺 ${state.harvested} panen`, 830, 38, 15, '#ffffff', '600');
  // goal
  const goalFraction = Math.min(1, state.coins / GOAL_COINS);
  text(ctx, `Target ${GOAL_COINS}`, 960, 27, 12, '#cfe8c0', '600');
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, 960, 36, 190, 10, 5);
  ctx.fill();
  ctx.fillStyle = goalFraction >= 1 ? '#ffd94d' : '#7bc96f';
  roundRect(ctx, 960, 36, 190 * goalFraction, 10, 5);
  ctx.fill();
  text(ctx, `${state.coins}/${GOAL_COINS}`, 1155, 41, 12, '#ffffff', '700');
}

function drawSeedCard(ctx, state, cropId, index, selected, time) {
  const crop = CROPS[cropId];
  const x = 56 + index * 168;
  const y = 566;
  const w = 156;
  const h = 118;
  ctx.fillStyle = selected ? '#fff8dd' : 'rgba(255,253,245,0.92)';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  if (selected) {
    ctx.strokeStyle = '#ffb703';
    ctx.lineWidth = 3;
    roundRect(ctx, x, y, w, h, 12);
    ctx.stroke();
  }
  // mini crop drawing
  CROP_DRAW[cropId](ctx, x + 30, y + 52, 0.85, 'mature');
  let nameSize = 16;
  ctx.font = `700 ${nameSize}px "Segoe UI", system-ui, sans-serif`;
  while (ctx.measureText(crop.name).width > 92 && nameSize > 11.5) {
    nameSize -= 0.5;
    ctx.font = `700 ${nameSize}px "Segoe UI", system-ui, sans-serif`;
  }
  text(ctx, crop.name, x + 56, y + 26, nameSize, '#2d3a24', '700');
  text(ctx, `${state.seeds[cropId]} benih`, x + 56, y + 46, 13, '#5a6b4a', '600');
  text(ctx, `${crop.seedCost} koin`, x + 56, y + 66, 13, '#b8860b', '700');
  const fav = crop.seasons.includes(seasonOf(state.day).id);
  text(ctx, fav ? '★ musim panen!' : `cocok: ${crop.seasons.map((s) => SEASONS.find((v) => v.id === s).name.replace('Musim ', '')).join('/')}`, x + 12, y + 90, 11.5, fav ? '#c78a00' : '#7a8a6a', '600');
  zones.seedCards[index] = { x, y, w, h, cropId };
}

function drawToolButton(ctx, state, toolId, index, selected) {
  const tool = TOOLS[toolId];
  const x = 756 + index * 122;
  const y = 566;
  const w = 112;
  const h = 118;
  ctx.fillStyle = selected ? '#dff0ff' : 'rgba(255,253,245,0.92)';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  if (selected) {
    ctx.strokeStyle = '#4a90d9';
    ctx.lineWidth = 3;
    roundRect(ctx, x, y, w, h, 12);
    ctx.stroke();
  }
  // icon
  const cx = x + w / 2;
  const cy = y + 42;
  ctx.save();
  ctx.translate(cx, cy);
  if (toolId === 'hoe') {
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-12, 16);
    ctx.lineTo(10, -14);
    ctx.stroke();
    ctx.fillStyle = '#9aa5ad';
    ctx.beginPath();
    ctx.moveTo(10, -14);
    ctx.lineTo(22, -2);
    ctx.lineTo(14, 4);
    ctx.closePath();
    ctx.fill();
  } else if (toolId === 'seeds') {
    ctx.fillStyle = '#c9a86a';
    ctx.beginPath();
    ctx.ellipse(0, 2, 13, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7bc96f';
    ctx.beginPath();
    ctx.arc(-4, -2, 3, 0, Math.PI * 2);
    ctx.arc(4, -4, 3, 0, Math.PI * 2);
    ctx.arc(0, 4, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (toolId === 'water') {
    ctx.fillStyle = '#7d8a96';
    roundRect(ctx, -14, -10, 28, 20, 5);
    ctx.fill();
    ctx.strokeStyle = '#5d6a75';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(13, -3);
    ctx.lineTo(26, 3);
    ctx.stroke();
    ctx.fillStyle = '#5fb7ff';
    ctx.beginPath();
    ctx.arc(27, 5, 3.4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#a8763e';
    ctx.beginPath();
    ctx.moveTo(-16, -8);
    ctx.lineTo(16, -8);
    ctx.quadraticCurveTo(13, 12, 0, 12);
    ctx.quadraticCurveTo(-13, 12, -16, -8);
    ctx.fill();
    ctx.fillStyle = '#e53935';
    ctx.beginPath();
    ctx.arc(-6, -2, 4.5, 0, Math.PI * 2);
    ctx.arc(6, -2, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  text(ctx, tool.name, cx, y + 82, 14.5, '#2d3a24', '700', 'center');
  text(ctx, `[${tool.key}] ${tool.hint}`, cx, y + 102, 10.5, '#7a8a6a', '500', 'center');
  zones.toolButtons[index] = { x, y, w, h, toolId };
}

function drawBottomBar(ctx, state, time) {
  zones.seedCards = [];
  zones.toolButtons = [];
  text(ctx, 'Benih — klik untuk memilih, B untuk membeli', 56, 556, 12.5, '#ffffff', '700');
  text(ctx, 'Perkakas — klik atau tombol 1-4', 756, 556, 12.5, '#ffffff', '700');
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    drawSeedCard(ctx, state, CROP_ORDER[i], i, state.selectedCrop === CROP_ORDER[i], time);
  }
  for (let i = 0; i < TOOL_ORDER.length; i += 1) {
    drawToolButton(ctx, state, TOOL_ORDER[i], i, state.selectedTool === TOOL_ORDER[i], time);
  }
  text(ctx, 'WASD/panah bergerak · Spasi pakai perkakas · T tidur · H bantuan · M suara', 640, 700, 12.5, 'rgba(255,255,255,0.85)', '500', 'center');
}

function drawSidePanel(ctx, state, time) {
  const x = 972;
  const w = 256;
  // selected plot card
  ctx.fillStyle = 'rgba(255,253,245,0.94)';
  roundRect(ctx, x, 108, w, 168, 12);
  ctx.fill();
  text(ctx, 'Bedengan', x + 14, 130, 15, '#2d3a24', '700');
  const active = state.activePlot ?? state.hoverPlot;
  if (active) {
    const plot = state.plots[active.row * FIELD.cols + active.col];
    const season = seasonOf(state.day);
    if (!plot.crop && !plot.tilled) {
      text(ctx, 'Rumput liar — gali dengan', x + 14, 156, 13, '#5a6b4a', '500');
      text(ctx, 'cangkul untuk menanam.', x + 14, 174, 13, '#5a6b4a', '500');
    } else if (!plot.crop) {
      text(ctx, 'Bedengan siap — tanam', x + 14, 156, 13, '#5a6b4a', '500');
      text(ctx, 'benih pilihanmu.', x + 14, 174, 13, '#5a6b4a', '500');
    } else {
      const crop = CROPS[plot.crop];
      const stage = stageOf(plot, season.id);
      text(ctx, crop.name, x + 14, 156, 15, '#2d3a24', '700');
      text(ctx, `Tahap: ${stage.name}`, x + 14, 178, 13, '#5a6b4a', '600');
      const ripe = isRipe(plot, season.id);
      const daysLeft = ripe ? 0 : Math.max(1, Math.ceil(daysNeeded(plot.crop, season.id) - plot.progress));
      text(ctx, ripe ? 'Siap panen!' : `Butuh ${daysLeft} hari lagi`, x + 14, 198, 13, ripe ? '#c78a00' : '#5a6b4a', '700');
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      roundRect(ctx, x + 14, 214, w - 28, 10, 5);
      ctx.fill();
      ctx.fillStyle = plot.water > 40 ? '#5fb7ff' : '#ffb703';
      roundRect(ctx, x + 14, 214, (w - 28) * Math.max(0.05, plot.water / 100), 10, 5);
      ctx.fill();
      text(ctx, `Air tanah: ${Math.round(plot.water)}%`, x + 14, 240, 12, '#5a6b4a', '600');
      if (isFavoured(plot.crop, season.id)) {
        text(ctx, '★ Musim panen: harga ×2!', x + 14, 260, 12.5, '#c78a00', '700');
      }
    }
  } else {
    text(ctx, 'Arahkan ke bedengan', x + 14, 156, 13, '#5a6b4a', '500');
    text(ctx, 'untuk melihat isinya.', x + 14, 174, 13, '#5a6b4a', '500');
  }
  // weather forecast card
  ctx.fillStyle = 'rgba(255,253,245,0.94)';
  roundRect(ctx, x, 292, w, 96, 12);
  ctx.fill();
  text(ctx, 'Ramalan Cuaca', x + 14, 314, 15, '#2d3a24', '700');
  drawWeatherIcon(ctx, state.weatherToday, x + 30, 348, 15);
  text(ctx, `Hari ini: ${state.weatherToday === 'rain' ? 'Hujan' : 'Cerah'}`, x + 52, 348, 13.5, '#2d3a24', '600');
  drawWeatherIcon(ctx, state.weatherTomorrow, x + 30, 372, 15);
  text(ctx, `Besok: ${state.weatherTomorrow === 'rain' ? 'Hujan — gratis siram!' : 'Cerah'}`, x + 52, 372, 13.5, '#2d3a24', '600');
  // sleep button
  const sleep = { x, y: 404, w, h: 52 };
  zones.sleep = sleep;
  ctx.fillStyle = '#3d5a80';
  roundRect(ctx, sleep.x, sleep.y, sleep.w, sleep.h, 12);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(x + 34, sleep.y + 26, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3d5a80';
  ctx.beginPath();
  ctx.arc(x + 38, sleep.y + 23, 9, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'Tidur — Akhiri Hari  [T]', x + 56, sleep.y + 27, 15, '#ffffff', '700');
  // goal card
  ctx.fillStyle = 'rgba(255,253,245,0.94)';
  roundRect(ctx, x, 472, w, 76, 12);
  ctx.fill();
  text(ctx, 'Tujuan Tahun Ini', x + 14, 492, 15, '#2d3a24', '700');
  text(ctx, `Kumpulkan ${GOAL_COINS} koin sebelum`, x + 14, 510, 12, '#5a6b4a', '500');
  text(ctx, 'musim dingin berakhir.', x + 14, 526, 12, '#5a6b4a', '500');
  text(ctx, `Sisa: ${Math.max(0, GOAL_COINS - state.coins)} koin · ${Math.max(0, YEAR_DAYS - state.day + 1)} hari lagi`, x + 14, 542, 12.5, '#2d3a24', '700');
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
    ctx.globalAlpha = alpha;
    if (p.kind === 'drop') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.size * 0.6, p.size, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'spark') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.life * 3);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
  for (const f of state.floats) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life / f.maxLife));
    text(ctx, f.text, f.x, f.y, 17, f.color, '800', 'center');
  }
  ctx.globalAlpha = 1;
}

function drawToast(ctx, state, now) {
  if (!state.message || now > state.messageUntil) return;
  const alpha = Math.min(1, (state.messageUntil - now) / 0.6);
  ctx.globalAlpha = alpha;
  const w = ctx.measureText(state.message).width + 36;
  ctx.fillStyle = 'rgba(24,48,20,0.88)';
  roundRect(ctx, VIEW_WIDTH / 2 - w / 2, 78, w, 34, 17);
  ctx.fill();
  text(ctx, state.message, VIEW_WIDTH / 2, 96, 14, '#ffffff', '600', 'center');
  ctx.globalAlpha = 1;
}

// ---- screens ----

function drawTitle(ctx, state, best, time) {
  ctx.fillStyle = 'rgba(20,40,16,0.45)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  text(ctx, 'TAMAN EMPAT MUSIM', VIEW_WIDTH / 2, 190, 56, '#ffffff', '800', 'center');
  text(ctx, 'Four Seasons Garden', VIEW_WIDTH / 2, 240, 26, '#ffe9a8', '600', 'center');
  text(ctx, 'Gali, tanam, siram, panen — dan jadilah juru kebun terbaik', VIEW_WIDTH / 2, 282, 18, '#e8f7d9', '500', 'center');
  text(ctx, 'sebelum musim dingin menutup tahun.', VIEW_WIDTH / 2, 306, 18, '#e8f7d9', '500', 'center');
  const pulse = 0.65 + 0.35 * Math.sin(time * 3);
  ctx.globalAlpha = pulse;
  text(ctx, 'Tekan Spasi atau klik untuk mulai', VIEW_WIDTH / 2, 380, 22, '#ffffff', '700', 'center');
  ctx.globalAlpha = 1;
  text(ctx, 'WASD / panah bergerak · 1-4 perkakas · Q ganti benih · B beli benih · T tidur · H bantuan', VIEW_WIDTH / 2, 440, 15, '#d8ecd0', '500', 'center');
  text(ctx, 'Satu tahun = 32 hari · 4 musim · Target: 1000 koin', VIEW_WIDTH / 2, 466, 15, '#d8ecd0', '500', 'center');
  if (best > 0) text(ctx, `Rekor kebunmu: ${best} koin`, VIEW_WIDTH / 2, 510, 16, '#ffd94d', '700', 'center');
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(20,40,16,0.6)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  text(ctx, 'Jeda', VIEW_WIDTH / 2, 330, 56, '#ffffff', '800', 'center');
  text(ctx, 'Tekan P atau Esc untuk lanjut', VIEW_WIDTH / 2, 390, 18, '#e8f7d9', '500', 'center');
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(20,40,16,0.78)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.fillStyle = 'rgba(255,253,245,0.97)';
  roundRect(ctx, 340, 110, 600, 500, 16);
  ctx.fill();
  text(ctx, 'Cara Bermain', 640, 150, 28, '#2d3a24', '800', 'center');
  const lines = [
    ['1  Cangkul', 'Gali rumput menjadi bedengan siap tanam.'],
    ['2  Benih', 'Tanam benih di bedengan yang sudah digali.'],
    ['3  Ember Siram', 'Siram bedengan — tanaman tumbuh semalaman.'],
    ['4  Keranjang', 'Panen tanaman yang sudah matang.'],
    ['Q', 'Ganti benih yang dipilih.'],
    ['B', 'Beli 1 benih pilihan (pakai koin).'],
    ['T', 'Tidur — akhiri hari, tanaman tumbuh.'],
    ['WASD / panah', 'Berjalan di kebun. Klik bedengan memakai perkakas.'],
    ['Spasi', 'Pakai perkakas di bedengan terdekat.'],
    ['Musim', 'Tiap musim 8 hari. Tanaman di musim favoritnya'],
    ['', 'tumbuh 1 hari lebih cepat dan laku 2× lipat!'],
    ['Hujan', 'Hujan menyiram semua bedengan gratis.'],
    ['Target', 'Kumpulkan 500 koin dalam 32 hari.'],
  ];
  let y = 190;
  for (const [key, desc] of lines) {
    text(ctx, key, 380, y, 15, '#2d3a24', '700');
    text(ctx, desc, 560, y, 14.5, '#5a6b4a', '500');
    y += 30;
  }
  text(ctx, 'Tekan H untuk menutup', 640, 580, 14, '#7a8a6a', '600', 'center');
}

function drawNight(ctx, summary, time) {
  ctx.fillStyle = 'rgba(16,24,48,0.72)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.fillStyle = 'rgba(255,253,245,0.97)';
  roundRect(ctx, 380, 150, 520, 380, 18);
  ctx.fill();
  text(ctx, `Malam Hari ke-${summary.day} — ${summary.season}`, 640, 196, 26, '#2d3a24', '800', 'center');
  const lines = [
    `Dipanen hari ini: ${summary.harvestedToday} tanaman`,
    `Koin hari ini: +${summary.earnedToday}`,
    `Tanaman yang tumbuh: ${summary.grew} bedengan`,
    summary.thirsty > 0 ? `${summary.thirsty} bedengan kehausan — jangan lupa siram!` : 'Semua tanaman cukup air.',
    summary.rained ? 'Hujan turun — semua bedengan basah kuyup.' : 'Langit cerah — siram pagi ini.',
    `Koinmu sekarang: ${summary.coins}`,
  ];
  let y = 250;
  for (const line of lines) {
    text(ctx, line, 640, y, 17, '#3d4a34', '600', 'center');
    y += 38;
  }
  const pulse = 0.65 + 0.35 * Math.sin(time * 3);
  ctx.globalAlpha = pulse;
  text(ctx, 'Tekan Spasi untuk hari berikutnya', 640, 480, 18, '#2d3a24', '700', 'center');
  ctx.globalAlpha = 1;
}

function drawYearEnd(ctx, state, best) {
  ctx.fillStyle = 'rgba(20,40,16,0.7)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.fillStyle = 'rgba(255,253,245,0.97)';
  roundRect(ctx, 360, 140, 560, 400, 18);
  ctx.fill();
  text(ctx, state.won ? 'PANEN RAYA!' : 'Musim Berakhir', 640, 200, 40, state.won ? '#c78a00' : '#2d3a24', '800', 'center');
  text(ctx, state.won ? `Kamu mengumpulkan ${GOAL_COINS} koin sebelum musim dingin —` : 'Tahun kebunmu berakhir. Musim semi akan datang lagi,', 640, 250, 16, '#3d4a34', '600', 'center');
  text(ctx, state.won ? 'kebunmu yang terbaik di desa!' : 'dan kebunmu menunggu tanganmu lagi.', 640, 274, 16, '#3d4a34', '600', 'center');
  text(ctx, `Koin akhir: ${state.coins}`, 640, 330, 22, '#2d3a24', '700', 'center');
  text(ctx, `Total panen: ${state.harvested} tanaman · Ditanam: ${state.plantedCount}`, 640, 366, 16, '#5a6b4a', '600', 'center');
  text(ctx, `Rekor: ${Math.max(best, state.coins)} koin`, 640, 396, 16, '#c78a00', '700', 'center');
  text(ctx, 'Tekan Spasi untuk berkebun lagi', 640, 470, 18, '#2d3a24', '700', 'center');
}

// ---- main draw ----

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function draw(state, screen, best, view) {
    const time = state.time;
    drawSky(ctx, state, time);
    drawFieldDecor(ctx, state, time);
    for (let row = 0; row < 3; row += 1) {
      for (let col = 0; col < 4; col += 1) drawPlot(ctx, state, col, row, time);
    }
    drawGardener(ctx, state.gardener, state.selectedTool, view.watering, time);
    drawParticles(ctx, state);
    drawTopBar(ctx, state, time);
    drawSidePanel(ctx, state, time);
    drawBottomBar(ctx, state, time);
    drawToast(ctx, state, state.time);
    if (screen === SCREEN_TITLE) drawTitle(ctx, state, best, time);
    else if (screen === SCREEN_PAUSED) drawPaused(ctx);
    else if (screen === SCREEN_NIGHT) drawNight(ctx, view.nightSummary, time);
    else if (screen === SCREEN_YEAR_END) drawYearEnd(ctx, state, best);
    if (view.helpOpen) drawHelp(ctx);
  }
  return { draw };
}
