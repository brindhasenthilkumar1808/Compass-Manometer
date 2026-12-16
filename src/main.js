import { Game } from "./game.js";

const canvas = document.querySelector("#game-canvas");

if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error("The game canvas could not be found.");
}

const game = new Game(canvas);
game.start();

document.querySelector("#start-button")?.addEventListener("click", () => game.beginVoyage());
document.querySelector("#restart-button")?.addEventListener("click", () => game.restart());
const muteButton = document.querySelector("#mute-button");
if (muteButton) {
  game.onMuteChange = (isMuted) => {
    muteButton.setAttribute("aria-pressed", String(isMuted));
    muteButton.textContent = isMuted ? "Sound on" : "Mute sound";
  };
  muteButton.addEventListener("click", () => game.toggleAudio());
}
const networkButton = document.querySelector("#network-button");
if (networkButton) {
  game.onNetworkLinkChange = (isOpen, isAvailable) => {
    networkButton.disabled = !isAvailable || game.scene !== "voyage";
    networkButton.setAttribute("aria-pressed", String(isOpen));
    networkButton.textContent = `Cross-link ${isOpen ? "open" : "closed"}`;
  };
  networkButton.addEventListener("click", () => game.toggleCrossLink());
}
const pauseButton = document.querySelector("#pause-button");
const instantRestartButton = document.querySelector("#instant-restart-button");
const levelTwoButton = document.querySelector("#level-two-button");
game.onSceneChange = (scene) => {
  const active = ["voyage", "paused", "failed", "level-clear"].includes(scene);
  const levelOneButton = document.querySelector("#level-one-button");
  if (levelOneButton) levelOneButton.disabled = scene !== "title";
  if (levelTwoButton) levelTwoButton.disabled = scene !== "title" || !game.levelTwoUnlocked;
  if (pauseButton) {
    pauseButton.disabled = scene !== "voyage" && scene !== "paused";
    pauseButton.textContent = scene === "paused" ? "Resume" : "Pause";
  }
  if (instantRestartButton) instantRestartButton.disabled = !active;
  if (networkButton) networkButton.disabled = !game.crossLink || scene !== "voyage";
};
if (pauseButton) pauseButton.addEventListener("click", () => game.togglePause());
if (instantRestartButton) instantRestartButton.addEventListener("click", () => game.beginVoyage());
if (levelTwoButton) {
  game.onProgressionChange = (isUnlocked) => {
    levelTwoButton.disabled = !isUnlocked || game.scene !== "title";
    levelTwoButton.querySelector("span")?.remove();
    if (!isUnlocked) {
      const badge = document.createElement("span");
      badge.textContent = "LOCKED";
      levelTwoButton.append(" ", badge);
    }
  };
  game.onProgressionChange(game.levelTwoUnlocked);
}
document.querySelector("#level-one-button")?.addEventListener("click", () => {
  if (game.selectLevel(1)) {
    document.querySelector("#level-one-button")?.classList.add("selected");
    document.querySelector("#level-one-button")?.setAttribute("aria-pressed", "true");
    document.querySelector("#level-two-button")?.classList.remove("selected");
    document.querySelector("#level-two-button")?.setAttribute("aria-pressed", "false");
  }
});
document.querySelector("#level-two-button")?.addEventListener("click", () => {
  if (game.selectLevel(2)) {
    document.querySelector("#level-two-button")?.classList.add("selected");
    document.querySelector("#level-two-button")?.setAttribute("aria-pressed", "true");
    document.querySelector("#level-one-button")?.classList.remove("selected");
    document.querySelector("#level-one-button")?.setAttribute("aria-pressed", "false");
  }
});
