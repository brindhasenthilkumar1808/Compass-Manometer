import { Game } from "./game.js";

const canvas = document.querySelector("#game-canvas");

if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error("The game canvas could not be found.");
}

const game = new Game(canvas);
game.start();

document.querySelector("#start-button")?.addEventListener("click", () => game.beginVoyage());
document.querySelector("#restart-button")?.addEventListener("click", () => game.restart());
