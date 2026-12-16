export function createStormField() {
  return {
    elapsed: 0,
    zones: [{ originX: 500, originY: 403, radius: 61, phase: 0 }],
  };
}

export function updateStormField(field, delta) {
  field.elapsed += delta;
}

export function stormPosition(storm, elapsed) {
  return {
    x: storm.originX + Math.sin(elapsed * 0.37 + storm.phase) * 92,
    y: storm.originY + Math.cos(elapsed * 0.29 + storm.phase) * 34,
  };
}

export function isStormBlocked(field, x, y, clearance = 16) {
  return field.zones.some((storm) => {
    const position = stormPosition(storm, field.elapsed);
    return Math.hypot(x - position.x, y - position.y) < storm.radius + clearance;
  });
}

export function drawStormField(context, field) {
  for (const storm of field.zones) {
    const { x, y } = stormPosition(storm, field.elapsed);
    context.save();
    context.translate(x, y);
    context.fillStyle = "rgba(35, 40, 50, 0.56)";
    context.strokeStyle = "rgba(192, 166, 135, 0.62)";
    context.lineWidth = 2;
    context.beginPath();
    context.arc(0, 0, storm.radius, 0, Math.PI * 2);
    context.fill();
    context.stroke();
    context.strokeStyle = "rgba(221, 175, 126, 0.72)";
    context.lineWidth = 1;
    for (let ring = 1; ring <= 3; ring += 1) {
      context.beginPath();
      context.arc(0, 0, ring * storm.radius / 4, -0.5 + field.elapsed * 0.15, Math.PI * 1.5 + field.elapsed * 0.15);
      context.stroke();
    }
    context.fillStyle = "#e7c780";
    context.font = "500 9px 'DM Mono', monospace";
    context.textAlign = "center";
    context.fillText("DECLINATION", 0, -storm.radius - 9);
    context.fillText("STORM", 0, 4);
    context.restore();
  }
}
