import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Tower, checkCollision } from '../game/tower.js';

// 与上游相同：x 是砖块左边界，line.x 是能站稳的最左位置。
test('未接触、完全落空、左右翻落、正常和完美的边界', () => {
  const line = { x: 100, collisionX: 200, y: 60 };
  const hit = (x, y = 10) => checkCollision({ x, y, height: 50, calWidth: 50 }, line);
  assert.equal(hit(150, 9), 0);
  assert.deepEqual([49, 50, 99, 100, 140, 141, 159, 160, 200, 201, 250, 251].map(x => hit(x)),
    [1, 2, 2, 4, 4, 5, 5, 4, 4, 3, 3, 1]);
});

function play(tower, offset) {
  for (let i = 0; i < 300; i++) {
    if (tower.phase === 'swing' && Math.abs(tower.x - tower.top - offset) < 10) break;
    tower.tick(1 / 120);
  }
  assert.equal(tower.release(), true);
  assert.equal(tower.release(), false);
  for (let i = 0; i < 240 && !['swing', 'over'].includes(tower.phase); i++) tower.tick(1 / 120);
}

test('第一层地基普通计分，连续完美叠加，普通落地断连', () => {
  const t = new Tower();
  for (const [offset, score] of [[0, 25], [0, 75], [0, 150], [0, 250], [50, 275]]) {
    play(t, offset);
    assert.equal(t.score, score);
  }
  assert.equal(t.floors, 5);
  assert.equal(t.combo, 0);
});

test('失误不增加分数，三次后拒绝继续掉落，重开清空', () => {
  const t = new Tower();
  play(t, 0);
  play(t, 0);
  for (const offset of [140, -140, 200]) play(t, offset);
  assert.equal(t.combo, 0);
  assert.equal(t.score, 75);
  assert.equal(t.phase, 'over');
  assert.equal(t.release(), false);
  t.reset();
  assert.deepEqual([t.floors, t.score, t.misses, t.phase], [0, 0, 0, 'swing']);
});

test('长局中只保留可见楼层，帧率不改变判定', (context) => {
  // 固定曾让塔顶摆到 883（画布宽仅 720）的随机序列，避免偶发通过。
  let seed = 123;
  context.mock.method(Math, 'random', () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
  for (const fps of [30, 60, 120]) {
    for (let round = 0; round < 5; round++) {
      const t = new Tower();
      for (let i = 0; i < 40; i++) {
        // 摆动周期调慢后，等待窗口和落点容差同步放宽，保证每种帧率都能等到接近居中的时机。
        for (let j = 0; j < 4 * fps && Math.abs(t.x - t.top) > 30; j++) t.tick(1 / fps);
        assert.ok(t.top > 90 && t.top < 630, `楼顶越界 ${t.top}`);
        assert.ok(t.release());
        for (let j = 0; j < fps * 2 && t.phase !== 'swing'; j++) t.tick(1 / fps);
        assert.equal(t.floors, i + 1);
      }
      assert.ok(t.blocks.length <= 10);
    }
  }
});
