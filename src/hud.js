function drawPanel(context, x, label, value, valueColor = "#f0e7d2") {
  context.beginPath();
  context.roundRect(x, 57, 196, 44, 7);
  context.fillStyle = "rgba(12, 31, 39, 0.82)";
  context.fill();
  context.textAlign = "left";
  context.fillStyle = "#d9b66f";
  context.font = "9px 'DM Mono', monospace";
  context.fillText(label, x + 12, 73);
  context.fillStyle = valueColor;
  context.font = "500 13px 'DM Mono', monospace";
  context.fillText(value, x + 12, 92);
}

export function drawLevelHud(context, { level, stageIndex, selectedRigIndex, rigs, player, crossLink }) {
  const stage = Math.min(stageIndex + 1, level.waves.length);
  const stageLabel = `PASSAGE ${String(stage).padStart(2, "0")} / ${String(level.waves.length).padStart(2, "0")}`;
  const rigLabel = rigs.length > 1
    ? `RIG ${selectedRigIndex + 1} / ${rigs.length}`
    : `${level.title.toUpperCase()}`;
  const bearing = Math.round((90 - player.heading * 180 / Math.PI + 360) % 360);

  context.save();
  drawPanel(context, 500, `LEVEL ${String(level.id).padStart(2, "0")} · ${rigLabel}`, stageLabel);
  drawPanel(
    context,
    708,
    crossLink ? `CROSS-LINK ${crossLink.valveOpen ? "OPEN" : "CLOSED"}` : "VESSEL BEARING",
    crossLink ? `VESSEL ${String(bearing).padStart(3, "0")}°` : `${String(bearing).padStart(3, "0")}° · NAVIGATION`,
    crossLink?.valveOpen ? "#e7c780" : "#f0e7d2",
  );
  context.restore();
}
