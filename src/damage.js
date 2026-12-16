export function updateTankDamage(rig, delta) {
  const pressures = Object.values(rig.tanks).map((tank) => tank.pressure);
  const highest = Math.max(...pressures);
  const lowest = Math.min(...pressures);
  const stress = Math.max(0, (highest - 88) / 12, (10 - lowest) / 10);
  rig.damage = Math.max(0, Math.min(1, (rig.damage || 0) + (stress * 0.5 - 0.12) * delta));

  if (rig.damage >= 1) rig.blownOut = true;
  return rig.blownOut;
}
