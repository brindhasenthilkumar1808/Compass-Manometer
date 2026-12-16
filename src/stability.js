import { pressureDifference } from "./physics.js";

export function updateRigStability(rig, delta, tolerance = 3, holdTime = 0.85) {
  const safePressure = [rig.tanks.left.pressure, rig.tanks.right.pressure]
    .every((pressure) => pressure >= 3 && pressure <= 95);
  const inEquilibrium = safePressure && pressureDifference(rig) <= tolerance;

  rig.stableFor = inEquilibrium ? rig.stableFor + delta : Math.max(0, rig.stableFor - delta * 2);
  rig.completed = rig.stableFor >= holdTime;

  return {
    inEquilibrium,
    completed: rig.completed,
    difference: pressureDifference(rig),
  };
}
