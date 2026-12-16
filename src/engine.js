const LOGICAL_WIDTH = 1280;
const LOGICAL_HEIGHT = 720;
const MAX_DELTA = 0.05;

export class CanvasEngine {
  constructor(canvas, game) {
    this.canvas = canvas;
    this.context = canvas.getContext("2d");
    this.game = game;
    this.lastTime = 0;
    this.frameId = 0;
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas);
    this.resize();
  }

  start() {
    if (this.frameId) return;
    this.lastTime = 0;
    this.frameId = requestAnimationFrame((time) => this.frame(time));
  }

  stop() {
    cancelAnimationFrame(this.frameId);
    this.frameId = 0;
  }

  resize() {
    const width = Math.max(1, this.canvas.clientWidth);
    const height = width * LOGICAL_HEIGHT / LOGICAL_WIDTH;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(width * pixelRatio);
    this.canvas.height = Math.round(height * pixelRatio);
    this.context.setTransform(
      this.canvas.width / LOGICAL_WIDTH,
      0,
      0,
      this.canvas.height / LOGICAL_HEIGHT,
      0,
      0,
    );
    this.game.render(this.context, 0);
  }

  frame(time) {
    const delta = this.lastTime ? Math.min((time - this.lastTime) / 1000, MAX_DELTA) : 0;
    this.lastTime = time;
    this.game.update(delta);
    this.game.render(this.context, delta);
    this.frameId = requestAnimationFrame((nextTime) => this.frame(nextTime));
  }
}

export { LOGICAL_HEIGHT, LOGICAL_WIDTH };
