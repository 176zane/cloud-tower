/*!
MIT License

Copyright (c) 2018 BMQB, Inc

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
// 移植自 iamkun/tower_game 的 src/block.js、utils.js、animateFuncs.js。
// 物理层不依赖 DOM 或小站 API；宽度为 720，所有坐标均在同一逻辑空间内。
export const WIDTH = 720;
export const BLOCK = WIDTH * 0.25;
export const HEIGHT = BLOCK * 0.71;
const HALF = BLOCK / 2;
const ROPE = 512;
const LANDING = 800;
// 吊臂摆动角频率（原为 5，调慢后手感更从容）。摆动位移与塔身横晃共用同一频率，避免相位错位。
const SWING_FREQ = 3.8;
const POD_KINDS = [
  'pod-flagship', 'pod-orbiter', 'pod-twin', 'pod-spire', 'pod-liner',
  'pod-saucer', 'pod-prism', 'pod-tank', 'pod-core', 'pod-ring',
];

// 上游用楼层左边界计算碰撞。返回 0 等待、1 落空、2/3 左右翻落、4 普通、5 完美。
export const checkCollision = (block, line) => {
  if (block.y + block.height >= line.y) {
    if (block.x < line.x - block.calWidth || block.x > line.collisionX + block.calWidth) {
      return 1;
    }
    if (block.x < line.x) return 2;
    if (block.x > line.collisionX) return 3;
    if (block.x > line.x + (block.calWidth * 0.8) && block.x < line.x + (block.calWidth * 1.2)) {
      return 5;
    }
    return 4;
  }
  return 0;
};

// 沿用原作的分段难度；由绝对时间求摆角，避免 120 Hz 设备上吊臂加速。
function swingAngle(floors, hard, time, variation) {
  const base = hard ? 90 : floors < 10 ? 30 : floors < 20 ? 60 : 80;
  const speed = hard ? 1.1 : floors < 1 ? 0 : floors < 10 ? 1 :
    floors < 20 ? 0.8 : floors < 30 ? 0.7 : 0.74;
  return (base + variation) * Math.PI / 180 * Math.sin(time * SWING_FREQ * speed);
}

export class Tower {
  constructor(feedback = () => {}) {
    this.feedback = feedback;
    this.reset();
  }

  reset() {
    this.score = this.floors = this.misses = this.combo = 0;
    this.scroll = this.sway = this.time = 0;
    this.hard = false;
    this.blocks = [];
    this.rope = ROPE;
    this.spawn();
  }

  get top() {
    return this.floors ? this.blocks[this.blocks.length - 1].x + this.sway : WIDTH / 2;
  }

  spawn() {
    this.phase = 'swing';
    this.rotation = this.age = this.velocity = 0;
    this.variation = Math.random() * 5;
    this.direction = Math.random() < 0.5 ? 1 : -1;
    // 复用本轮的随机摆动相位派生舱体涂装，不额外消耗随机数，避免扰动物理随机序列。
    this.pod = POD_KINDS[(Math.floor(this.variation) + this.floors) % POD_KINDS.length];
    this.swing();
  }

  swing() {
    const angle = this.direction * swingAngle(this.floors, this.hard, this.time, this.variation);
    // 高层摆角增大，缩短有效吊绳，保证竖屏仍能看到两端的楼块。
    const radius = this.floors < 10 && !this.hard ? this.rope : this.rope * 0.55;
    this.x = WIDTH / 2 + Math.sin(angle) * radius;
    this.y = (Math.cos(angle) - 1) * radius;
  }

  release() {
    if (this.phase !== 'swing') return false;
    this.phase = 'drop';
    this.age = 0;
    return true;
  }

  tick(dt) {
    // 固定子步防止低帧率下穿透；后台恢复不能积累一整段未玩的时间。
    let remaining = Math.min(0.05, dt);
    while (remaining > 0 && this.phase !== 'over') {
      const step = Math.min(remaining, 1 / 120);
      this.advance(step);
      remaining -= step;
    }
  }

  advance(dt) {
    this.age += dt;
    this.time += dt;
    const n = this.floors;
    const amplitude = n < 5 ? 0 : n < 13 ? 0.001 : n < 23 ? 0.002 : 0.003;
    this.sway += Math.cos(this.time * SWING_FREQ) * amplitude * WIDTH * dt * 60;
    if (this.phase === 'swing') {
      this.swing();
    } else if (this.phase === 'settle') {
      // 楼层和碰撞面共享同一镜头位移，切页时直接延续插值。
      const t = Math.min(1, this.age / 0.5);
      // 只在靠近边缘时横移整座塔，不改变各楼层的相对偏移或落点判定。
      this.sway += this.pan * (this.scroll / HEIGHT - (1 - t) ** 2);
      this.scroll = HEIGHT * (1 - t) ** 2;
      if (t === 1) this.spawn();
    } else if (this.phase === 'drop') {
      this.velocity += 6400 * dt;
      this.y += this.velocity * dt;
      if (this.y < LANDING) return;
      const collision = checkCollision(
        { x: this.x - HALF, y: this.y, height: HEIGHT, calWidth: HALF },
        { x: n ? this.top - BLOCK : 0, collisionX: n ? this.top : WIDTH - BLOCK, y: LANDING + HEIGHT }
      );
      if (collision >= 4) this.land(collision === 5);
      else {
        this.phase = 'fall';
        this.age = 0;
        this.side = collision === 1 ? 0 : collision === 2 ? -1 : 1;
      }
    } else if (this.phase === 'fall') {
      this.rotation += this.side * dt * 5;
      this.x += this.side * dt * WIDTH * 0.3;
      this.y += dt * (this.side ? 1300 : this.velocity);
      if (this.y > LANDING + 700) {
        this.combo = 0;
        this.misses++;
        if (this.misses === 3) this.phase = 'over';
        else this.spawn();
        this.feedback('miss');
      }
    }
  }

  land(perfect) {
    this.combo = perfect ? this.combo + 1 : 0;
    const points = 25 + 25 * this.combo;
    this.score += points;
    this.floors++;
    this.blocks.push({ x: this.x - this.sway, perfect, floor: this.floors, pod: this.pod });
    if (this.blocks.length > 10) this.blocks.shift();
    this.pan = Math.min(540, Math.max(180, this.x)) - this.x;
    this.hard ||= this.x < BLOCK * 0.2 || this.x > WIDTH - BLOCK * 0.1;
    if (this.hard) this.rope = 1280 * (0.35 + Math.random() * 0.2);
    this.phase = 'settle';
    this.age = 0;
    this.scroll = HEIGHT;
    this.feedback(perfect ? 'perfect' : 'land', points);
  }
}
