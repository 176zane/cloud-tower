import { BLOCK, HEIGHT, WIDTH } from '../tower.js';

// 美式卡通汉堡店配色：深棕描边保证在蓝天和暖色餐厅背景上都清晰可读。
const INK = '#3a1d12';
const CREAM = '#fff8ea';
const GOLD = '#ffd84a';
const RED = '#e23b2f';
const TOMATO = '#ff5a45';
const HEART_ON = '#ff3b4e';
const HEART_OFF = '#c9a08a';

// 叠塔食材循环：生菜、番茄、芝士肉饼、煎蛋、培根、芝麻面包盖。
const LAYER_KEYS = ['patty', 'lettuce', 'tomato', 'egg', 'bacon', 'bunTop'];

function rect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function roundRect(ctx, x, y, w, h, r, color) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
  ctx.fill();
}

function label(ctx, font, text, x, y, size, color = CREAM, stroke = 8, align = 'center') {
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.font = `bold ${size}px ${font}`;
  ctx.lineJoin = 'round';
  if (stroke > 0) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = stroke;
    ctx.strokeText(text, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function spriteReady(image) {
  return image && image.complete && image.naturalWidth > 0;
}

// 按目标宽度等比绘制卡通贴图；贴图缺失时用色块兜底，避免空白层。
function drawSprite(ctx, image, x, y, w, h, fallback) {
  if (spriteReady(image)) {
    ctx.drawImage(image, x - w / 2, y - h / 2, w, h);
    return;
  }
  roundRect(ctx, x - w / 2, y - h / 2, w, h, 16, fallback);
}

function layerKey(floor) {
  // 完美落地只加金色光圈，食材仍按汉堡层循环，避免整塔都变成肉饼。
  return LAYER_KEYS[(Math.max(1, floor) - 1) % LAYER_KEYS.length];
}

function button(ctx, font, box, text, down) {
  if (!box) return;
  const { cx, cy, width, height } = box;
  const y = cy + (down ? 6 : 0);
  // 卡通厚描边按钮：底部阴影 + 番茄红外沿 + 金黄主体
  roundRect(ctx, cx - width / 2, y - height / 2 + 10, width, height, 28, 'rgba(58,29,18,0.28)');
  roundRect(ctx, cx - width / 2, y - height / 2, width, height, 28, INK);
  roundRect(ctx, cx - width / 2 + 6, y - height / 2 + 6, width - 12, height - 12, 24, RED);
  roundRect(ctx, cx - width / 2 + 6, y - height / 2 + 6, width - 12, height - 22, 24, GOLD);
  roundRect(ctx, cx - width / 2 + 22, y - height / 2 + 14, width - 44, 10, 6, '#fff3b0');
  label(ctx, font, text, cx, y - 4, Math.min(40, (width - 48) / 4.2), INK, 0);
}

function heart(ctx, x, y, alive) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.15, 1.15);
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.bezierCurveTo(-18, -6, -10, -20, 0, -10);
  ctx.bezierCurveTo(10, -20, 18, -6, 0, 8);
  ctx.closePath();
  ctx.fillStyle = INK;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.bezierCurveTo(-14, -5, -8, -16, 0, -8);
  ctx.bezierCurveTo(8, -16, 14, -5, 0, 6);
  ctx.closePath();
  ctx.fillStyle = alive ? HEART_ON : HEART_OFF;
  ctx.fill();
  if (alive) {
    ctx.fillStyle = '#ffd0d6';
    ctx.beginPath();
    ctx.ellipse(-5, -8, 3.2, 2.2, -0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function hud(ctx, app, layout) {
  const { tower } = app.store;
  const { band, top } = layout;
  const left = band.left + 16;
  const right = band.right - 16;

  // 顶部轻量 HUD：分数、三颗心。半透明奶油底避免挡住蓝天。
  roundRect(ctx, left - 8, top + 8, 150, 58, 18, 'rgba(58,29,18,0.28)');
  label(ctx, app.font, String(tower.score).padStart(4, '0'), left + 66, top + 38, 40, GOLD, 8);

  for (let i = 0; i < 3; i++) {
    heart(ctx, right - 108 + i * 38, top + 40, tower.misses <= i);
  }
}

function drawLayer(ctx, art, key, x, y, w, rotation = 0, slotH = 0) {
  const image = art[key];
  const aspect = spriteReady(image) ? image.naturalHeight / image.naturalWidth : 0.62;
  const drawW = w * (key === 'bacon' || key === 'lettuce' ? 1.18 : 1.08);
  // 至少铺满一格高度，避免培根这类扁食材落地后与下层留缝、看起来像悬在半空。
  const drawH = Math.max(slotH, drawW * aspect);
  ctx.save();
  ctx.translate(x, y + drawH / 2);
  ctx.rotate(rotation);
  drawSprite(ctx, image, 0, 0, drawW, drawH, key === 'lettuce' ? '#6dcc3d' : '#d8893a');
  ctx.restore();
  return drawH;
}

function drawTongs(ctx, art, x, y, w) {
  const image = art.tongs;
  const tw = w * 0.72;
  const th = spriteReady(image) ? tw * image.naturalHeight / image.naturalWidth : tw * 1.35;
  // 夹子从画面上方垂下，夹住当前待放食材
  ctx.strokeStyle = INK;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(360, -40);
  ctx.lineTo(x, y - th * 0.42);
  ctx.stroke();
  ctx.strokeStyle = '#f2d2b0';
  ctx.lineWidth = 3;
  ctx.stroke();
  drawSprite(ctx, image, x, y - th * 0.18, tw, th, '#cfd6de');
}

function platform(ctx, art, y, w) {
  const plateW = w * 1.7;
  const plateH = spriteReady(art.plate) ? plateW * art.plate.naturalHeight / art.plate.naturalWidth : plateW * 0.62;
  drawSprite(ctx, art.plate, 360, y + plateH * 0.42, plateW, plateH, '#f4f0ea');
  drawLayer(ctx, art, 'bunBot', 360, y - 8, w * 1.12);
}

function world(ctx, app, layout, art, pressed) {
  const { tower: t, notice } = app.store;
  const { top, bottom } = layout;
  const area = bottom - top;
  const scale = Math.min(1, area / 810);
  const w = BLOCK * scale;
  const h = HEIGHT * scale;
  // 盘子本身有高度。Feed 还有「全屏挑战」按钮，底座要再抬高，避免餐盘被按钮盖住。
  const plateReserve = layout.entry ? Math.min(230, area * 0.28) : Math.min(168, area * 0.18);
  const ground = bottom - plateReserve;
  const base = ground - Math.min(t.floors, 2) * h * 0.42;
  const lift = t.scroll * scale;
  const ready = top + area * 0.39;
  const first = t.floors === 0 && t.phase === 'swing';
  const startY = ready + (first ? Math.sin(t.time * 3) * 8 : 0);
  const screenX = x => 360 + (x - WIDTH / 2) * scale;
  const origin = base + (t.floors < 3 ? lift * 0.42 : 0);
  const platformY = origin + t.floors * h - lift;

  if (platformY < 1750) platform(ctx, art, platformY, w);

  for (const block of t.blocks) {
    const wobble = Math.sin(t.time * 3 + block.floor * 0.45) * Math.min(10, t.floors) * 0.35;
    drawLayer(
      ctx,
      art,
      layerKey(block.floor),
      screenX(block.x + t.sway) + wobble,
      origin + (t.floors - block.floor) * h - lift,
      w,
      0,
      h,
    );
  }

  if (t.phase !== 'settle' && t.phase !== 'over') {
    const x = screenX(t.x);
    const y = startY + t.y * (base - h - startY) / 800;
    const key = layerKey(t.floors + 1);
    if (t.phase === 'swing') drawTongs(ctx, art, x, y, w);
    drawLayer(ctx, art, key, x, y + (pressed === 'drop' ? 6 : 0), w, t.rotation, h);
  }

  if (first) {
    const titleY = top + area * 0.17;
    // 标题按字数缩放，避免「汉堡叠到外太空」七个字超出安全区。
    const titleLen = Math.max(1, app.title.length);
    const size = Math.min(96, area * 0.1, layout.band.width / (titleLen + 0.7));
    label(ctx, app.font, app.title, 360, titleY + 8, size, TOMATO, 18);
    label(ctx, app.font, app.title, 360, titleY, size, GOLD, 10);
    const hintY = (startY + h + base) / 2 - 10;
    roundRect(ctx, 360 - 168, hintY - 28, 336, 56, 18, 'rgba(58,29,18,0.78)');
    label(ctx, app.font, '点击屏幕放下楼层', 360, hintY, 32, CREAM, 0);
  } else if (notice && notice.age < 0.82 && t.phase !== 'over') {
    const progress = notice.age / 0.82;
    ctx.save();
    ctx.globalAlpha = Math.min(1, (1 - progress) * 5);
    if (notice.kind === 'perfect') {
      // 金色 PERFECT! 爆开效果
      const burst = 40 + progress * 90;
      ctx.fillStyle = 'rgba(255, 216, 74, 0.28)';
      ctx.beginPath();
      ctx.arc(360, base - h - 70 - progress * 40, burst, 0, Math.PI * 2);
      ctx.fill();
      label(ctx, app.font, 'PERFECT!', 360, base - h - 78 - progress * 70, 64, GOLD, 12);
      label(ctx, app.font, `×${t.combo}  +${notice.points}`, 360, base - h - 28 - progress * 70, 34, CREAM, 8);
    } else {
      const message = notice.kind === 'miss' ? '落空！' : `+${notice.points}`;
      label(ctx, app.font, message, 360, base - h - 48 - progress * 75, 48,
        notice.kind === 'miss' ? '#ff8d8d' : GOLD, 10);
    }
    for (let i = 0; i < 14 && notice.points; i++) {
      const angle = i * Math.PI / 7;
      const px = screenX(t.top) + Math.cos(angle) * (w / 2 + progress * 110);
      const py = base - h / 2 + Math.sin(angle) * (h / 2 + progress * 120);
      ctx.fillStyle = i % 2 ? GOLD : CREAM;
      ctx.beginPath();
      ctx.arc(px, py, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function gameOverOverlay(ctx, app, layout, pressed) {
  const { tower, best } = app.store;
  const { band, top, restart } = layout;
  rect(ctx, -2000, -2000, 4800, 6000, 'rgba(58, 29, 18, 0.55)');

  const cardW = Math.min(540, band.width - 16);
  const cardH = 320;
  const cardX = 360 - cardW / 2;
  const cardY = top + (restart.cy - top) * 0.28;
  roundRect(ctx, cardX + 8, cardY + 10, cardW, cardH, 32, 'rgba(58,29,18,0.28)');
  roundRect(ctx, cardX, cardY, cardW, cardH, 32, INK);
  roundRect(ctx, cardX + 8, cardY + 8, cardW - 16, cardH - 16, 26, CREAM);
  roundRect(ctx, cardX + 8, cardY + 8, cardW - 16, 86, 26, RED);
  label(ctx, app.font, '挑战结束', 360, cardY + 52, 52, CREAM, 8);
  label(ctx, app.font, `${tower.score} 分`, 360, cardY + 160, 76, GOLD, 10);
  label(ctx, app.font, `${tower.floors} 层   /   最高 ${best} 分`, 360, cardY + 236, 32, INK, 0);
  button(ctx, app.font, restart, '再来一局', pressed === 'restart');
}

export function drawGame(ctx, app, layout, art, pressed) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const { width, height } = app.canvas;
  // 卡通插画需要平滑缩放，关闭像素风的最近邻采样。
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  rect(ctx, 0, 0, width, height, '#4eb6f5');
  if (spriteReady(art.diner)) {
    const scale = Math.max(width / art.diner.naturalWidth, height / art.diner.naturalHeight);
    const dw = art.diner.naturalWidth * scale;
    const dh = art.diner.naturalHeight * scale;
    ctx.drawImage(art.diner, (width - dw) / 2, height - dh, dw, dh);
  }
  if (!layout) return;
  app.applyDesignTransform(ctx);
  world(ctx, app, layout, art, pressed);
  if (app.store.tower.phase === 'over') gameOverOverlay(ctx, app, layout, pressed);
  hud(ctx, app, layout);
  if (layout.entry) button(ctx, app.font, layout.entry, '全屏挑战', pressed === 'entry');
}
