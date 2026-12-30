import { BLOCK, HEIGHT, WIDTH } from '../tower.js';

// 极简科幻 · 纪念碑谷几何风：深靛蓝夜空、青绿轨道、珊瑚点缀、暖象牙舱体，全部用圆角与直线。
const IVORY = '#F6EEDF';
const IVORY_BRIGHT = '#FDF8EC';
const INK = '#1F2947';
const MUTED = '#8E99BF';
const TEAL = '#3FB8AF';
const TEAL_DEEP = '#2E8B8F';
const CORAL = '#FF8A70';
const CORAL_DEEP = '#F2695C';
const PALE_TEAL = '#BFE3DB';
const LINE = '#7FA8B8';
// 塔身与磁力缆共用的舱段涂装，每节沿用对接时的舱体。
const PODS = [
  'pod-flagship', 'pod-ivory', 'pod-teal', 'pod-coral', 'pod-indigo',
  'pod-rose', 'pod-sand', 'pod-slate', 'pod-mint', 'pod-plum',
];

// 分数换算高度：1 分 = 10 米，普通对接爬升 250 m。
const altitude = score => score * 10;
function fmtAltitude(meters) {
  if (meters >= 10000) return `${Math.round(meters / 100) / 10} km`;
  return `${meters} m`;
}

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

