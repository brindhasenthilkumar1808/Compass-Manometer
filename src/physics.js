function wrapAngle(angle) {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

export function equalizePressure(network, rig, delta) {
  const link = network.links.find((candidate) => candidate.valveOpen);
  if (!link) return 0;

  const difference = link.from.pressure - link.to.pressure;
  if (Math.abs(difference) < 0.01) return 0;

  const desiredBearing = difference > 0 ? 0 : Math.PI;
  const alignment = Math.cos(wrapAngle(rig.needle - desiredBearing));
  if (Math.abs(alignment) < 0.01) return 0;

  const direction = Math.sign(difference);
  const transfer = Math.min(Math.abs(difference) / 2, link.flowRate * delta * Math.abs(alignment)) * Math.sign(alignment);
  link.from.pressure -= direction * transfer;
  link.to.pressure += direction * transfer;
  link.from.pressure = Math.max(0, Math.min(100, link.from.pressure));
  link.to.pressure = Math.max(0, Math.min(100, link.to.pressure));
  return transfer;
}

export function pressureDifference(rig) {
  return Math.abs(rig.tanks.left.pressure - rig.tanks.right.pressure);
}
