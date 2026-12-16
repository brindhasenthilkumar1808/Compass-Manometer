import { updateTankDamage } from "../src/damage.js";
import { createCrossLink, stepCrossLink } from "../src/network.js";
import { equalizePressure, pressureDifference } from "../src/physics.js";
import { updateRigStability } from "../src/stability.js";
import { createStormField, isStormBlocked, stormRadius } from "../src/storms.js";
import { Game } from "../src/game.js";
import { scorePass } from "../src/scoring.js";
import { LEVEL_ONE } from "../src/levels.js";
import { AudioDirector } from "../src/audio.js";
import { getEducationalLesson } from "../src/tutorial.js";
import { NavigationInput } from "../src/input.js";
import { getPressureWarning } from "../src/warnings.js";

const results = document.querySelector("#results");
const passed = [];

function assert(condition, message) {
  if (!condition) throw new Error(message);
  passed.push(`PASS ${message}`);
}

function createTestRig(leftPressure, rightPressure, needle = 0) {
  const left = { id: "A-L", label: "SOUND", pressure: leftPressure };
  const right = { id: "A-R", label: "HARBOR", pressure: rightPressure };
  return {
    needle,
    tanks: { left, right },
    network: { links: [{ from: left, to: right, valveOpen: true, flowRate: 18 }] },
    stableFor: 0,
    completed: false,
  };
}

