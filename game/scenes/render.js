import { BLOCK, HEIGHT, WIDTH } from '../tower.js';

// 治愈萌宠 · 日系粉彩绘本风：奶油底、桃粉主色、可可描边，全部用圆角与软曲线。
const CREAM = '#fffdf7';
const COCOA = '#6b5148';
const MUTED_INK = '#a08d86';
const PINK = '#ff8fb6';
const PINK_DEEP = '#ff5f9e';
const PINK_PALE = '#ffd7e6';
const PINK_LINE = '#ffc2da';
// 塔身与吊钩共用的软萌猫花色，每条楼层沿用落楼时的花色。
const CATS = [
  'cat-tabby', 'cat-calico', 'cat-ragdoll', 'cat-black', 'cat-siamese',
  'cat-white', 'cat-blue', 'cat-pink', 'cat-mint', 'cat-tuxedo',
];

function rect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, r, fill, stroke, lineWidth) {
  roundRect(ctx, x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth ?? 5;
    ctx.stroke();
  }
}

function label(ctx, font, text, x, y, size, color = CREAM, stroke = 0, align = 'center', strokeColor = COCOA) {
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.font = `${size}px ${font}`;
  ctx.lineJoin = 'round';
  if (stroke) {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = stroke;
    ctx.strokeText(text, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function heart(ctx, x, y, size, color) {
  const s = size;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - s, y - s * 0.18);
  ctx.arc(x - s * 0.5, y - s * 0.18, s * 0.5, Math.PI, Math.PI * 2);
  ctx.arc(x + s * 0.5, y - s * 0.18, s * 0.5, Math.PI, Math.PI * 2);
  ctx.lineTo(x, y + s * 0.86);
  ctx.closePath();
  ctx.fill();
}

function sparkle(ctx, x, y, s, color, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.quadraticCurveTo(x, y, x + s, y);
  ctx.quadraticCurveTo(x, y, x, y + s);
  ctx.quadraticCurveTo(x, y, x - s, y);
  ctx.quadraticCurveTo(x, y, x, y - s);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function paw(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y + s * 0.18, s * 0.5, 0, Math.PI * 2);
  ctx.fill();
  const toes = [[-0.62, -0.52, 0.25], [-0.2, -0.82, 0.27], [0.24, -0.82, 0.27], [0.66, -0.52, 0.25]];
  for (const [dx, dy, r] of toes) {
    ctx.beginPath();
    ctx.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

// 药丸按钮：粉色立体面 + 高光，按下整体下沉。命中区仍由场景的 safe-layout 计算决定。
function button(ctx, font, box, text, down) {
  const { cx, cy, width, height } = box;
  const y = cy + (down ? 5 : 0);
  const h = height - 12;
  const x = cx - width / 2;
  panel(ctx, x, y - h / 2 + 9, width, h, h / 2, '#e8608f');
  panel(ctx, x, y - h / 2, width, h, h / 2, PINK);
  panel(ctx, x + 10, y - h / 2 + 8, width - 20, h * 0.42, h * 0.21, 'rgba(255,255,255,0.45)');
  label(ctx, font, text, cx, y - 2, Math.min(42, (width - 60) / 4.2), CREAM, 6, 'center', '#e2557f');
}

// 顶部极简圆角 UI：左边一排粉心，右边分数，下方星光连击标。
function hud(ctx, app, layout) {
  const { tower } = app.store;
  const { band, top } = layout;
  const barW = Math.max(180, band.width - 8);
  const barH = 84;
  const k = Math.min(1, barW / 400);
  const bar = { x: band.left, y: top + 2, w: barW, h: barH, cy: top + 2 + barH / 2 };
  panel(ctx, bar.x, bar.y, bar.w, bar.h, barH / 2, 'rgba(255,253,247,0.96)', PINK_LINE, 5);

  const hearts = 3 * 62 * k;
  for (let i = 0; i < 3; i++) {
    const alive = tower.misses <= i;
    heart(ctx, bar.x + 42 * k + i * 62 * k, bar.cy, 26 * k, alive ? PINK_DEEP : '#e2d7dc');
    if (alive) sparkle(ctx, bar.x + 42 * k + i * 62 * k - 15 * k, bar.cy - 17 * k, 6 * k, CREAM, 0.9);
  }
  const text = String(tower.score);
  const size = Math.min(48, 46 * k, (bar.w - hearts - 96 * k) / Math.max(1, text.length * 0.62));
  label(ctx, app.font, text, bar.x + bar.w - 62 * k, bar.cy, size, PINK_DEEP, 0, 'right');
  label(ctx, app.font, '分', bar.x + bar.w - 22 * k, bar.cy + 4 * k, 26 * k, MUTED_INK, 0, 'right');

  // 连击标：连续完美落地时出现，随节拍轻轻呼吸。
  if (tower.combo >= 2) {
    const text = `完美×${tower.combo}`;
    const w = 62 + text.length * 24;
    const pulse = 1 + Math.sin(tower.time * 7) * 0.05;
    ctx.save();
    ctx.translate(bar.x + w / 2, bar.y + bar.h + 44);
    ctx.scale(pulse, pulse);
    panel(ctx, -w / 2, -27, w, 54, 27, PINK, CREAM, 5);
    sparkle(ctx, -w / 2 + 32, 0, 15, CREAM, 0.95);
    label(ctx, app.font, text, 14, 1, 30, CREAM, 0, 'center');
    ctx.restore();
  }

}

// 毛线绳：粉色双线，模拟针织手感。
function cable(ctx, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineCap = 'round';
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#f3bcd2';
  ctx.stroke();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#fff2f8';
  ctx.stroke();
}

// 吊钩换成毛线球：主绳垂到球顶，两条短线拉住待放的猫。
function yarnHook(ctx, art, x, y, w, h) {
  const r = w * 0.33;
  const cy = y - h * 0.92;
  cable(ctx, x, -700, x, cy - r * 0.7);
  cable(ctx, x - r * 0.45, cy + r * 0.5, x - w * 0.34, y + 4);
  cable(ctx, x + r * 0.45, cy + r * 0.5, x + w * 0.34, y + 4);
  if (art.yarn) ctx.drawImage(art.yarn, x - r, cy - r, r * 2, r * 2);
  else {
    ctx.fillStyle = PINK;
    ctx.beginPath();
    ctx.arc(x, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function catBlock(ctx, art, x, y, w, h, key, rotation = 0) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + h / 2));
  if (rotation) ctx.rotate(rotation);
  const sprite = art[key];
  if (sprite) ctx.drawImage(sprite, -w / 2, -h / 2, w, h + 1);
  else {
    panel(ctx, -w / 2, -h / 2, w, h, 34, PINK_PALE, CREAM, 5);
    heart(ctx, 0, 0, 30, PINK);
  }
  ctx.restore();
}

// 云朵底座：两层蓬松白云，顶面就是塔的第一层落脚点。
function cloudBase(ctx, art, y, w) {
  const ratio = art.base ? art.base.height / art.base.width : 0.229;
  const draw = (scale, alpha, dy) => {
    const bw = w * 2.4 * scale;
    const bh = bw * ratio;
    ctx.globalAlpha = alpha;
    ctx.drawImage(art.base, 360 - bw / 2, y + dy, bw, bh);
    ctx.globalAlpha = 1;
  };
  if (art.base) {
    draw(1.22, 0.55, 30);
    draw(1, 1, 0);
    return;
  }
  panel(ctx, 360 - w * 1.2, y, w * 2.4, 76, 38, 'rgba(255,255,255,0.72)', CREAM, 5);
}

// 背景爪印粒子：由时间推位置，无状态，切页回来依然连续。
function paws(ctx, time) {
  ctx.save();
  ctx.globalAlpha = 0.22;
  for (let i = 0; i < 9; i++) {
    const x = 46 + ((i * 149) % 630);
    const size = 13 + (i % 3) * 6;
    const y = 1560 - ((time * (16 + i * 5) + i * 263) % 1900);
    paw(ctx, x, y, size, PINK_PALE);
  }
  ctx.restore();
}

function background(ctx, art, width, height) {
  rect(ctx, 0, 0, width, height, '#ffeef6');
  const sky = art.sky;
  if (!sky) return;
  const scale = Math.max(width / sky.width, height / sky.height);
  const w = sky.width * scale;
  const h = sky.height * scale;
  ctx.drawImage(sky, (width - w) / 2, (height - h) / 2, w, h);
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

  paws(ctx, t.time);
  if (platformY < 1750) cloudBase(ctx, art, platformY, w);
  for (const block of t.blocks) {
    const key = block.cat || CATS[(block.floor - 1) % CATS.length];
    catBlock(ctx, art, screenX(block.x + t.sway), origin + (t.floors - block.floor) * h - lift, w, h, key);
  }
  if (t.phase !== 'settle' && t.phase !== 'over') {
    const x = screenX(t.x);
    const y = startY + t.y * (base - h - startY) / 800;
    if (t.phase === 'swing') yarnHook(ctx, art, x, y, w, h);
    const key = t.cat || CATS[(t.floors) % CATS.length];
    catBlock(ctx, art, x, y + (pressed === 'drop' ? 5 : 0), w, h, key, t.rotation);
  }
  if (first) {
    const titleY = top + area * 0.2;
    const size = Math.min(92, area * 0.1, layout.band.width / 5.2);
    label(ctx, app.font, app.title, 360, titleY + 9, size, '#f5aecb', 0);
    label(ctx, app.font, app.title, 360, titleY, size, CREAM, 13, 'center', PINK);
    // 提示文字与跳动爱心上下分开，避免叠在一起看不清。
    label(ctx, app.font, '点击屏幕放下猫猫', 360, (startY + h + base) / 2 - 46, 36, CREAM, 9, 'center', PINK);
    heart(ctx, 360, base - 58 + Math.sin(t.time * 4) * 8, 26, PINK);
  } else if (notice && notice.age < 0.78 && t.phase !== 'over') {
    const progress = notice.age / 0.78;
    const miss = notice.kind === 'miss';
    const message = miss ? '落空！' : `+${notice.points}`;
    ctx.save();
    ctx.globalAlpha = Math.min(1, (1 - progress) * 5);
    label(ctx, app.font, message, 360, base - h - 48 - progress * 75, 52,
      miss ? '#9c8ea6' : PINK_DEEP, 10, 'center', CREAM);
    for (let i = 0; i < 10 && notice.points; i++) {
      const angle = i * Math.PI / 5;
      const x = screenX(t.top) + Math.cos(angle) * (w / 2 + progress * 110);
      const y = base - h / 2 + Math.sin(angle) * (h / 2 + progress * 130);
      sparkle(ctx, x, y, 6 + (i % 2) * 6, i % 2 ? CREAM : PINK_PALE, 0.9);
    }
    ctx.restore();
  }
}

export function drawGame(ctx, app, layout, art, pressed) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = true;
  const { width, height } = app.canvas;
  background(ctx, art, width, height);
  if (!layout) return;
  app.applyDesignTransform(ctx);
  world(ctx, app, layout, art, pressed);
  const { tower, best } = app.store;
  if (tower.phase === 'over') {
    const { band, top, bottom, restart } = layout;
    const y = top + (bottom - top) * 0.39;
    const w = Math.min(600, band.width * 0.92);
    const left = 360 - w / 2;
    const panelTop = y - 240;
    const panelBottom = Math.max(panelTop + 420, Math.min(bottom, restart.cy + 70));
    ctx.fillStyle = 'rgba(122, 98, 92, 0.42)';
    ctx.fillRect(-2000, -2000, 4800, 6000);
    panel(ctx, left, panelTop, w, panelBottom - panelTop, 56, 'rgba(255,253,247,0.97)', PINK_LINE, 6);
    sparkle(ctx, left + 34, panelTop + 34, 16, PINK_PALE, 0.9);
    sparkle(ctx, left + w - 34, panelTop + 54, 12, PINK_PALE, 0.8);
    label(ctx, app.font, '喵呜～', 360, panelTop + 62, 34, '#c9a7bd', 0);
    label(ctx, app.font, '挑战结束', 360, panelTop + 132, 62, PINK_DEEP, 0);
    label(ctx, app.font, String(tower.score), 360, panelTop + 246, 96, PINK_DEEP, 0);
    label(ctx, app.font, '分', 360, panelTop + 318, 32, MUTED_INK, 0);
    label(ctx, app.font, `${tower.floors} 层`, 360, panelTop + 382, 34, MUTED_INK, 0);
    label(ctx, app.font, `最高 ${best} 分`, 360, panelTop + 432, 30, '#c0ada6', 0);
    button(ctx, app.font, restart, '再来一局', pressed === 'restart');
  }
  hud(ctx, app, layout);
  if (layout.entry) button(ctx, app.font, layout.entry, '全屏挑战', pressed === 'entry');
}
