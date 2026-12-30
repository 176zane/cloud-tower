import { drawGame } from './render.js';

const art = {};

// 主包只含一套粉彩猫咪贴图。即使文件损坏也要结束等待，由绘制层提供替代图形。
const FILES = {
  sky: 'art/sky.jpg',
  base: 'art/base.png',
  yarn: 'art/yarn.png',
  'cat-tabby': 'art/cat-tabby.png',
  'cat-calico': 'art/cat-calico.png',
  'cat-ragdoll': 'art/cat-ragdoll.png',
  'cat-black': 'art/cat-black.png',
  'cat-siamese': 'art/cat-siamese.png',
  'cat-white': 'art/cat-white.png',
  'cat-blue': 'art/cat-blue.png',
  'cat-pink': 'art/cat-pink.png',
  'cat-mint': 'art/cat-mint.png',
  'cat-tuxedo': 'art/cat-tuxedo.png',
};

export function prepareArt() {
  return Promise.all(Object.keys(FILES).map(key =>
    new Promise(resolve => {
      const image = new Image();
      const timeout = setTimeout(resolve, 2500);
      image.onload = () => {
        clearTimeout(timeout);
        art[key] = image;
        resolve();
      };
      image.onerror = () => {
        clearTimeout(timeout);
        console.warn('[贴图] 加载失败', key);
        resolve();
      };
      image.src = FILES[key];
    })));
}

// 小站只允许播放离线音频。按需创建并复用六个短音效，避免连点累积播放器。
const sounds = new Map();
export function stopSounds() {
  for (const sound of sounds.values()) {
    try { sound.stop(); } catch (error) { console.warn('[声音] 停止失败', error); }
  }
}

export function playTone(kind, combo = 0) {
  try {
    if (typeof dy.createInnerAudioContext !== 'function') return;
    const key = kind === 'perfect' ? `perfect${Math.min(combo, 3)}` : kind;
    if (!sounds.has(key)) {
      const sound = dy.createInnerAudioContext();
      sound.onError(error => console.warn('[声音] 播放失败', key, error));
      sound.src = `art/${key}.mp3`;
      sounds.set(key, sound);
    } else {
      sounds.get(key).seek(0);
    }
    sounds.get(key).play();
  } catch (error) {
    console.warn('[声音] 音频不可用，本局继续', error);
  }
}

function inside(point, rect) {
  return rect && Math.abs(point.x - rect.cx) <= rect.width / 2 &&
    Math.abs(point.y - rect.cy) <= rect.height / 2;
}

export function createPlayScene(feed) {
  let app, layout, press;
  function layoutScene() {
    press = null;
    layout = null;
    if (!app.box) return;
    const safe = app.safe || app.box;
    const top = safe.top + 8;
    const band = app.centeredBand(top, top + 92);
    const button = (width, y) => app.placeCenteredHitbox({
      width, height: 96, preferredY: y, hardMinWidth: 150, bottomGap: 16,
    });
    const entry = feed ? button(312, safe.bottom - 72) : null;
    const bottom = entry ? entry.cy - 62 : safe.bottom - 16;
    const restart = button(310, top + (bottom - top) * 0.78);
    layout = { top, bottom, entry, restart, band };
  }

  function target(point) {
    if (!layout || !app.isPointInteractive(point)) return null;
    if (inside(point, layout.entry)) return 'entry';
    if (app.store.tower.phase === 'over') return inside(point, layout.restart) ? 'restart' : null;
    return 'drop';
  }

  return {
    mount(host) { app = host; layoutScene(); },
    unmount() { app = layout = press = null; },
    onLayout: layoutScene,
    cancelPress() { press = null; },
    update(dt) {
      const { tower, notice } = app.store;
      if (notice) notice.age += dt;
      tower.tick(dt);
      return tower.phase !== 'over';
    },
    onPointer(type, point, e) {
      if (e.isPrimary === false) return;
      if (type === 'pointerdown') {
        press = { id: e.pointerId, x: e.clientX, y: e.clientY, time: e.timeStamp, action: target(point) };
        return;
      }
      if (!press || press.id !== e.pointerId) return;
      // 推荐流滑动翻页不应放下砖块，滑出后再滑回也不算一次点击。
      if (type === 'pointercancel' || e.timeStamp - press.time > 750 ||
          Math.hypot(e.clientX - press.x, e.clientY - press.y) > 22) {
        press = null;
        return;
      }
      if (type !== 'pointerup') return;
      const { action } = press;
      press = null;
      if (!action || action !== target(point)) return;
      const store = app.store;
      if (action === 'entry') return 'enter-detail';
      if (action === 'restart') {
        store.tower.reset();
        store.notice = null;
        app.invalidate();
      } else if (store.tower.release()) playTone('drop');
    },
    render(ctx) {
      drawGame(ctx, app, layout, art, press?.action);
    },
  };
}
