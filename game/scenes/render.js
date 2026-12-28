import { BLOCK, HEIGHT, WIDTH } from '../tower.js';

const ink = '#171633';
const cream = '#fff8d9';
const yellow = '#ffdc57';

function rect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function label(ctx, font, text, x, y, size, color = cream, stroke = 6, align = 'center') {
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.font = `${size}px ${font}`;
  ctx.lineJoin = 'round';
  if (stroke) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = stroke;
    ctx.strokeText(text, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

// 复古街机的阶梯切角。可点击区域与绘制区域使用同一套安全区计算结果。
function button(ctx, font, box, text, down) {
  const { cx, cy, width, height } = box;
  const y = cy + (down ? 5 : 0);
  const face = (inset, offset, color) => {
    const w = width - inset * 2;
    const h = height - inset * 2 - 9;
    rect(ctx, cx - w / 2 + 10, y - h / 2 + offset, w - 20, h, color);
    rect(ctx, cx - w / 2, y - h / 2 + offset + 10, w, h - 20, color);
  };
  face(0, 5, ink);
  face(0, -3, ink);
  face(6, 0, '#dc662f');
  face(6, -7, yellow);
  rect(ctx, cx - width / 2 + 17, y - height / 2 + 5, width - 34, 5, cream);
  label(ctx, font, text, cx - 14, y - 7, Math.min(39, (width - 50) / 4), ink, 0);
  const x = cx + Math.min(97, width / 2 - 28);
  for (let i = -2; i <= 2; i++) rect(ctx, x - Math.abs(i) * 6, y - 10 + i * 6, 9, 6, ink);
}

function heart(ctx, x, y, alive) {
  const rows = ['0110110', '1221221', '1232221', '1222221', '0122210', '0012100', '0001000'];
  const colors = [null, ink, alive ? '#ff4962' : '#695580', alive ? cream : '#695580'];
  rows.forEach((row, i) => {
    for (let j = 0; j < row.length; j++) {
      if (row[j] !== '0') rect(ctx, x + j * 5, y + i * 5, 5, 5, colors[row[j]]);
    }
  });
}

function hud(ctx, app, layout, pressed) {
  const { tower, muted } = app.store;
  const { band, top, sound } = layout;
  const left = band.left + 12;
  const right = band.right - 12;
  const size = Math.min(58, (band.width - 120) / 7);
  label(ctx, app.font, `${tower.floors} 层`, left, top + 36, size, cream, 8, 'left');
  label(ctx, app.font, String(tower.score).padStart(4, '0'), right, top + 26,
    Math.min(44, (band.width - 118) / Math.max(6, String(tower.score).length * 1.4)), yellow, 7, 'right');
  for (let i = 0; i < 3; i++) heart(ctx, right - 117 + i * 41, top + 55, tower.misses <= i);
  const x = sound.cx;
  const y = sound.cy;
  rect(ctx, x - 30, y - 24, 60, 48, ink);
  rect(ctx, x - 24, y - 30, 48, 60, ink);
  const tint = pressed === 'sound' ? yellow : cream;
  for (let i = 0; i < 3; i++) rect(ctx, x - 18 + i * 6, y - 6 - i * 5, 6, 12 + i * 10, tint);
  for (let i = -2; i <= 2; i++) {
    rect(ctx, x + 6 + (muted ? i * 3 : 6 - Math.abs(i) * 3), y + i * 5, 5, 5, tint);
    if (muted) rect(ctx, x + 6 - i * 3, y + i * 5, 5, 5, tint);
  }
}

function cable(ctx, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineWidth = 8;
  ctx.strokeStyle = ink;
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#b19f92';
  ctx.stroke();
}

function crane(ctx, x, y, width) {
  cable(ctx, 352, -600, x - 9, y - 90);
  cable(ctx, 368, -600, x + 9, y - 90);
  for (const side of [-1, 1]) cable(ctx, x, y - 58, x + side * width * 0.4, y + 1);
  rect(ctx, x - 7, y - 90, 14, 37, ink);
  rect(ctx, x - 35, y - 114, 70, 44, ink);
  rect(ctx, x - 30, y - 110, 60, 34, '#e47b26');
  rect(ctx, x - 30, y - 110, 60, 24, yellow);
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 5; j++) rect(ctx, x - 20 + i * 19 - j * 2, y - 107 + j * 5, 9, 5, ink);
  }
}

