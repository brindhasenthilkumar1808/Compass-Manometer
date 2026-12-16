import { CanvasEngine, LOGICAL_HEIGHT, LOGICAL_WIDTH } from "./engine.js";
import { drawChart } from "./chart.js";
import { NavigationInput } from "./input.js";
import { createRig, drawManometer } from "./manometer.js";

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.context = canvas.getContext("2d");

    if (!this.context) {
      throw new Error("This browser could not create a 2D canvas context.");
    }

    this.engine = new CanvasEngine(canvas, this);
    this.scene = "title";
    this.player = { x: 138, y: 481, heading: -0.5 };
    this.navigation = new NavigationInput(canvas, this.player);
    this.rig = createRig("A", 744, 156, 72, 26);
  }

  start() {
    this.engine.start();
  }

  beginVoyage() {
    this.scene = "voyage";
    this.navigation.setActive(true);
    this.canvas.focus();
  }

  restart() {
    this.scene = "title";
    this.navigation.setActive(false);
    this.player.x = 138;
    this.player.y = 481;
  }

  update(delta) {
    this.navigation.update(delta);
  }

  render() {
    if (this.scene === "title") {
      this.renderOpeningChart();
      return;
    }

    const { context } = this;
    drawChart(context);
    drawManometer(context, this.rig);
    this.drawPlayer(context);
    context.fillStyle = "#f0e7d2";
    context.font = "500 14px 'DM Mono', monospace";
    context.textAlign = "left";
    context.fillText("NAVIGATE  ·  WASD / ARROWS OR CLICK A DESTINATION", 36, 42);
  }

  drawPlayer(context) {
    context.save();
    context.translate(this.player.x, this.player.y);
    context.rotate(this.player.heading);
    context.fillStyle = "#e7c780";
    context.strokeStyle = "#473c2b";
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(15, 0);
    context.lineTo(-9, -8);
    context.lineTo(-5, 0);
    context.lineTo(-9, 8);
    context.closePath();
    context.fill();
    context.stroke();
    context.restore();

    context.save();
    context.strokeStyle = "rgba(231, 199, 128, 0.6)";
    context.setLineDash([3, 5]);
    context.beginPath();
    context.arc(this.player.x, this.player.y, 22, 0, Math.PI * 2);
    context.stroke();
    context.restore();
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
