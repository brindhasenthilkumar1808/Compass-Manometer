import { CanvasEngine, LOGICAL_HEIGHT, LOGICAL_WIDTH } from "./engine.js";
import { drawChart } from "./chart.js";

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.context = canvas.getContext("2d");

    if (!this.context) {
      throw new Error("This browser could not create a 2D canvas context.");
    }

    this.engine = new CanvasEngine(canvas, this);
    this.scene = "title";
  }

  start() {
    this.engine.start();
  }

  beginVoyage() {
    this.scene = "voyage";
  }

  restart() {
    this.scene = "title";
  }

  update() {}

  render() {
    if (this.scene === "title") {
      this.renderOpeningChart();
      return;
    }

    const { context } = this;
    drawChart(context);
    context.fillStyle = "#f0e7d2";
    context.font = "600 34px 'Playfair Display', Georgia, serif";
    context.textAlign = "center";
    context.fillText("The voyage begins", LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2);
  }

  renderOpeningChart() {
    const { context } = this;
    const centerX = LOGICAL_WIDTH / 2;
    const centerY = LOGICAL_HEIGHT / 2;

    drawChart(context);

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