try {
  const audio = new AudioDirector();
  assert(audio.toggleMuted(), "audio mute state toggles on without starting playback");

  const balancingRig = createTestRig(72, 26);
  const totalBefore = balancingRig.tanks.left.pressure + balancingRig.tanks.right.pressure;
  equalizePressure(balancingRig.network, balancingRig, 0.5);
  assert(balancingRig.tanks.left.pressure < 72, "aligned regulator lowers the high-pressure column");
  assert(balancingRig.tanks.right.pressure > 26, "aligned regulator raises the low-pressure column");
  assert(
    Math.abs(balancingRig.tanks.left.pressure + balancingRig.tanks.right.pressure - totalBefore) < 0.001,
    "equalization conserves pressure across linked tanks",
  );
  assert(scorePass([createTestRig(50, 50)], 3) > scorePass([createTestRig(52, 48)], 3), "precision scoring rewards tighter equilibrium");
  const boundaryRig = createTestRig(100, 0, Math.PI);
  equalizePressure(boundaryRig.network, boundaryRig, 10);
  assert(
    Object.values(boundaryRig.tanks).every((tank) => tank.pressure >= 0 && tank.pressure <= 100),
    "extreme regulator input keeps pressure values within physical bounds",
  );

  const misalignedRig = createTestRig(72, 26, Math.PI);
  equalizePressure(misalignedRig.network, misalignedRig, 0.5);
  assert(misalignedRig.tanks.left.pressure > 72, "misaligned regulator increases pressure imbalance");

  const stableRig = createTestRig(50, 50);
  updateRigStability(stableRig, 0.5);
  assert(!stableRig.completed, "equilibrium must be held before a pass completes");
  updateRigStability(stableRig, 0.4);
  assert(stableRig.completed, "stable columns complete after the hold interval");
  assert(
    getEducationalLesson(createTestRig(72, 26), 3, null, 1).term === "AZIMUTH",
    "unbalanced tanks teach the azimuth bearing concept",
  );
  assert(
    getEducationalLesson(createTestRig(50, 50), 3, null, 1).term === "EQUILIBRIUM",
    "balanced tanks explain manometer equilibrium",
  );
  assert(
    getEducationalLesson(createTestRig(70, 30), 3, { valveOpen: true }, 2).term === "LINKED TANKS",
    "an open manifold explains cross-lane pressure sharing",
  );
  assert(getPressureWarning(createTestRig(90, 50)).includes("NEAR LIMIT"), "high pressure triggers a warning");
  assert(getPressureWarning(createTestRig(50, 8)).includes("LOW"), "low pressure triggers a warning");

  const stressedRig = createTestRig(100, 0);
  assert(updateTankDamage(stressedRig, 4), "sustained unsafe pressure triggers a blowout");

  const storms = createStormField();
  assert(isStormBlocked(storms, 500, 403), "declination storm blocks its chart position");
  assert(!isStormBlocked(storms, 138, 481), "clear starting waters remain navigable");
  const advancedStorms = createStormField(2);
  assert(advancedStorms.zones.length === 2, "Level 2 adds two independent moving storm zones");
  assert(
    stormRadius(advancedStorms.zones[0], 1) !== stormRadius(advancedStorms.zones[0], 0),
    "advanced storm clearance changes over time",
  );

  const game = new Game(document.querySelector("#test-canvas"));
  game.beginVoyage();
  const initialDifference = pressureDifference(game.rig);
  game.update(0.5);
  assert(
    Math.abs(pressureDifference(game.rig) - initialDifference) < 0.001,
    "Level 1 waits for the player to reach the pressure station",
  );
  game.player.x = game.rig.x + 135;
  game.player.y = game.rig.y + 170;
  game.rig.needle = 0;
  game.update(0.2);
  assert(pressureDifference(game.rig) < initialDifference, "station operation starts equalizing the Level 1 tanks");

  game.rig.tanks.left.pressure = 50;
  game.rig.tanks.right.pressure = 50;
  game.rig.stableFor = 0;
  game.rig.completed = false;
  game.rig.rewarded = false;
  const timeBeforePass = game.timeRemaining;
  game.update(0.9);
  assert(game.combo === 1, "a completed Level 1 pass increments the combo");
  assert(game.timeRemaining > timeBeforePass, "a clean Level 1 pass extends the countdown");

  const fullLevelOne = new Game(document.createElement("canvas"));
  fullLevelOne.beginVoyage();
  fullLevelOne.player.x = fullLevelOne.rig.x + 135;
  fullLevelOne.player.y = fullLevelOne.rig.y + 170;
  for (let stage = 0; stage < LEVEL_ONE.waves.length; stage += 1) {
    fullLevelOne.rigs[0].tanks.left.pressure = 50;
    fullLevelOne.rigs[0].tanks.right.pressure = 50;
    fullLevelOne.update(0.9);
    if (stage < LEVEL_ONE.waves.length - 1) fullLevelOne.update(1.5);
  }
  assert(fullLevelOne.scene === "level-clear", "all Level 1 soundings complete the full passage");
  assert(fullLevelOne.combo === LEVEL_ONE.waves.length, "each Level 1 sounding adds a clean-pass combo");

  const pauseGame = new Game(document.createElement("canvas"));
  pauseGame.beginVoyage();
  const timeAtPause = pauseGame.timeRemaining;
  assert(pauseGame.togglePause(), "the voyage can be paused");
  pauseGame.update(5);
  assert(pauseGame.timeRemaining === timeAtPause, "pause freezes the countdown");
  assert(!pauseGame.togglePause(), "the voyage resumes from pause");
  pauseGame.beginVoyage();
  assert(pauseGame.combo === 0 && pauseGame.timeRemaining === LEVEL_ONE.timeLimit, "instant restart resets a fresh Level 1 voyage");

  const progressionGame = new Game(document.createElement("canvas"));
  assert(!progressionGame.selectLevel(2), "Level 2 remains locked before the Level 1 chart is complete");
  progressionGame.scene = "voyage";
  progressionGame.stageIndex = LEVEL_ONE.waves.length - 1;
  progressionGame.rigs[0].tanks.left.pressure = 50;
  progressionGame.rigs[0].tanks.right.pressure = 50;
  progressionGame.player.x = progressionGame.rig.x + 135;
  progressionGame.player.y = progressionGame.rig.y + 170;
  progressionGame.update(0.9);
  assert(progressionGame.levelTwoUnlocked, "completing Level 1 unlocks Level 2");
  assert(!progressionGame.selectLevel(2), "level switching is blocked until returning to the chart");
  progressionGame.restart();
  assert(progressionGame.selectLevel(2), "Level 2 becomes selectable after progression");

  const crossLinkedRigs = [createTestRig(70, 30), createTestRig(20, 80)];
  const crossLink = createCrossLink(crossLinkedRigs);
  const linkedTotal = crossLink.from.pressure + crossLink.to.pressure;
  stepCrossLink(crossLink, 1);
  assert(crossLink.from.pressure === 30, "closed cross-link keeps reservoirs isolated");
  crossLink.valveOpen = true;
  stepCrossLink(crossLink, 1);
  assert(crossLink.from.pressure < 30, "open cross-link transfers pressure between lanes");
  assert(
    Math.abs(crossLink.from.pressure + crossLink.to.pressure - linkedTotal) < 0.001,
    "cross-lane transfer conserves pressure",
  );

  const dualGame = new Game(document.createElement("canvas"));
  dualGame.levelTwoUnlocked = true;
  assert(dualGame.selectLevel(2), "unlocked Level 2 can be selected");
  dualGame.beginVoyage();
  assert(dualGame.rigs.length === 2, "Level 2 loads two independent pressure targets");
  assert(dualGame.rigs[0] !== dualGame.rigs[1], "dual targets keep independent rig state");
  assert(dualGame.storms.zones.length === 2, "Level 2 loads the advanced storm field");
  dualGame.player.x = (dualGame.rigs[0].x + dualGame.rigs[1].x) / 2 + 135;
  dualGame.player.y = dualGame.rigs[0].y + 170;
  for (const rig of dualGame.rigs) {
    rig.tanks.left.pressure = 50;
    rig.tanks.right.pressure = 50;
  }
  dualGame.rigs[1].tanks.left.pressure = 60;
  dualGame.rigs[1].tanks.right.pressure = 40;
  dualGame.networks[1].links[0].valveOpen = false;
  dualGame.update(0.9);
  assert(dualGame.combo === 0, "Level 2 requires both targets to reach equilibrium");
  dualGame.rigs[1].tanks.left.pressure = 50;
  dualGame.rigs[1].tanks.right.pressure = 50;
  dualGame.update(0.9);
  assert(dualGame.combo === 1, "coordinated equilibrium completes the Level 2 pass");
  dualGame.update(1.5);
  for (const rig of dualGame.rigs) {
    rig.tanks.left.pressure = 50;
    rig.tanks.right.pressure = 50;
  }
  dualGame.update(0.9);
  assert(dualGame.scene === "level-clear", "both Level 2 split-lane passages complete the game");
  assert(dualGame.levelTwoComplete, "winning Level 2 records game completion");

  const timeoutGame = new Game(document.createElement("canvas"));
  timeoutGame.beginVoyage();
  timeoutGame.timeRemaining = 0.01;
  timeoutGame.update(0.05);
  assert(timeoutGame.scene === "failed", "countdown expiry ends the current voyage");

  const navigationCanvas = document.createElement("canvas");
  const testPlayer = { x: 120, y: 120, heading: 0 };
  const input = new NavigationInput(navigationCanvas, testPlayer);
  input.setActive(true);
  window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight" }));
  input.update(0.1);
  window.dispatchEvent(new KeyboardEvent("keyup", { key: "ArrowRight" }));
  assert(testPlayer.x > 120, "keyboard navigation moves the player");

  results.textContent = `${passed.length} logic checks passed\n${passed.join("\n")}`;
  document.body.dataset.testResult = "passed";
} catch (error) {
  results.textContent = `${passed.length} logic checks passed\nFAIL ${error.message}`;
  document.body.dataset.testResult = "failed";
  throw error;
}
