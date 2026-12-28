import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Tower } from '../game/tower.js';
import { createScene as feed } from '../game/scenes/feed.js';
import { createScene as detail } from '../game/scenes/detail.js';

test('翻页、取消、多指不落楼；单击仅落一次，切详情保留进行中的掉落', () => {
  const tower = new Tower();
  const app = {
    box: { left: 50, right: 670, top: 180, bottom: 1200 },
    store: { tower, muted: true },
    isPointInteractive: () => true,
    centeredBand: () => ({ left: 50, right: 670, width: 620, cx: 360 }),
    placeCenteredHitbox: spec => ({ ...spec, cx: 360, cy: spec.preferredY }),
  };
  const scene = feed();
  scene.mount(app);
  const send = (type, y = 700, id = 1) => scene.onPointer(type, { x: 360, y },
    { pointerId: id, isPrimary: id === 1, clientX: 180, clientY: y / 2, timeStamp: 50 });
  send('pointerdown');
  send('pointermove', 580);
  send('pointerup');
  send('pointerdown');
  send('pointercancel');
  send('pointerup');
  send('pointerdown', 700, 2);
  send('pointerup', 700, 2);
  assert.equal(tower.phase, 'swing');
  send('pointerdown');
  send('pointerup');
  assert.equal(tower.phase, 'drop');
  scene.update(0.05);
  scene.unmount();
  const next = detail();
  next.mount(app);
  for (let i = 0; i < 90; i++) next.update(1 / 60);
  assert.equal(tower.floors, 1);
  assert.equal(tower.score, 25);
});
