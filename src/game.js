import { CanvasEngine, LOGICAL_HEIGHT, LOGICAL_WIDTH } from "./engine.js";
import { drawChart, drawSplitLaneChart } from "./chart.js";
import { NavigationInput } from "./input.js";
import { createRig, drawManometer } from "./manometer.js";
import { equalizePressure } from "./physics.js";
import { createTankNetwork } from "./network.js";
import { updateRigStability } from "./stability.js";
import { getPressureWarning } from "./warnings.js";
import { updateTankDamage } from "./damage.js";
import { createStormField, drawStormField, isStormBlocked, updateStormField } from "./storms.js";
import { getTutorialPrompt } from "./tutorial.js";
import { LEVEL_ONE, LEVEL_TWO } from "./levels.js";

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.context = canvas.getContext("2d");

    if (!this.context) {
      throw new Error("This browser could not create a 2D canvas context.");
    }

    this.scene = "title";
    this.player = { x: 138, y: 481, heading: -0.5 };
    this.selectedLevel = LEVEL_ONE;
    this.level = this.selectedLevel;
    this.levelOneComplete = false;
    this.levelTwoUnlocked = false;
    this.rig = createRig("A", 744, 156, 72, 26);
    this.network = createTankNetwork(this.rig);
    this.storms = createStormField();
    this.tutorialPrompt = getTutorialPrompt(this.player, this.rig);
    this.timeRemaining = 150;
    this.timeExpired = false;
    this.combo = 0;
    this.rewardFlash = 0;
    this.needleKeys = new Set();
    this.draggingNeedle = false;
    this.navigation = new NavigationInput(
      canvas,
      this.player,
      (point) => this.isDialPoint(point),
      (x, y) => isStormBlocked(this.storms, x, y),
    );
    window.addEventListener("keydown", (event) => {
      if (this.scene !== "voyage" || !["q", "e"].includes(event.key.toLowerCase())) return;
      event.preventDefault();
      this.needleKeys.add(event.key.toLowerCase());
    });
    window.addEventListener("keyup", (event) => this.needleKeys.delete(event.key.toLowerCase()));
    canvas.addEventListener("pointerdown", (event) => this.beginNeedleDrag(event));
    canvas.addEventListener("pointermove", (event) => this.moveNeedle(event));
    window.addEventListener("pointerup", () => { this.draggingNeedle = false; });
    this.engine = new CanvasEngine(canvas, this);
  }

  start() {
    this.engine.start();
  }

  beginVoyage() {
    this.resetRun();
    this.scene = "voyage";
    this.navigation.setActive(true);
    this.canvas.focus();
  }

  restart() {
    this.scene = "title";
    this.navigation.setActive(false);
    this.resetRun();
  }

  resetRun() {
    this.level = this.selectedLevel;
    this.stageIndex = 0;
    this.loadLevelStage();
    this.storms = createStormField();
    this.timeRemaining = this.level.timeLimit;
    this.timeExpired = false;
    this.combo = 0;
    this.rewardFlash = 0;
    this.progressDelay = 0;
    this.outcome = "";
    this.needleKeys.clear();
    this.draggingNeedle = false;
    this.player.x = 138;
    this.player.y = 481;
    this.player.heading = -0.5;
  }

  selectLevel(id) {
    if (this.scene === "voyage" || this.scene === "failed") return false;
    if (id === 2 && !this.levelTwoUnlocked) return false;
    this.selectedLevel = id === 2 ? LEVEL_TWO : LEVEL_ONE;
    this.level = this.selectedLevel;
    return true;
  }

  loadLevelStage() {
    const wave = this.level.waves[this.stageIndex];
    this.rig = createRig("A", 744, 156, wave.left, wave.right);
    this.rig.needle = wave.needle;
    this.network = createTankNetwork(this.rig);
    this.tutorialPrompt = getTutorialPrompt(this.player, this.rig);
  }

  isAtPressureStation() {
    return Math.hypot(this.player.x - (this.rig.x + 135), this.player.y - (this.rig.y + 170)) <= 230;
  }

  update(delta) {
    this.navigation.update(delta);
    if (this.scene === "voyage") {
      updateStormField(this.storms, delta);
      this.timeRemaining = Math.max(0, this.timeRemaining - delta);
      this.timeExpired = this.timeRemaining === 0;
      if (this.timeExpired) {
        this.endVoyage("The chart time ran out.");
        return;
      }
      if (this.progressDelay > 0) {
        this.progressDelay -= delta;
        if (this.progressDelay <= 0) this.loadLevelStage();
        return;
      }
      const direction = Number(this.needleKeys.has("e")) - Number(this.needleKeys.has("q"));
      this.rig.needle = this.normalizeAngle(this.rig.needle + direction * delta * 1.8);
      if (!this.isAtPressureStation()) {
        this.tutorialPrompt = getTutorialPrompt(this.player, this.rig);
        return;
      }

      equalizePressure(this.network, this.rig, delta);
      if (updateTankDamage(this.rig, delta)) {
        this.endVoyage("A tank pressure blowout ended the passage.");
        return;
      }
      const stability = updateRigStability(this.rig, delta, this.level.tolerance);
      this.rig.warning = getPressureWarning(this.rig);
      this.tutorialPrompt = getTutorialPrompt(this.player, this.rig);
      this.rewardFlash = Math.max(0, this.rewardFlash - delta);
      if (stability.completed && !this.rig.rewarded) {
        this.rig.rewarded = true;
        this.combo += 1;
        this.timeRemaining += 12;
        this.rewardFlash = 2;
        this.stageIndex += 1;
        if (this.stageIndex >= this.level.waves.length) {
          this.scene = "level-clear";
          if (this.level.id === 1) this.levelOneComplete = true;
          this.navigation.setActive(false);
          this.needleKeys.clear();
          this.outcome = `${this.level.title} charted in ${this.combo} clean passes.`;
        } else {
          this.progressDelay = 1.4;
        }
      }
    }
  }

  endVoyage(message) {
    this.scene = "failed";
    this.outcome = message;
    this.navigation.setActive(false);
    this.needleKeys.clear();
    this.draggingNeedle = false;
  }

  isDialPoint(point) {
    const dialX = this.rig.x + 135;
    const dialY = this.rig.y + 112;
    return Math.hypot(point.x - dialX, point.y - dialY) <= 56;
  }

  beginNeedleDrag(event) {
    if (this.scene !== "voyage") return;
    const point = this.pointerPoint(event);
    if (!this.isDialPoint(point)) return;
    this.draggingNeedle = true;
    this.canvas.setPointerCapture(event.pointerId);
    this.setNeedleFromPoint(point);
  }

  moveNeedle(event) {
    if (this.draggingNeedle) this.setNeedleFromPoint(this.pointerPoint(event));
  }

  pointerPoint(event) {
    const bounds = this.canvas.getBoundingClientRect();
    return {
      x: (event.clientX - bounds.left) / bounds.width * LOGICAL_WIDTH,
      y: (event.clientY - bounds.top) / bounds.height * LOGICAL_HEIGHT,
    };
  }

  setNeedleFromPoint(point) {
    this.rig.needle = Math.atan2(point.y - (this.rig.y + 112), point.x - (this.rig.x + 135));
  }

  normalizeAngle(angle) {
    return Math.atan2(Math.sin(angle), Math.cos(angle));
  }

  render() {
    if (this.scene === "title") {
      this.renderOpeningChart();
      return;
    }

    const { context } = this;
    this.drawCurrentChart(context);
    drawStormField(context, this.storms);
    drawManometer(context, this.rig);
    this.drawPlayer(context);
    context.fillStyle = "#f0e7d2";
    context.font = "500 14px 'DM Mono', monospace";
    context.textAlign = "left";
    context.fillText("SAIL  WASD / ARROWS  ·  NEEDLE  Q / E OR DRAG", 36, 42);
    this.drawTimer(context);
    this.drawCombo(context);
    if (this.scene === "voyage") this.drawTutorial(context);
    if (this.scene === "failed") this.drawOutcome(context);
    if (this.scene === "level-clear") this.drawLevelClear(context);
  }

  drawTutorial(context) {
    const { title, detail } = this.tutorialPrompt;
    context.save();
    context.fillStyle = "rgba(12, 31, 39, 0.9)";
    context.beginPath();
    context.roundRect(32, 558, 470, 88, 8);
    context.fill();
    context.strokeStyle = "rgba(215, 173, 98, 0.46)";
    context.lineWidth = 1;
    context.stroke();
    context.textAlign = "left";
    context.fillStyle = "#d9b66f";
    context.font = "500 10px 'DM Mono', monospace";
    context.fillText(title, 50, 584);
    context.fillStyle = "#d9e0d1";
    context.font = "13px 'DM Sans', sans-serif";
    context.fillText(detail, 50, 609, 430);
    context.restore();
  }

  drawOutcome(context) {
    context.save();
    context.fillStyle = "rgba(8, 24, 31, 0.82)";
    context.beginPath();
    context.roundRect(380, 520, 520, 112, 10);
    context.fill();
    context.fillStyle = "#ef967c";
    context.font = "500 11px 'DM Mono', monospace";
    context.textAlign = "center";
    context.fillText("PASSAGE LOST", 640, 552);
    context.fillStyle = "#f0e7d2";
    context.font = "16px 'DM Sans', sans-serif";
    context.fillText(this.outcome, 640, 585);
    context.fillStyle = "#d9b66f";
    context.font = "10px 'DM Mono', monospace";
    context.fillText("RETURN TO CHART TO RETRY", 640, 613);
    context.restore();
  }

  drawLevelClear(context) {
    context.save();
    context.fillStyle = "rgba(8, 24, 31, 0.84)";
    context.beginPath();
    context.roundRect(380, 520, 520, 112, 10);
    context.fill();
    context.fillStyle = "#9bd0a3";
    context.font = "500 11px 'DM Mono', monospace";
    context.textAlign = "center";
    context.fillText("LEVEL 1 CHARTED", 640, 552);
    context.fillStyle = "#f0e7d2";
    context.font = "16px 'DM Sans', sans-serif";
    context.fillText(this.outcome, 640, 585);
    context.fillStyle = "#d9b66f";
    context.font = "10px 'DM Mono', monospace";
    context.fillText("RETURN TO CHART TO SAIL AGAIN", 640, 613);
    context.restore();
  }

  drawTimer(context) {
    const seconds = Math.ceil(this.timeRemaining);
    const timeLabel = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
    context.save();
    context.fillStyle = "rgba(12, 31, 39, 0.82)";
    context.beginPath();
    context.roundRect(32, 57, 145, 44, 7);
    context.fill();
    context.fillStyle = "#d9b66f";
    context.font = "9px 'DM Mono', monospace";
    context.textAlign = "left";
    context.fillText("CHART TIME", 45, 73);
    context.fillStyle = this.timeRemaining <= 20 ? "#ee9c7b" : "#f0e7d2";
    context.font = "500 17px 'DM Mono', monospace";
    context.fillText(timeLabel, 45, 92);
    context.restore();
  }

  drawCombo(context) {
    if (this.combo < 1) return;
    context.save();
    context.fillStyle = "rgba(12, 31, 39, 0.82)";
    context.beginPath();
    context.roundRect(188, 57, 138, 44, 7);
    context.fill();
    context.fillStyle = "#d9b66f";
    context.font = "9px 'DM Mono', monospace";
    context.textAlign = "left";
    context.fillText("CLEAN PASSES", 201, 73);
    context.fillStyle = "#f0e7d2";
    context.font = "500 17px 'DM Mono', monospace";
    context.fillText(`× ${this.combo}`, 201, 92);
    if (this.rewardFlash > 0) {
      context.fillStyle = "#9bd0a3";
      context.font = "500 12px 'DM Mono', monospace";
      context.fillText("+12 SEC", 332, 84);
    }
    context.restore();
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

    this.drawCurrentChart(context);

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

  drawCurrentChart(context) {
    if (this.level.id === 2) {
      drawSplitLaneChart(context);
      return;
    }
    drawChart(context);
  }
}
