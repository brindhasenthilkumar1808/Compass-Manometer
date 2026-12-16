export function createRig(id, x, y, leftPressure, rightPressure) {
  return {
    id,
    x,
    y,
    tanks: {
      left: { id: `${id}-L`, label: "SOUND", pressure: leftPressure },
      right: { id: `${id}-R`, label: "HARBOR", pressure: rightPressure },
    },
    needle: 0,
    targetAngle: 0,
    stableFor: 0,
    completed: false,
    rewarded: false,
  };
}

function roundedRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
}

export function drawManometer(context, rig, selected = true) {
  const { x, y } = rig;
  const width = 270;
  const height = 330;
  context.save();

  roundedRect(context, x, y, width, height, 12);
  context.fillStyle = "rgba(12, 31, 39, 0.94)";
  context.fill();
  context.strokeStyle = rig.blownOut
    ? "#ed765f"
    : rig.warning
    ? "rgba(237, 130, 102, 0.92)"
    : selected ? "rgba(224, 185, 112, 0.82)" : "rgba(192, 204, 184, 0.3)";
  context.lineWidth = selected ? 2 : 1;
  context.stroke();

  context.fillStyle = "#d9b66f";
  context.font = "500 10px 'DM Mono', monospace";
  context.textAlign = "left";
  context.fillText(`TANK ${rig.id}`, x + 20, y + 26);
  context.fillStyle = "rgba(234, 229, 210, 0.62)";
  context.font = "10px 'DM Mono', monospace";
  context.fillText("AZIMUTH REGULATOR", x + 20, y + 43);
  context.fillStyle = rig.blownOut || rig.warning ? "#ef967c" : rig.completed ? "#9bd0a3" : "rgba(234, 229, 210, 0.72)";
  context.font = "9px 'DM Mono', monospace";
  context.fillText(rig.blownOut ? "TANK BLOWOUT" : (rig.warning || (rig.completed ? "EQUILIBRIUM HELD" : "BALANCE THE COLUMNS")), x + 20, y + 63);

  const centerX = x + width / 2;
  const dialY = y + 112;
  const dialRadius = 49;
  context.beginPath();
  context.arc(centerX, dialY, dialRadius, 0, Math.PI * 2);
  context.fillStyle = "#1b4148";
  context.fill();
  context.strokeStyle = "rgba(219, 194, 139, 0.55)";
  context.lineWidth = 1;
  context.stroke();

  for (let tick = 0; tick <= 8; tick += 1) {
    const angle = -Math.PI * 0.75 + tick * Math.PI * 0.1875;
    const startRadius = dialRadius - 8;
    context.beginPath();
    context.moveTo(centerX + Math.cos(angle) * startRadius, dialY + Math.sin(angle) * startRadius);
    context.lineTo(centerX + Math.cos(angle) * (dialRadius - 3), dialY + Math.sin(angle) * (dialRadius - 3));
    context.stroke();
  }

  context.save();
  context.translate(centerX, dialY);
  context.rotate(rig.needle);
  context.strokeStyle = "#e7c780";
  context.lineWidth = 3;
  context.lineCap = "round";
  context.beginPath();
  context.moveTo(-8, 0);
  context.lineTo(dialRadius - 12, 0);
  context.stroke();
  context.fillStyle = "#f3e8cc";
  context.beginPath();
  context.arc(0, 0, 4, 0, Math.PI * 2);
  context.fill();
  context.restore();

  context.fillStyle = "rgba(233, 225, 203, 0.72)";
  context.font = "9px 'DM Mono', monospace";
  context.textAlign = "center";
  context.fillText("DECLINATION", centerX, y + 177);
  const needleDegrees = Math.round((rig.needle * 180 / Math.PI + 360) % 360);
  context.fillStyle = "#e7c780";
  context.fillText(`BEARING ${String(needleDegrees).padStart(3, "0")}°`, centerX, y + 189);

  const tubeTop = y + 196;
  const tubeBottom = y + 286;
  const tubeLeft = centerX - 37;
  const tubeRight = centerX + 37;
  const fluidRange = tubeBottom - tubeTop - 8;
  const leftHeight = fluidRange * rig.tanks.left.pressure / 100;
  const rightHeight = fluidRange * rig.tanks.right.pressure / 100;

  context.lineWidth = 8;
  context.lineCap = "round";
  context.strokeStyle = "rgba(201, 219, 203, 0.55)";
  context.beginPath();
  context.moveTo(tubeLeft, tubeTop);
  context.lineTo(tubeLeft, tubeBottom - 13);
  context.quadraticCurveTo(tubeLeft, tubeBottom, centerX, tubeBottom);
  context.quadraticCurveTo(tubeRight, tubeBottom, tubeRight, tubeBottom - 13);
  context.lineTo(tubeRight, tubeTop);
  context.stroke();

  context.lineWidth = 4;
  context.strokeStyle = "#72b7ae";
  context.beginPath();
  context.moveTo(tubeLeft, tubeBottom - leftHeight);
  context.lineTo(tubeLeft, tubeBottom - 13);
  context.quadraticCurveTo(tubeLeft, tubeBottom - 8, centerX, tubeBottom - 8);
  context.quadraticCurveTo(tubeRight, tubeBottom - 8, tubeRight, tubeBottom - 13);
  context.lineTo(tubeRight, tubeBottom - rightHeight);
  context.stroke();

  context.fillStyle = "#e1d7bc";
  context.font = "9px 'DM Mono', monospace";
  context.fillText(`${rig.tanks.left.label} ${Math.round(rig.tanks.left.pressure)}%`, tubeLeft, y + 312);
  context.fillText(`${rig.tanks.right.label} ${Math.round(rig.tanks.right.pressure)}%`, tubeRight, y + 312);
  if (rig.damage > 0) {
    context.globalAlpha = Math.min(0.7, rig.damage);
    context.strokeStyle = "#ed765f";
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(x + width - 18, y + 180);
    context.lineTo(x + width - 34, y + 204);
    context.lineTo(x + width - 20, y + 220);
    context.lineTo(x + width - 41, y + 248);
    context.stroke();
  }
  context.restore();
}
