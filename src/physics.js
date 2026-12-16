function wrapAngle(angle) {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

export function equalizePressure(rig, delta, flowRate = 18) {
  const difference = rig.leftPressure - rig.rightPressure;
  if (Math.abs(difference) < 0.01) return 0;

  const desiredBearing = difference > 0 ? 0 : Math.PI;
  const alignment = Math.max(0, Math.cos(wrapAngle(rig.needle - desiredBearing)));
  if (alignment <= 0) return 0;

  const direction = Math.sign(difference);
  const transfer = Math.min(Math.abs(difference) / 2, flowRate * delta * alignment);
  rig.leftPressure -= direction * transfer;
  rig.rightPressure += direction * transfer;
  return transfer;
}

export function pressureDifference(rig) {
  return Math.abs(rig.leftPressure - rig.rightPressure);
}
