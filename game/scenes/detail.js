import { createPlayScene } from './play.js';

// 详情冷启动与从推荐流进入共用同一入口；只切换布局，不创建第二个游戏循环。
export function createScene() {
  return createPlayScene(false);
}
