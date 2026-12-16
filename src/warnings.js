export function getPressureWarning(rig) {
  for (const tank of Object.values(rig.tanks)) {
    if (tank.pressure >= 88) return `${tank.label} TANK NEAR LIMIT`;
    if (tank.pressure <= 12) return `${tank.label} TANK PRESSURE LOW`;
  }
  return "";
}
