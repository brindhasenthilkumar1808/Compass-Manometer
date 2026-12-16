import { pressureDifference } from "./physics.js";

export function scorePass(rigs, tolerance) {
  const averageDifference = rigs.reduce((total, rig) => total + pressureDifference(rig), 0) / rigs.length;
  const precision = Math.max(0, Math.min(1, 1 - averageDifference / tolerance));
  return Math.round(500 + precision * 500);
}