function label(ctx, font, text, x, y, size, color = IVORY, stroke = 0, align = 'center', strokeColor = INK) {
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

// 护盾：六边形徽章，3 格护盾对应 3 次失误机会。
function shield(ctx, x, y, size, color) {
  const s = size;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.lineTo(x + s * 0.9, y - s * 0.5);
  ctx.lineTo(x + s * 0.9, y + s * 0.35);
  ctx.lineTo(x, y + s);
  ctx.lineTo(x - s * 0.9, y + s * 0.35);
  ctx.lineTo(x - s * 0.9, y - s * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(31,41,71,0.55)';
  ctx.lineWidth = Math.max(2, s * 0.14);
  ctx.stroke();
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

// 背景几何星尘：十字星，由时间推位置，无状态，切页回来依然连续。
function star(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  const a = s, b = s * 0.34;
  ctx.beginPath();
  ctx.moveTo(x, y - a);
  ctx.lineTo(x + b, y - b);
  ctx.lineTo(x + a, y);
  ctx.lineTo(x + b, y + b);
  ctx.lineTo(x, y + a);
  ctx.lineTo(x - b, y + b);
  ctx.lineTo(x - a, y);
  ctx.lineTo(x - b, y - b);
  ctx.closePath();
  ctx.fill();
}

// 药丸按钮：青绿立体面 + 高光，按下整体下沉。命中区仍由场景的 safe-layout 计算决定。
function button(ctx, font, box, text, down) {
  const { cx, cy, width, height } = box;
  const y = cy + (down ? 5 : 0);
  const h = height - 12;
  const x = cx - width / 2;
  panel(ctx, x, y - h / 2 + 9, width, h, h / 2, TEAL_DEEP);
  panel(ctx, x, y - h / 2, width, h, h / 2, TEAL);
  panel(ctx, x + 10, y - h / 2 + 8, width - 20, h * 0.42, h * 0.21, 'rgba(253,248,236,0.4)');
  label(ctx, font, text, cx, y - 2, Math.min(42, (width - 60) / 4.2), IVORY_BRIGHT, 6, 'center', TEAL_DEEP);
}

// 顶部极简圆角 HUD：左边 3 格护盾，右侧高度米数，下方对接连击标。
function hud(ctx, app, layout) {
  const { tower } = app.store;
  const { band, top } = layout;
  const barW = Math.max(180, band.width - 8);
  const barH = 84;
  const k = Math.min(1, barW / 400);
  const bar = { x: band.left, y: top + 2, w: barW, h: barH, cy: top + 2 + barH / 2 };
  panel(ctx, bar.x, bar.y, bar.w, bar.h, barH / 2, 'rgba(31,41,71,0.82)', LINE, 5);

  const shields = 3 * 62 * k;
  for (let i = 0; i < 3; i++) {
    const alive = tower.misses <= i;
    const sx = bar.x + 44 * k + i * 62 * k;
    shield(ctx, sx, bar.cy, 26 * k, alive ? TEAL : '#5A648F');
    if (alive) sparkle(ctx, sx, bar.cy, 9 * k, 'rgba(253,248,236,0.85)');
  }
  const text = String(altitude(tower.score));
  const size = Math.min(46, 44 * k, (bar.w - shields - 118 * k) / Math.max(1, text.length * 0.62));
  label(ctx, app.font, text, bar.x + bar.w - 74 * k, bar.cy, size, IVORY, 0, 'right');
  label(ctx, app.font, 'm', bar.x + bar.w - 26 * k, bar.cy + 4 * k, 30 * k, MUTED, 0, 'right');

  // 对接标：连续完美对齐时出现，随节拍轻轻呼吸。
  if (tower.combo >= 2) {
    const text = `对接×${tower.combo}`;
    const w = 62 + text.length * 24;
    const pulse = 1 + Math.sin(tower.time * 7) * 0.05;
    ctx.save();
    ctx.translate(bar.x + w / 2, bar.y + bar.h + 44);
    ctx.scale(pulse, pulse);
    panel(ctx, -w / 2, -27, w, 54, 27, TEAL, IVORY, 5);
    sparkle(ctx, -w / 2 + 32, 0, 15, IVORY, 0.95);
    label(ctx, app.font, text, 14, 1, 30, IVORY_BRIGHT, 0, 'center');
    ctx.restore();
  }
}

// 磁力缆绳：青绿双线，末端是磁力对接环。
function cable(ctx, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineCap = 'round';
  ctx.lineWidth = 12;
  ctx.strokeStyle = TEAL_DEEP;
  ctx.stroke();
  ctx.lineWidth = 5;
  ctx.strokeStyle = PALE_TEAL;
  ctx.stroke();
}

// 磁力吊钩：主缆垂到对接环，两条短缆拉住待对接的舱段。
function magnetHook(ctx, art, x, y, w, h) {
  const r = w * 0.33;
  const cy = y - h * 0.92;
  cable(ctx, x, -700, x, cy - r * 0.7);
  cable(ctx, x - r * 0.45, cy + r * 0.5, x - w * 0.34, y + 4);
  cable(ctx, x + r * 0.45, cy + r * 0.5, x + w * 0.34, y + 4);
  ctx.save();
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = PALE_TEAL;
  ctx.beginPath();
  ctx.arc(x, cy, r * 1.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (art.hub) ctx.drawImage(art.hub, x - r, cy - r, r * 2, r * 2);
  else {
    ctx.fillStyle = TEAL;
    ctx.beginPath();
    ctx.arc(x, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function podBlock(ctx, art, x, y, w, h, key, rotation = 0) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + h / 2));
  if (rotation) ctx.rotate(rotation);
  const sprite = art[key];
  if (sprite) ctx.drawImage(sprite, -w / 2, -h / 2, w, h + 1);
  else {
    panel(ctx, -w / 2, -h / 2, w, h, 40, PALE_TEAL, INK, 6);
    ctx.fillStyle = IVORY_BRIGHT;
    ctx.beginPath();
    ctx.arc(-w * 0.16, 0, h * 0.12, 0, Math.PI * 2);
    ctx.arc(w * 0.16, 0, h * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// 完美对齐光环：给精准对接的舱段描一圈安静的发光环。
function alignRing(ctx, x, y, w, h, time) {
  const pulse = 0.5 + Math.sin(time * 5) * 0.12;
  ctx.save();
  ctx.globalAlpha = 0.34 + pulse * 0.22;
  ctx.strokeStyle = PALE_TEAL;
  ctx.lineCap = 'round';
  ctx.lineWidth = 6;
  roundRect(ctx, x - w / 2 - 9, y - h / 2 - 9, w + 18, h + 18, 46);
  ctx.stroke();
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = IVORY_BRIGHT;
  ctx.stroke();
  ctx.restore();
}

// 发射台底座：暖象牙平台顶面就是塔的第一节落脚点。
function launchPad(ctx, art, y, w) {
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
  panel(ctx, 360 - w * 1.2, y, w * 2.4, 76, 38, 'rgba(246,238,223,0.9)', LINE, 5);
}

// 背景星尘粒子：缓慢上浮的十字星。
function stardust(ctx, time) {
  ctx.save();
  ctx.globalAlpha = 0.3;
  for (let i = 0; i < 10; i++) {
    const x = 52 + ((i * 151) % 620);
    const size = 8 + (i % 3) * 5;
    const y = 1560 - ((time * (12 + i * 4) + i * 271) % 1900);
    star(ctx, x, y, size, i % 2 ? PALE_TEAL : IVORY);
  }
  ctx.restore();
}

function background(ctx, art, width, height) {
  rect(ctx, 0, 0, width, height, '#1B2347');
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

  stardust(ctx, t.time);
  if (platformY < 1750) launchPad(ctx, art, platformY, w);
  for (const block of t.blocks) {
    const key = block.pod || PODS[(block.floor - 1) % PODS.length];
    const bx = screenX(block.x + t.sway);
    const by = origin + (t.floors - block.floor) * h - lift;
    podBlock(ctx, art, bx, by, w, h, key);
    if (block.perfect) alignRing(ctx, bx, by + h / 2, w, h, t.time);
  }
  if (t.phase !== 'settle' && t.phase !== 'over') {
    const x = screenX(t.x);
    const y = startY + t.y * (base - h - startY) / 800;
    if (t.phase === 'swing') magnetHook(ctx, art, x, y, w, h);
    const key = t.pod || PODS[(t.floors) % PODS.length];
    podBlock(ctx, art, x, y + (pressed === 'drop' ? 5 : 0), w, h, key, t.rotation);
  }
  if (first) {
    const titleY = top + area * 0.2;
    const size = Math.min(80, area * 0.1, layout.band.width / (app.title.length + 0.8));
    label(ctx, app.font, app.title, 360, titleY + 9, size, 'rgba(31,41,71,0.75)', 0);
    label(ctx, app.font, app.title, 360, titleY, size, IVORY_BRIGHT, 12, 'center', CORAL);
    // 提示文字与跳动星标上下分开，避免叠在一起看不清。
    label(ctx, app.font, '点击屏幕放下太空舱', 360, (startY + h + base) / 2 - 46, 36, IVORY_BRIGHT, 9, 'center', CORAL_DEEP);
    star(ctx, 360, base - 58 + Math.sin(t.time * 4) * 8, 20, CORAL);
  } else if (notice && notice.age < 0.78 && t.phase !== 'over') {
    const progress = notice.age / 0.78;
    const miss = notice.kind === 'miss';
    const message = miss ? '脱离轨道！' : `+${altitude(notice.points)} m`;
    ctx.save();
    ctx.globalAlpha = Math.min(1, (1 - progress) * 5);
    if (!miss) {
      // 完美对齐光环：从舱体向外扩散一圈发光环。
      ctx.globalAlpha = Math.min(1, (1 - progress) * 5) * 0.8;
      ctx.strokeStyle = PALE_TEAL;
      ctx.lineWidth = 8 - progress * 5;
      ctx.beginPath();
      ctx.arc(screenX(t.top), base - h / 2, w / 2 + progress * 150, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = Math.min(1, (1 - progress) * 5);
    }
    label(ctx, app.font, message, 360, base - h - 48 - progress * 75, 52,
      miss ? MUTED : CORAL, 10, 'center', IVORY);
    for (let i = 0; i < 10 && notice.points; i++) {
      const angle = i * Math.PI / 5;
      const x = screenX(t.top) + Math.cos(angle) * (w / 2 + progress * 110);
      const y = base - h / 2 + Math.sin(angle) * (h / 2 + progress * 130);
      sparkle(ctx, x, y, 6 + (i % 2) * 6, i % 2 ? IVORY : PALE_TEAL, 0.9);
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
    ctx.fillStyle = 'rgba(27, 35, 71, 0.55)';
    ctx.fillRect(-2000, -2000, 4800, 6000);
    panel(ctx, left, panelTop, w, panelBottom - panelTop, 56, 'rgba(246,238,223,0.97)', LINE, 6);
    sparkle(ctx, left + 34, panelTop + 34, 16, PALE_TEAL, 0.9);
    sparkle(ctx, left + w - 34, panelTop + 54, 12, PALE_TEAL, 0.8);
    label(ctx, app.font, '信号丢失', 360, panelTop + 62, 34, MUTED, 0);
    label(ctx, app.font, '挑战结束', 360, panelTop + 132, 62, CORAL_DEEP, 0);
    label(ctx, app.font, String(altitude(tower.score)), 360, panelTop + 246, 88, CORAL_DEEP, 0);
    label(ctx, app.font, 'm', 360, panelTop + 318, 34, MUTED, 0);
    label(ctx, app.font, `${tower.floors} 节`, 360, panelTop + 382, 34, MUTED, 0);
    label(ctx, app.font, `最高 ${fmtAltitude(altitude(best))}`, 360, panelTop + 432, 30, '#6F7BA6', 0);
    button(ctx, app.font, restart, '再来一局', pressed === 'restart');
  }
  hud(ctx, app, layout);
  if (layout.entry) button(ctx, app.font, layout.entry, '全屏挑战', pressed === 'entry');
}
