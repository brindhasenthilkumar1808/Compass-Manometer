import { CanvasEngine, LOGICAL_HEIGHT, LOGICAL_WIDTH } from "./engine.js";
import { drawChart, drawSplitLaneChart } from "./chart.js";
import { NavigationInput } from "./input.js";
import { createRig, drawManometer } from "./manometer.js";
import { equalizePressure } from "./physics.js";
import { createCrossLink, createTankNetwork, stepCrossLink } from "./network.js";
import { updateRigStability } from "./stability.js";
import { getPressureWarning } from "./warnings.js";
import { updateTankDamage } from "./damage.js";
import { createStormField, drawStormField, isStormBlocked, updateStormField } from "./storms.js";
import { getEducationalLesson, getTutorialPrompt } from "./tutorial.js";
import { LEVEL_ONE, LEVEL_TWO } from "./levels.js";
import { scorePass } from "./scoring.js";
import { drawLevelHud } from "./hud.js";
import { AudioDirector } from "./audio.js";
import { Effects } from "./effects.js";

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
    this.levelTwoComplete = false;
    this.rig = createRig("A", 744, 156, 72, 26);
    this.network = createTankNetwork(this.rig);
    this.rigs = [this.rig];
    this.networks = [this.network];
    this.selectedRigIndex = 0;
    this.audio = new AudioDirector();
    this.effects = new Effects();
    this.effectCooldown = 0;
    this.storms = createStormField(this.level.id);
    this.tutorialPrompt = getTutorialPrompt(this.player, this.rig);
    this.educationalLesson = getEducationalLesson(this.rig, this.level.tolerance, this.crossLink, this.rigs.length);
    this.timeRemaining = 150;
    this.timeExpired = false;
    this.combo = 0;
    this.score = 0;
    this.lastPassScore = 0;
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
      if (event.repeat) return;
      if (event.key === "Escape" && (this.scene === "voyage" || this.scene === "paused")) {
        event.preventDefault();
        this.togglePause();
        return;
      }
      if (this.scene !== "voyage") return;
      if (event.key === "Tab" && this.rigs.length > 1) {
        event.preventDefault();
        this.selectRig((this.selectedRigIndex + 1) % this.rigs.length);
        return;
      }
      if (["1", "2"].includes(event.key) && this.rigs.length > Number(event.key) - 1) {
        this.selectRig(Number(event.key) - 1);
        return;
      }
      if (event.key.toLowerCase() === "x" && this.crossLink) {
        event.preventDefault();
        this.toggleCrossLink();
        return;
      }
      if (!["q", "e"].includes(event.key.toLowerCase())) return;
      event.preventDefault();
      this.needleKeys.add(event.key.toLowerCase());
      this.audio.play("needle");
    });
    window.addEventListener("keyup", (event) => this.needleKeys.delete(event.key.toLowerCase()));
    window.addEventListener("blur", () => this.needleKeys.clear());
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
    this.audio.startAmbience();
    this.audio.play("start");
    this.onSceneChange?.(this.scene);
  }

  restart() {
    this.scene = "title";
    this.navigation.setActive(false);
    this.audio.stopAmbience();
    this.resetRun();
    this.onSceneChange?.(this.scene);
  }

  togglePause() {
    if (this.scene === "voyage") {
      this.scene = "paused";
      this.navigation.setActive(false);
      this.needleKeys.clear();
      this.audio.stopAmbience();
    } else if (this.scene === "paused") {
      this.scene = "voyage";
      this.navigation.setActive(true);
      this.audio.startAmbience();
    } else {
      return false;
    }
    this.onSceneChange?.(this.scene);
    return this.scene === "paused";
  }

  resetRun() {
    this.level = this.selectedLevel;
    this.stageIndex = 0;
    this.loadLevelStage();
    this.storms = createStormField(this.level.id);
    this.timeRemaining = this.level.timeLimit;
    this.timeExpired = false;
    this.combo = 0;
    this.score = 0;
    this.lastPassScore = 0;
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
    if (this.scene !== "title") return false;
    if (id === 2 && !this.levelTwoUnlocked) return false;
    this.selectedLevel = id === 2 ? LEVEL_TWO : LEVEL_ONE;
    this.level = this.selectedLevel;
    return true;
  }

  loadLevelStage() {
    const wave = this.level.waves[this.stageIndex];
    if (this.level.id === 2) {
      this.rigs = wave.targets.map((target) => {
        const rig = createRig(target.id, target.x, target.y, target.left, target.right);
        rig.needle = target.needle;
        return rig;
      });
    } else {
      const rig = createRig("A", 744, 156, wave.left, wave.right);
      rig.needle = wave.needle;
      this.rigs = [rig];
    }
    this.networks = this.rigs.map((rig) => createTankNetwork(rig));
    this.crossLink = createCrossLink(this.rigs);
    this.selectedRigIndex = 0;
    this.syncSelectedRig();
    this.passRewarded = false;
    this.onNetworkLinkChange?.(this.crossLink?.valveOpen || false, Boolean(this.crossLink));
    this.tutorialPrompt = getTutorialPrompt(this.player, this.rig);
    this.educationalLesson = getEducationalLesson(this.rig, this.level.tolerance, this.crossLink, this.rigs.length);
  }

  toggleCrossLink() {
    if (!this.crossLink || this.scene !== "voyage") return false;
    this.crossLink.valveOpen = !this.crossLink.valveOpen;
    this.onNetworkLinkChange?.(this.crossLink.valveOpen, true);
    this.educationalLesson = getEducationalLesson(this.rig, this.level.tolerance, this.crossLink, this.rigs.length);
    this.audio.play("valve");
    return true;
  }

  toggleAudio() {
    const muted = this.audio.toggleMuted();
    this.onMuteChange?.(muted);
    return muted;
  }

  syncSelectedRig() {
    this.rig = this.rigs[this.selectedRigIndex];
    this.network = this.networks[this.selectedRigIndex];
  }

  selectRig(index) {
    if (index < 0 || index >= this.rigs.length) return;
    this.selectedRigIndex = index;
    this.syncSelectedRig();
    this.tutorialPrompt = getTutorialPrompt(this.player, this.rig);
    this.educationalLesson = getEducationalLesson(this.rig, this.level.tolerance, this.crossLink, this.rigs.length);
    this.educationalLesson = getEducationalLesson(this.rig, this.level.tolerance, this.crossLink, this.rigs.length);
  }

  isAtPressureStation() {
    return this.rigs.every((rig) =>
      Math.hypot(this.player.x - (rig.x + 135), this.player.y - (rig.y + 170)) <= 230);
  }

  update(delta) {
    this.navigation.update(delta);
    if (this.scene !== "paused") this.effects.update(delta);
    if (this.scene === "voyage") {
      updateStormField(this.storms, delta);
      this.timeRemaining = Math.max(0, this.timeRemaining - delta);
      this.timeExpired = this.timeRemaining === 0;
      if (this.timeExpired) {
        this.audio.play("blowout");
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

      stepCrossLink(this.crossLink, delta);
      this.effectCooldown = Math.max(0, this.effectCooldown - delta);
      for (let index = 0; index < this.rigs.length; index += 1) {
        const rig = this.rigs[index];
        const transfer = equalizePressure(this.networks[index], rig, delta);
        if (transfer > 0 && this.effectCooldown === 0) {
          this.effects.emit(rig.x + 135, rig.y + 286, "#72b7ae", 2);
          this.effectCooldown = 0.12;
        }
        if (updateTankDamage(rig, delta)) {
          this.effects.emit(rig.x + 135, rig.y + 120, "#ed765f", 24);
          this.audio.play("blowout");
          this.endVoyage(`Tank ${rig.id} pressure blowout ended the passage.`);
          return;
        }
        updateRigStability(rig, delta, this.level.tolerance);
        rig.warning = getPressureWarning(rig);
      }
      this.tutorialPrompt = getTutorialPrompt(this.player, this.rig);
      this.rewardFlash = Math.max(0, this.rewardFlash - delta);
      if (this.rigs.every((rig) => rig.completed) && !this.passRewarded) {
        this.passRewarded = true;
        this.combo += 1;
        this.lastPassScore = scorePass(this.rigs, this.level.tolerance);
        this.score += this.lastPassScore;
        this.timeRemaining += 12;
        this.rewardFlash = 2;
        this.audio.play("pass");
        for (const rig of this.rigs) this.effects.emit(rig.x + 135, rig.y + 210, "#e7c780", 12);
        this.stageIndex += 1;
        if (this.stageIndex >= this.level.waves.length) {
          this.scene = "level-clear";
          if (this.level.id === 1) {
            this.levelOneComplete = true;
            this.levelTwoUnlocked = true;
            this.onProgressionChange?.(this.levelTwoUnlocked);
          } else {
            this.levelTwoComplete = true;
          }
          this.navigation.setActive(false);
          this.needleKeys.clear();
          this.outcome = `${this.level.title} charted in ${this.combo} clean passes.`;
          this.onSceneChange?.(this.scene);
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
    this.audio.stopAmbience();
    this.onSceneChange?.(this.scene);
  }

  isDialPoint(point) {
    return this.rigs.some((rig) =>
      Math.hypot(point.x - (rig.x + 135), point.y - (rig.y + 112)) <= 56);
  }

  beginNeedleDrag(event) {
    if (this.scene !== "voyage") return;
    const point = this.pointerPoint(event);
    const rigIndex = this.rigs.findIndex((rig) =>
      Math.hypot(point.x - (rig.x + 135), point.y - (rig.y + 112)) <= 56);
    if (rigIndex < 0) return;
    this.selectRig(rigIndex);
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
    this.rigs.forEach((rig, index) => drawManometer(context, rig, index === this.selectedRigIndex));
    this.effects.draw(context);
    this.drawPlayer(context);
    context.fillStyle = "#f0e7d2";
    context.font = "500 14px 'DM Mono', monospace";
    context.textAlign = "left";
    context.fillText(
      this.rigs.length > 1
        ? `SAIL WASD / ARROWS  ·  SELECT RIG TAB / 1 / 2  ·  CROSS-LINK X ${this.crossLink?.valveOpen ? "OPEN" : "CLOSED"}`
        : "SAIL  WASD / ARROWS  ·  NEEDLE  Q / E OR DRAG",
      36,
      42,
    );
    this.drawTimer(context);
    this.drawCombo(context);
    this.drawScore(context);
    drawLevelHud(context, {
      level: this.level,
      stageIndex: this.stageIndex,
      selectedRigIndex: this.selectedRigIndex,
      rigs: this.rigs,
      player: this.player,
      crossLink: this.crossLink,
    });
    if (this.scene === "voyage") this.drawTutorial(context);
    if (this.scene === "voyage") this.drawLesson(context);
    if (this.scene === "failed") this.drawOutcome(context);
    if (this.scene === "paused") this.drawPause(context);
    if (this.scene === "level-clear") this.drawLevelClear(context);
  }

  drawPause(context) {
    context.save();
    context.fillStyle = "rgba(8, 24, 31, 0.8)";
    context.beginPath();
    context.roundRect(430, 270, 420, 160, 12);
    context.fill();
    context.strokeStyle = "rgba(215, 173, 98, 0.7)";
    context.stroke();
    context.fillStyle = "#d9b66f";
    context.font = "500 12px 'DM Mono', monospace";
    context.textAlign = "center";
    context.fillText("PASSAGE PAUSED", 640, 326);
    context.fillStyle = "#f0e7d2";
    context.font = "18px 'Playfair Display', Georgia, serif";
    context.fillText("The tide will wait.", 640, 365);
    context.fillStyle = "rgba(233, 225, 203, 0.72)";
    context.font = "11px 'DM Mono', monospace";
    context.fillText("RESUME BUTTON OR ESC TO CONTINUE", 640, 402);
    context.restore();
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

  drawLesson(context) {
    const { term, detail } = this.educationalLesson;
    context.save();
    context.fillStyle = "rgba(12, 31, 39, 0.88)";
    context.beginPath();
    context.roundRect(772, 558, 476, 88, 8);
    context.fill();
    context.strokeStyle = "rgba(114, 183, 174, 0.46)";
    context.lineWidth = 1;
    context.stroke();
    context.textAlign = "left";
    context.fillStyle = "#72b7ae";
    context.font = "500 10px 'DM Mono', monospace";
    context.fillText(`CHART NOTE · ${term}`, 790, 584);
    context.fillStyle = "#d9e0d1";
    context.font = "13px 'DM Sans', sans-serif";
    context.fillText(detail, 790, 609, 440);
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
    context.fillText(`LEVEL ${this.level.id} CHARTED`, 640, 552);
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

  drawScore(context) {
    context.save();
    context.fillStyle = "rgba(12, 31, 39, 0.82)";
    context.beginPath();
    context.roundRect(342, 57, 138, 44, 7);
    context.fill();
    context.fillStyle = "#d9b66f";
    context.font = "9px 'DM Mono', monospace";
    context.textAlign = "left";
    context.fillText("PRECISION", 355, 73);
    context.fillStyle = "#f0e7d2";
    context.font = "500 17px 'DM Mono', monospace";
    context.fillText(String(this.score).padStart(4, "0"), 355, 92);
    if (this.lastPassScore > 0 && this.rewardFlash > 0) {
      context.fillStyle = "#9bd0a3";
      context.font = "10px 'DM Mono', monospace";
      context.fillText(`+${this.lastPassScore}`, 440, 84);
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