function floor(ctx, art, x, y, w, h, skin, rotation = 0) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + h / 2));
  ctx.rotate(rotation);
  const sprite = art[`floor${skin}`];
  if (sprite) ctx.drawImage(sprite, -w / 2, -h / 2, w, h + 1);
  else {
    rect(ctx, -w / 2, -h / 2, w, h, '#158e9c');
    for (let i = -1; i <= 1; i++) rect(ctx, i * w / 4 - 12, -h / 4, 24, h / 2, yellow);
  }
  ctx.restore();
}

function platform(ctx, art, y, w, h) {
  // 首层从海滨旅馆的屋顶起建，屋顶中心标记给新玩家指示落点。
  const edge = 360 - w * 0.74;
  for (let i = 0; i < 6 && y + h * i < 1750; i++) {
    floor(ctx, art, 360, y + i * h + 12, w * 1.32, h, 1);
  }
  rect(ctx, edge, y, w * 1.48, 24, ink);
  rect(ctx, edge + 5, y + 4, w * 1.48 - 10, 10, cream);
  rect(ctx, edge + 6, y + 14, w * 1.48 - 12, 5, '#eb884d');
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
    if (t.phase === 'swing') crane(ctx, x, y, w);
    floor(ctx, art, x, y + (pressed === 'drop' ? 5 : 0), w, h, t.floors % 2, t.rotation);
  }
  if (first) {
    const titleY = top + area * 0.18;
    const size = Math.min(100, area * 0.105, layout.band.width / 4.7);
    const text = app.title;
    label(ctx, app.font, text, 360, titleY + 9, size, '#e86c42', 20);
    label(ctx, app.font, text, 360, titleY, size, yellow, 11);
    label(ctx, app.font, '点击屏幕放下楼层', 360, (startY + h + base) / 2 - 18, 36, cream, 9);
    for (let j = 0; j < 4; j++) {
      rect(ctx, 339 + j * 5, base - 64 + j * 6 + Math.sin(t.time * 5) * 5, 42 - j * 10, 6, yellow);
    }
  } else if (notice && notice.age < 0.78 && t.phase !== 'over') {
    const progress = notice.age / 0.78;
    const message = notice.kind === 'miss' ? '落空！' :
      `${notice.kind === 'perfect' ? `完美 ×${t.combo} ` : ''}+${notice.points}`;
    ctx.save();
    ctx.globalAlpha = Math.min(1, (1 - progress) * 5);
    label(ctx, app.font, message, 360, base - h - 48 - progress * 75, 48, yellow, 9);
    for (let i = 0; i < 12 && notice.points; i++) {
      const angle = i * Math.PI / 6;
      const x = screenX(t.top) + Math.cos(angle) * (w / 2 + progress * 100);
      const y = base - h / 2 + Math.sin(angle) * (h / 2 + progress * 120);
      rect(ctx, x, y, 10, 10, i % 2 ? cream : yellow);
    }
    ctx.restore();
  }
}

export function drawGame(ctx, app, layout, art, pressed) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const { width, height } = app.canvas;
  ctx.imageSmoothingEnabled = false;
  rect(ctx, 0, 0, width, height, '#242450');
  if (art.harbor) {
    const w = Math.max(width, height / 2);
    ctx.drawImage(art.harbor, (width - w) / 2, 0, w, height);
  }
  if (!layout) return;
  app.applyDesignTransform(ctx);
  world(ctx, app, layout, art, pressed);
  const { tower, best } = app.store;
  if (tower.phase === 'over') {
    const y = layout.top + (layout.bottom - layout.top) * 0.39;
    rect(ctx, -2000, -2000, 4800, 6000, 'rgba(11,10,43,0.74)');
    label(ctx, app.font, '挑战结束', 360, y - 90, 72, cream, 12);
    label(ctx, app.font, `${tower.score} 分`, 360, y + 18, 84, yellow, 10);
    label(ctx, app.font, `${tower.floors} 层   /   最高 ${best} 分`, 360, y + 116, 34);
    button(ctx, app.font, layout.restart, '再来一局', pressed === 'restart');
  }
  hud(ctx, app, layout, pressed);
  if (layout.entry) button(ctx, app.font, layout.entry, '全屏挑战', pressed === 'entry');
}
