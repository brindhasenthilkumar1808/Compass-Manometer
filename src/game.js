import { CanvasEngine } from "./engine.js";

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.context = canvas.getContext("2d");

    if (!this.context) {
      throw new Error("This browser could not create a 2D canvas context.");
    }

    this.engine = new CanvasEngine(canvas, this);
  }

  start() {
    this.engine.start();
  }

  update() {}

  render() {
    this.renderOpeningChart();
  }

  renderOpeningChart() {
    const { context, canvas } = this;
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;

    context.fillStyle = "#153744";
    context.fillRect(0, 0, canvas.width, canvas.height);

    context.strokeStyle = "rgba(224, 199, 144, 0.1)";
    context.lineWidth = 1;
    for (let x = 30; x < canvas.width; x += 38) {
      context.beginPath();
      context.moveTo(x, 0);
      context.lineTo(x, canvas.height);
      context.stroke();
    }
    for (let y = 24; y < canvas.height; y += 38) {
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(canvas.width, y);
      context.stroke();
    }

    context.strokeStyle = "rgba(215, 173, 98, 0.55)";
    context.lineWidth = 2;
    context.beginPath();
    context.arc(centerX, centerY - 38, 104, 0, Math.PI * 2);
    context.stroke();

    context.fillStyle = "#d7ad62";
    context.font = "500 18px 'DM Mono', monospace";
    context.textAlign = "center";
    context.letterSpacing = "5px";
    context.fillText("THE CARTOGRAPHER'S PASSAGE", centerX, centerY + 120);

    context.fillStyle = "#f0e7d2";
    context.font = "700 62px 'Playfair Display', Georgia, serif";
    context.letterSpacing = "0px";
    context.fillText("Compass Manometer", centerX, centerY + 48);

    context.fillStyle = "rgba(233, 225, 203, 0.72)";
    context.font = "18px 'DM Sans', sans-serif";
    context.fillText("A pressure-balancing voyage through uncharted waters", centerX, centerY + 160);
  }
}
