import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from "./engine.js";

const MOVEMENT_KEYS = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "w", "a", "s", "d"]);

export class NavigationInput {
  constructor(canvas, player, shouldIgnorePointer = () => false, isBlocked = () => false) {
    this.canvas = canvas;
    this.player = player;
    this.shouldIgnorePointer = shouldIgnorePointer;
    this.isBlocked = isBlocked;
    this.keys = new Set();
    this.active = false;
    this.target = null;

    window.addEventListener("keydown", (event) => {
      if (!this.active || !MOVEMENT_KEYS.has(event.key)) return;
      event.preventDefault();
      this.keys.add(event.key.toLowerCase());
    });
    window.addEventListener("keyup", (event) => this.keys.delete(event.key.toLowerCase()));
    window.addEventListener("blur", () => this.keys.clear());
    canvas.addEventListener("pointerdown", (event) => this.setTarget(event));
  }

  setActive(active) {
    this.active = active;
    this.keys.clear();
  }

  setTarget(event) {
    if (!this.active) return;
    const bounds = this.canvas.getBoundingClientRect();
    this.target = {
      x: (event.clientX - bounds.left) / bounds.width * LOGICAL_WIDTH,
      y: (event.clientY - bounds.top) / bounds.height * LOGICAL_HEIGHT,
    };
    if (this.shouldIgnorePointer(this.target)) this.target = null;
  }

  update(delta) {
    if (!this.active) return;
    let horizontal = Number(this.keys.has("d") || this.keys.has("arrowright"))
      - Number(this.keys.has("a") || this.keys.has("arrowleft"));
    let vertical = Number(this.keys.has("s") || this.keys.has("arrowdown"))
      - Number(this.keys.has("w") || this.keys.has("arrowup"));

    if (!horizontal && !vertical && this.target) {
      horizontal = this.target.x - this.player.x;
      vertical = this.target.y - this.player.y;
      const distance = Math.hypot(horizontal, vertical);
      if (distance < 7) {
        this.target = null;
        return;
      }
      horizontal /= distance;
      vertical /= distance;
    } else if (horizontal || vertical) {
      const magnitude = Math.hypot(horizontal, vertical);
      horizontal /= magnitude;
      vertical /= magnitude;
      this.target = null;
    } else {
      return;
    }

    const speed = this.target ? 210 : 250;
    const nextX = Math.max(34, Math.min(LOGICAL_WIDTH - 34, this.player.x + horizontal * speed * delta));
    const nextY = Math.max(34, Math.min(LOGICAL_HEIGHT - 34, this.player.y + vertical * speed * delta));
    if (this.isBlocked(nextX, nextY)) return;
    this.player.x = nextX;
    this.player.y = nextY;
    this.player.heading = Math.atan2(vertical, horizontal);
  }
}
