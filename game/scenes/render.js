import { BLOCK, HEIGHT, WIDTH } from '../tower.js';

// 卡通配色：暖棕描边、奶油底板、糖果黄按钮，避免再走像素硬边。
const ink = '#4a2c1a';
const cream = '#fff7e8';
const yellow = '#ffd24a';
const coral = '#ff7a59';
const mint = '#49c48a';
const sky = '#7ec8f5';

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function fillRound(ctx, x, y, w, h, r, color) {
  roundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = color;
  ctx.fill();
}

function strokeRound(ctx, x, y, w, h, r, color, width) {
  roundRect(ctx, x, y, w, h, r);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function label(ctx, font, text, x, y, size, color = cream, stroke = 8, align = 'center') {
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${size}px ${font}`;
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;
  if (stroke) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = stroke;
    ctx.strokeText(text, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

// 圆角果冻按钮。绘制区域与命中盒共用同一套安全区结果。
function button(ctx, font, box, text, down) {
  const { cx, cy, width, height } = box;
  const y = cy + (down ? 6 : 0);
  const x = cx - width / 2;
  const top = y - height / 2;
  fillRound(ctx, x + 4, top + 10, width, height, 28, 'rgba(74,44,26,0.28)');
  fillRound(ctx, x, top, width, height, 28, down ? '#f0b429' : yellow);
  strokeRound(ctx, x, top, width, height, 28, ink, 6);
  fillRound(ctx, x + 16, top + 10, width - 32, 16, 10, 'rgba(255,255,255,0.45)');
  label(ctx, font, text, cx, y + 2, Math.min(40, (width - 48) / Math.max(4, text.length * 0.92)), ink, 0);
}

function drawSprite(ctx, image, x, y, w, h) {
  if (!image) return false;
  ctx.drawImage(image, x, y, w, h);
  return true;
}

function hud(ctx, app, layout, art, pressed) {
  const { tower, muted } = app.store;
  const { band, top, sound } = layout;
  const left = band.left + 10;
  const right = band.right - 10;
  const panelH = 86;
  fillRound(ctx, left, top + 4, Math.min(168, band.width * 0.34), panelH, 24, 'rgba(255,247,232,0.88)');
  strokeRound(ctx, left, top + 4, Math.min(168, band.width * 0.34), panelH, 24, ink, 4);
  label(ctx, app.font, `${tower.floors} 层`, left + 18, top + 46, Math.min(40, (band.width - 140) / 8), coral, 0, 'left');

  const scoreW = Math.min(210, band.width * 0.42);
  fillRound(ctx, right - scoreW, top + 4, scoreW, panelH, 24, 'rgba(255,247,232,0.88)');
  strokeRound(ctx, right - scoreW, top + 4, scoreW, panelH, 24, ink, 4);
  label(ctx, app.font, String(tower.score), right - 16, top + 30,
    Math.min(36, (scoreW - 28) / Math.max(3, String(tower.score).length * 0.7)), coral, 0, 'right');
  for (let i = 0; i < 3; i++) {
    const heart = tower.misses <= i ? art.heart : art['heart-empty'];
    const hx = right - 118 + i * 36;
    if (!drawSprite(ctx, heart, hx, top + 50, 32, 30)) {
      fillRound(ctx, hx, top + 54, 28, 24, 10, tower.misses <= i ? '#ff5d73' : '#c9c1b6');
    }
  }

  const icon = muted ? art['speaker-muted'] : art.speaker;
  const bounce = pressed === 'sound' ? 3 : 0;
  fillRound(ctx, sound.cx - 36, sound.cy - 36 + bounce, 72, 72, 22, 'rgba(255,247,232,0.92)');
  strokeRound(ctx, sound.cx - 36, sound.cy - 36 + bounce, 72, 72, 22, ink, 4);
  if (!drawSprite(ctx, icon, sound.cx - 26, sound.cy - 24 + bounce, 52, 48)) {
    label(ctx, app.font, muted ? '静音' : '音', sound.cx, sound.cy + bounce, 24, ink, 0);
  }
}

function cable(ctx, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo((x1 + x2) / 2 + 8, (y1 + y2) / 2, x2, y2);
  ctx.lineCap = 'round';
  ctx.lineWidth = 10;
  ctx.strokeStyle = ink;
  ctx.stroke();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#f4d7a1';
  ctx.stroke();
}

function crane(ctx, art, x, y, width) {
  cable(ctx, 348, -620, x - 10, y - 96);
  cable(ctx, 372, -620, x + 10, y - 96);
  cable(ctx, x, y - 58, x - width * 0.38, y + 4);
  cable(ctx, x, y - 58, x + width * 0.38, y + 4);
  const hookW = 78;
  const hookH = 118;
  if (!drawSprite(ctx, art.hook, x - hookW / 2, y - 128, hookW, hookH)) {
    fillRound(ctx, x - 28, y - 118, 56, 48, 16, yellow);
    strokeRound(ctx, x - 28, y - 118, 56, 48, 16, ink, 5);
  }
}

function floor(ctx, art, x, y, w, h, skin, rotation = 0) {
  ctx.save();
  ctx.translate(x, y + h / 2);
  ctx.rotate(rotation);
  const sprite = art[`floor${skin}`];
  if (sprite) ctx.drawImage(sprite, -w / 2, -h / 2, w, h + 2);
  else {
    fillRound(ctx, -w / 2, -h / 2, w, h, 18, skin === 2 ? yellow : skin === 1 ? '#ffb07a' : mint);
    strokeRound(ctx, -w / 2, -h / 2, w, h, 18, ink, 5);
  }
  ctx.restore();
}

function platform(ctx, art, y, w, h) {
  // 首层从卡通草丘顶上起建，给新玩家一个清楚的落点。
  if (art.base) {
    const bw = w * 1.85;
    const bh = h * 1.35;
    ctx.drawImage(art.base, 360 - bw / 2, y - bh * 0.18, bw, bh);
  } else {
    fillRound(ctx, 360 - w * 0.9, y, w * 1.8, 36, 18, mint);
    strokeRound(ctx, 360 - w * 0.9, y, w * 1.8, 36, 18, ink, 5);
  }
}

function world(ctx, app, layout, art, pressed) {
  const { tower: t, notice } = app.store;
  const { top, bottom } = layout;
  const area = bottom - top;
  const scale = Math.min(1, area / 810);
  const w = BLOCK * scale;
  const h = HEIGHT * scale;
  const ground = bottom - area * 0.09;
  const base = ground - Math.min(t.floors, 2) * h * 0.42;
  const lift = t.scroll * scale;
  const ready = top + area * 0.39;
  const first = t.floors === 0 && t.phase === 'swing';
  const startY = ready + (first ? Math.sin(t.time * 3) * 7 : 0);
  // 小站窗口高度会变；在同一个物理坐标下重投影，切换页面无需重置关卡。
  const screenX = x => 360 + (x - WIDTH / 2) * scale;
  const origin = base + (t.floors < 3 ? lift * 0.42 : 0);
  const platformY = origin + t.floors * h - lift;
  if (platformY < 1750) platform(ctx, art, platformY, w, h);
  for (const block of t.blocks) {
    floor(ctx, art, screenX(block.x + t.sway), origin + (t.floors - block.floor) * h - lift,
      w, h, block.perfect ? 2 : (block.floor - 1) % 2);
  }
  if (t.phase !== 'settle' && t.phase !== 'over') {
    const x = screenX(t.x);
    const y = startY + t.y * (base - h - startY) / 800;
    if (t.phase === 'swing') crane(ctx, art, x, y, w);
    floor(ctx, art, x, y + (pressed === 'drop' ? 6 : 0), w, h, t.floors % 2, t.rotation);
  }
  if (first) {
    const titleY = top + area * 0.17;
    const size = Math.min(108, area * 0.11, layout.band.width / 3.4);
    const text = app.title;
    label(ctx, app.font, text, 360, titleY + 8, size, coral, 18);
    label(ctx, app.font, text, 360, titleY, size, yellow, 10);
    label(ctx, app.font, '点击屏幕放下楼层', 360, (startY + h + base) / 2 - 18, 34, cream, 8);
    const bob = Math.sin(t.time * 5) * 6;
    ctx.fillStyle = yellow;
    ctx.beginPath();
    ctx.moveTo(360, base - 42 + bob);
    ctx.lineTo(338, base - 70 + bob);
    ctx.lineTo(382, base - 70 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.stroke();
  } else if (notice && notice.age < 0.78 && t.phase !== 'over') {
    const progress = notice.age / 0.78;
    const message = notice.kind === 'miss' ? '落空！' :
      `${notice.kind === 'perfect' ? `完美 ×${t.combo} ` : ''}+${notice.points}`;
    ctx.save();
    ctx.globalAlpha = Math.min(1, (1 - progress) * 5);
    label(ctx, app.font, message, 360, base - h - 48 - progress * 75, 48, yellow, 9);
    for (let i = 0; i < 10 && notice.points; i++) {
      const angle = i * Math.PI / 5;
      const px = screenX(t.top) + Math.cos(angle) * (w / 2 + progress * 100);
      const py = base - h / 2 + Math.sin(angle) * (h / 2 + progress * 120);
      ctx.beginPath();
      ctx.fillStyle = i % 2 ? cream : yellow;
      ctx.arc(px, py, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function drawGame(ctx, app, layout, art, pressed) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const { width, height } = app.canvas;
  // 卡通插画需要平滑缩放，关闭像素风的邻近采样。
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);
  if (art.bg) {
    const scale = Math.max(width / art.bg.width, height / art.bg.height);
    const w = art.bg.width * scale;
    const h = art.bg.height * scale;
    ctx.drawImage(art.bg, (width - w) / 2, (height - h) / 2, w, h);
  }
  if (!layout) return;
  app.applyDesignTransform(ctx);
  world(ctx, app, layout, art, pressed);
  const { tower, best } = app.store;
  if (tower.phase === 'over') {
    const y = layout.top + (layout.bottom - layout.top) * 0.39;
    ctx.fillStyle = 'rgba(74, 92, 64, 0.45)';
    ctx.fillRect(-2000, -2000, 4800, 6000);
    fillRound(ctx, 90, y - 170, 540, 280, 36, 'rgba(255,247,232,0.94)');
    strokeRound(ctx, 90, y - 170, 540, 280, 36, ink, 6);
    label(ctx, app.font, '挑战结束', 360, y - 90, 64, coral, 0);
    label(ctx, app.font, `${tower.score} 分`, 360, y + 8, 76, '#e08912', 0);
    label(ctx, app.font, `${tower.floors} 层   /   最高 ${best} 分`, 360, y + 86, 32, ink, 0);
    button(ctx, app.font, layout.restart, '再来一局', pressed === 'restart');
  }
  hud(ctx, app, layout, art, pressed);
  if (layout.entry) button(ctx, app.font, layout.entry, '全屏挑战', pressed === 'entry');
}
