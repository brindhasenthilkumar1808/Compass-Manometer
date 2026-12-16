import { pressureDifference } from "./physics.js";

export function getTutorialPrompt(player, rig) {
  const distanceToRig = Math.hypot(player.x - (rig.x + 135), player.y - (rig.y + 170));
  if (distanceToRig > 230) {
    return {
      title: "FIND THE PRESSURE STATION",
      detail: "Sail with WASD / arrows, or click a clear point on the chart.",
    };
  }

  const difference = rig.tanks.left.pressure - rig.tanks.right.pressure;
  const targetBearing = difference >= 0 ? 0 : Math.PI;
  const bearingError = Math.atan2(
    Math.sin(rig.needle - targetBearing),
    Math.cos(rig.needle - targetBearing),
  );
  if (Math.abs(bearingError) > 0.3) {
    const direction = targetBearing === 0 ? "EAST (0°)" : "WEST (180°)";
    return {
      title: `SET THE NEEDLE ${direction}`,
      detail: "Use Q / E or drag the compass needle to turn the regulator.",
    };
  }

  if (pressureDifference(rig) > 3) {
    return {
      title: "HOLD THE BEARING",
      detail: "The linked columns are flowing toward equilibrium. Keep the needle aligned.",
    };
  }

  return {
    title: "EQUILIBRIUM NEAR",
    detail: "Keep both columns steady to complete a clean pass.",
  };
}

export function getEducationalLesson(rig, tolerance, crossLink, rigCount) {
  if (crossLink?.valveOpen) {
    return {
      term: "LINKED TANKS",
      detail: "The open cross-link shares pressure between lanes; close it to isolate a target.",
    };
  }
  if (rigCount > 1) {
    return {
      term: "DUAL EQUILIBRIUM",
      detail: "Both independent manometers must stay within the precision tolerance together.",
    };
  }
  if (pressureDifference(rig) <= tolerance) {
    return {
      term: "EQUILIBRIUM",
      detail: "Equal liquid levels mean both connected tanks have nearly equal pressure.",
    };
  }
  const higherTank = rig.tanks.left.pressure > rig.tanks.right.pressure ? "SOUND" : "HARBOR";
  return {
    term: "AZIMUTH",
    detail: `Azimuth is a compass bearing. Aim toward ${higherTank}'s side to balance the pressure columns.`,
  };
}
